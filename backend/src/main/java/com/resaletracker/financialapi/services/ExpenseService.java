package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.dtos.expense.ExpenseDTO;
import com.resaletracker.financialapi.dtos.expense.ExpenseInsertDTO;
import com.resaletracker.financialapi.dtos.expense.ExpenseUpdateDTO;
import com.resaletracker.financialapi.entities.Expense;
import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import com.resaletracker.financialapi.entities.Item;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.repositories.ExpenseRepository;
import com.resaletracker.financialapi.repositories.ExpenseIdempotencyRepository;
import com.resaletracker.financialapi.repositories.ItemRepository;
import com.resaletracker.financialapi.services.exceptions.ResourceNotFoundException;
import com.resaletracker.financialapi.services.exceptions.IdempotencyConflictException;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

@Service
public class ExpenseService {

    private static final String EXPENSE_NOT_FOUND_MESSAGE = "Expense not found with id: ";

    private final ExpenseRepository expenseRepository;
    private final ExpenseIdempotencyRepository idempotencyRepository;
    private final ItemRepository itemRepository;
    private final AuthService authService;
    private final BalanceService balanceService;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ExpenseIdempotencyRepository idempotencyRepository,
            ItemRepository itemRepository,
            AuthService authService,
            BalanceService balanceService
    ) {
        this.expenseRepository = expenseRepository;
        this.idempotencyRepository = idempotencyRepository;
        this.itemRepository = itemRepository;
        this.authService = authService;
        this.balanceService = balanceService;
    }

    @Transactional
    public ExpenseDTO create(ExpenseInsertDTO expenseInsertDTO, String idempotencyKey) {
        Long itemId = expenseInsertDTO.getItemId();
        User user = authService.getAuthenticatedUser();
        String requestHash = requestHash(expenseInsertDTO);

        var existingRequest = idempotencyRepository.findByOwnerIdAndIdempotencyKey(
                user.getId(), idempotencyKey
        );
        if (existingRequest.isPresent()) {
            ExpenseIdempotency existing = existingRequest.get();
            if (!existing.getRequestHash().equals(requestHash)) {
                throw new IdempotencyConflictException(
                        "Idempotency key was already used with a different request."
                );
            }
            Expense originalExpense = expenseRepository.findById(existing.getExpenseId())
                    .orElseThrow(() -> new IdempotencyConflictException(
                            "This request was already processed, but its expense is no longer available."
                    ));
            return new ExpenseDTO(originalExpense);
        }

        Item item = itemRepository.findById(itemId)
                .filter(foundItem -> foundItem.getCategory().getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Item not found with id: " + itemId + " for the current user"
                ));

        Expense expense = new Expense();
        expense.setName(expenseInsertDTO.getName());
        expense.setAmount(expenseInsertDTO.getAmount());
        item.addExpense(expense);
        balanceService.recalculateItemMetrics(item);

        Expense savedExpense = expenseRepository.saveAndFlush(expense);
        ExpenseIdempotency idempotencyRecord = new ExpenseIdempotency();
        idempotencyRecord.setOwnerId(user.getId());
        idempotencyRecord.setIdempotencyKey(idempotencyKey);
        idempotencyRecord.setRequestHash(requestHash);
        idempotencyRecord.setExpenseId(savedExpense.getId());
        try {
            idempotencyRepository.saveAndFlush(idempotencyRecord);
        } catch (DataIntegrityViolationException exception) {
            if (!isIdempotencyConstraintViolation(exception)) {
                throw exception;
            }
            throw new IdempotencyConflictException(
                    "This request was already processed. Retry it with the same idempotency key."
            );
        }

        return new ExpenseDTO(savedExpense);
    }

    private String requestHash(ExpenseInsertDTO request) {
        String canonicalRequest = request.getItemId()
                + "\n" + request.getName()
                + "\n" + request.getAmount().stripTrailingZeros().toPlainString();
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256")
                            .digest(canonicalRequest.getBytes(StandardCharsets.UTF_8))
            );
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    private boolean isIdempotencyConstraintViolation(Throwable exception) {
        Throwable cause = exception;
        while (cause != null) {
            if (cause instanceof ConstraintViolationException violation) {
                if ("uq_tb_expense_idempotency_owner_key".equals(violation.getConstraintName())) {
                    return true;
                }
            }
            cause = cause.getCause();
        }
        return false;
    }

    @Transactional(readOnly = true)
    public ExpenseDTO getExpenseById(Long expenseId) {
        User user = authService.getAuthenticatedUser();
        Expense expense = expenseRepository.findById(expenseId)
                .filter(foundExpense -> foundExpense.getItem().getCategory().getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new ResourceNotFoundException(EXPENSE_NOT_FOUND_MESSAGE + expenseId));

        return new ExpenseDTO(expense);
    }

    @Transactional
    public ExpenseDTO updateExpenseById(Long expenseId, ExpenseUpdateDTO expenseUpdateDTO) {
        User user = authService.getAuthenticatedUser();
        Expense expense = expenseRepository.findById(expenseId)
                .filter(foundExpense ->
                        foundExpense.getItem().getCategory().getUser().getId().equals(user.getId())
                )
                .orElseThrow(() -> new ResourceNotFoundException(
                        EXPENSE_NOT_FOUND_MESSAGE + expenseId
                ));

        expense.setName(expenseUpdateDTO.getName());
        expense.setAmount(expenseUpdateDTO.getAmount());
        balanceService.recalculateItemMetrics(expense.getItem());

        return new ExpenseDTO(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public List<ExpenseDTO> getAllExpensesByItem(Long itemId) {
        User user = authService.getAuthenticatedUser();
        itemRepository.findById(itemId)
                .filter(item -> item.getCategory().getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Item not found with id: " + itemId + " for the current user"
                ));

        return expenseRepository.findAllByItemId(itemId)
                .stream()
                .map(ExpenseDTO::new)
                .toList();
    }

    @Transactional
    public void deleteById(Long expenseId) {
        User user = authService.getAuthenticatedUser();
        Expense expense = expenseRepository.findById(expenseId)
                .filter(foundExpense ->
                        foundExpense.getItem().getCategory().getUser().getId().equals(user.getId())
                )
                .orElseThrow(() -> new ResourceNotFoundException(
                        EXPENSE_NOT_FOUND_MESSAGE + expenseId
                ));

        Item item = expense.getItem();
        item.removeExpense(expense);
        expenseRepository.delete(expense);
        balanceService.recalculateItemMetrics(item);
    }
}
