package com.resaletracker.financialapi.controllers;

import com.resaletracker.financialapi.dtos.expense.ExpenseDTO;
import com.resaletracker.financialapi.dtos.expense.ExpenseInsertDTO;
import com.resaletracker.financialapi.dtos.expense.ExpenseUpdateDTO;
import com.resaletracker.financialapi.services.ExpenseService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.validation.annotation.Validated;

@RestController
@RequestMapping("/expense")
@Validated
public class ExpenseController {
    public final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PostMapping
    public ResponseEntity<ExpenseDTO> createExpense(
            @RequestHeader("Idempotency-Key")
            @NotBlank
            @Size(max = 128)
            @Pattern(regexp = "[A-Za-z0-9._:-]{1,128}")
            String idempotencyKey,
            @RequestBody @Valid ExpenseInsertDTO expenseInsertDTO
    ) {
        ExpenseDTO savedExpense = expenseService.create(expenseInsertDTO, idempotencyKey);

        URI uri = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(savedExpense.getId())
                .toUri();
        return ResponseEntity.created(uri).body(savedExpense);
    }

    @GetMapping(value = "/{expenseId}")
    public ResponseEntity<ExpenseDTO> getExpenseById(@PathVariable Long expenseId) {
        ExpenseDTO expenseDTO = expenseService.getExpenseById(expenseId);

        return ResponseEntity.ok(expenseDTO);
    }

    @PatchMapping("/{expenseId}")
    public ResponseEntity<ExpenseDTO> updateExpense(
            @PathVariable Long expenseId,
            @RequestBody @Valid ExpenseUpdateDTO expenseUpdateDTO
    ) {
        ExpenseDTO updatedExpense =
                expenseService.updateExpenseById(expenseId, expenseUpdateDTO);

        return ResponseEntity.ok(updatedExpense);
    }

    @DeleteMapping("/{expenseId}")
    public ResponseEntity<Void> deleteExpense(@PathVariable Long expenseId) {
        expenseService.deleteById(expenseId);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/item/{itemId}")
    public ResponseEntity<List<ExpenseDTO>> getAllExpensesByItem(@PathVariable Long itemId) {
        List<ExpenseDTO> expenseDTOList = expenseService.getAllExpensesByItem(itemId);

        return ResponseEntity.ok(expenseDTOList);
    }
}
