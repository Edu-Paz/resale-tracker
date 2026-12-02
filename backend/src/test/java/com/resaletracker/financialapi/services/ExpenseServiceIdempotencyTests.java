package com.resaletracker.financialapi.services;

import com.resaletracker.financialapi.dtos.expense.ExpenseInsertDTO;
import com.resaletracker.financialapi.entities.Category;
import com.resaletracker.financialapi.entities.Expense;
import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import com.resaletracker.financialapi.entities.Item;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.repositories.ExpenseIdempotencyRepository;
import com.resaletracker.financialapi.repositories.ExpenseRepository;
import com.resaletracker.financialapi.repositories.ItemRepository;
import com.resaletracker.financialapi.services.exceptions.IdempotencyConflictException;
import com.resaletracker.financialapi.services.exceptions.ResourceNotFoundException;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceIdempotencyTests {

    @Mock
    private ExpenseRepository expenseRepository;
    @Mock
    private ExpenseIdempotencyRepository idempotencyRepository;
    @Mock
    private ItemRepository itemRepository;
    @Mock
    private AuthService authService;
    @Mock
    private BalanceService balanceService;
    @InjectMocks
    private ExpenseService expenseService;

    private User user;
    private Item item;
    private Map<String, ExpenseIdempotency> persistedRecords;
    private Map<Long, Expense> persistedExpenses;
    private AtomicLong nextExpenseId;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(7L);
        Category category = new Category();
        category.setUser(user);
        item = new Item();
        item.setId(11L);
        item.setName("Item");
        item.setBuyPrice(new BigDecimal("10.00"));
        item.setCategory(category);
        persistedRecords = new HashMap<>();
        persistedExpenses = new HashMap<>();
        nextExpenseId = new AtomicLong(20L);

        when(authService.getAuthenticatedUser()).thenReturn(user);
        lenient().when(itemRepository.findById(11L)).thenReturn(Optional.of(item));
        lenient().when(idempotencyRepository.findByOwnerIdAndIdempotencyKey(anyLong(), anyString()))
                .thenAnswer(invocation -> Optional.ofNullable(
                        persistedRecords.get(recordKey(
                                invocation.getArgument(0),
                                invocation.getArgument(1)
                        ))
                ));
        lenient().when(expenseRepository.saveAndFlush(any(Expense.class))).thenAnswer(invocation -> {
            Expense expense = invocation.getArgument(0);
            expense.setId(nextExpenseId.incrementAndGet());
            persistedExpenses.put(expense.getId(), expense);
            return expense;
        });
        lenient().when(expenseRepository.findById(anyLong()))
                .thenAnswer(invocation -> Optional.ofNullable(
                        persistedExpenses.get(invocation.getArgument(0))
                ));
        lenient().when(idempotencyRepository.saveAndFlush(any(ExpenseIdempotency.class)))
                .thenAnswer(invocation -> {
                    ExpenseIdempotency record = invocation.getArgument(0);
                    persistedRecords.put(
                            recordKey(record.getOwnerId(), record.getIdempotencyKey()),
                            record
                    );
                    return record;
                });
    }

    @Test
    void retryWithSameKeyAndPayloadReturnsExistingExpense() {
        ExpenseInsertDTO request = request("Delivery", "5.00");

        var firstResponse = expenseService.create(request, "request-1");
        var retryResponse = expenseService.create(request("Delivery", "5.000"), "request-1");

        assertEquals(firstResponse.getId(), retryResponse.getId());
        assertEquals(firstResponse.getName(), retryResponse.getName());
        verify(expenseRepository, times(1)).saveAndFlush(any(Expense.class));
        verify(idempotencyRepository, times(1)).saveAndFlush(any(ExpenseIdempotency.class));
    }

    @Test
    void rejectsReusingKeyWithDifferentPayload() {
        expenseService.create(request("Delivery", "5.00"), "request-1");

        assertThrows(
                IdempotencyConflictException.class,
                () -> expenseService.create(request("Packaging", "5.00"), "request-1")
        );
        verify(expenseRepository, times(1)).saveAndFlush(any(Expense.class));
    }

    @Test
    void allowsSameIdempotencyKeyForDifferentAuthenticatedUsers() {
        var firstResponse = expenseService.create(request("Delivery", "5.00"), "request-1");
        user.setId(8L);

        var otherUserResponse = expenseService.create(request("Delivery", "5.00"), "request-1");

        assertNotEquals(firstResponse.getId(), otherUserResponse.getId());
        verify(idempotencyRepository).findByOwnerIdAndIdempotencyKey(7L, "request-1");
        verify(idempotencyRepository).findByOwnerIdAndIdempotencyKey(8L, "request-1");
        verify(expenseRepository, times(2)).saveAndFlush(any(Expense.class));
    }

    @Test
    void createsAnotherExpenseForANewKey() {
        expenseService.create(request("Delivery", "5.00"), "request-1");
        var secondResponse = expenseService.create(request("Delivery", "5.00"), "request-2");

        assertEquals(2, persistedExpenses.size());
        assertEquals("Delivery", secondResponse.getName());
        verify(expenseRepository, times(2)).saveAndFlush(any(Expense.class));
    }

    @Test
    void rejectsItemOwnedByAnotherUserWithoutPersistingExpense() {
        User otherUser = new User();
        otherUser.setId(8L);
        item.getCategory().setUser(otherUser);

        assertThrows(
                ResourceNotFoundException.class,
                () -> expenseService.create(request("Delivery", "5.00"), "request-1")
        );
        verify(expenseRepository, never()).saveAndFlush(any(Expense.class));
        verify(idempotencyRepository, never()).saveAndFlush(any(ExpenseIdempotency.class));
    }

    @Test
    void rejectsUnknownItemWithoutPersistingExpense() {
        when(itemRepository.findById(11L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> expenseService.create(request("Delivery", "5.00"), "request-1")
        );
        verify(expenseRepository, never()).saveAndFlush(any(Expense.class));
    }

    @Test
    void returnsConflictWhenUniqueIdempotencyConstraintIsHit() {
        when(idempotencyRepository.saveAndFlush(any(ExpenseIdempotency.class)))
                .thenThrow(new DataIntegrityViolationException(
                        "duplicate",
                        new ConstraintViolationException(
                                "duplicate",
                                null,
                                "uq_tb_expense_idempotency_owner_key"
                        )
                ));

        assertThrows(
                IdempotencyConflictException.class,
                () -> expenseService.create(request("Delivery", "5.00"), "request-1")
        );
    }

    @Test
    void propagatesUnrelatedDatabaseConstraintFailures() {
        DataIntegrityViolationException databaseFailure = new DataIntegrityViolationException(
                "foreign key failure",
                new ConstraintViolationException("foreign key failure", null, "fk_expense_item")
        );
        when(idempotencyRepository.saveAndFlush(any(ExpenseIdempotency.class)))
                .thenThrow(databaseFailure);

        assertEquals(
                databaseFailure,
                assertThrows(
                        DataIntegrityViolationException.class,
                        () -> expenseService.create(request("Delivery", "5.00"), "request-1")
                )
        );
    }

    @Test
    void rejectsRetryWhenOriginalExpenseWasRemoved() {
        expenseService.create(request("Delivery", "5.00"), "request-1");
        persistedExpenses.clear();

        assertThrows(
                IdempotencyConflictException.class,
                () -> expenseService.create(request("Delivery", "5.00"), "request-1")
        );
    }

    private String recordKey(Long ownerId, String idempotencyKey) {
        return ownerId + ":" + idempotencyKey;
    }

    private ExpenseInsertDTO request(String name, String amount) {
        ExpenseInsertDTO request = new ExpenseInsertDTO();
        request.setName(name);
        request.setAmount(new BigDecimal(amount));
        request.setItemId(11L);
        return request;
    }
}
