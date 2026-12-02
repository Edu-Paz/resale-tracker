package com.resaletracker.financialapi.controllers;

import com.resaletracker.financialapi.dtos.expense.ExpenseDTO;
import com.resaletracker.financialapi.entities.Expense;
import com.resaletracker.financialapi.entities.Item;
import com.resaletracker.financialapi.services.ExpenseService;
import com.resaletracker.financialapi.services.exceptions.IdempotencyConflictException;
import com.resaletracker.financialapi.config.SecurityConfig;
import com.resaletracker.financialapi.config.SecurityFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = ExpenseController.class,
        excludeFilters = @ComponentScan.Filter(
                type = FilterType.ASSIGNABLE_TYPE,
                classes = {SecurityConfig.class, SecurityFilter.class}
        )
)
@AutoConfigureMockMvc(addFilters = false)
class ExpenseControllerTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ExpenseService expenseService;

    @BeforeEach
    void setUp() {
        Expense expense = new Expense();
        expense.setId(21L);
        expense.setName("Delivery");
        expense.setAmount(new BigDecimal("5.00"));
        Item item = new Item();
        item.setId(11L);
        item.setName("Item");
        expense.setItem(item);
        when(expenseService.create(any(), eq("request-1"))).thenReturn(new ExpenseDTO(expense));
    }

    @Test
    void createsExpenseWithLocationAndCreatedStatus() throws Exception {
        mockMvc.perform(post("/expense")
                        .header("Idempotency-Key", "request-1")
                        .contentType("application/json")
                        .content("""
                                {"name":"Delivery","amount":5.00,"itemId":11}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/expense/21"));

        verify(expenseService).create(any(), eq("request-1"));
    }

    @Test
    void rejectsMissingIdempotencyKey() throws Exception {
        mockMvc.perform(post("/expense")
                        .contentType("application/json")
                        .content("""
                                {"name":"Delivery","amount":5.00,"itemId":11}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsMalformedIdempotencyKey() throws Exception {
        mockMvc.perform(post("/expense")
                        .header("Idempotency-Key", "bad key")
                        .contentType("application/json")
                        .content("""
                                {"name":"Delivery","amount":5.00,"itemId":11}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsIdempotencyKeyLongerThanAllowed() throws Exception {
        mockMvc.perform(post("/expense")
                        .header("Idempotency-Key", "a".repeat(129))
                        .contentType("application/json")
                        .content("""
                                {"name":"Delivery","amount":5.00,"itemId":11}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mapsIdempotencyConflictToConflictStatus() throws Exception {
        when(expenseService.create(any(), eq("request-1")))
                .thenThrow(new IdempotencyConflictException("Key already used."));

        mockMvc.perform(post("/expense")
                        .header("Idempotency-Key", "request-1")
                        .contentType("application/json")
                        .content("""
                                {"name":"Delivery","amount":5.00,"itemId":11}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsInvalidExpenseBody() throws Exception {
        mockMvc.perform(post("/expense")
                        .header("Idempotency-Key", "request-1")
                        .contentType("application/json")
                        .content("""
                                {"name":" ","amount":0,"itemId":null}
                                """))
                .andExpect(status().isBadRequest());
    }
}
