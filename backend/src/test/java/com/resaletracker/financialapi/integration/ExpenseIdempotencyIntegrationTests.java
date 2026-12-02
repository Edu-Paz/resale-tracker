package com.resaletracker.financialapi.integration;

import com.resaletracker.financialapi.dtos.expense.ExpenseInsertDTO;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.repositories.UserRepository;
import com.resaletracker.financialapi.services.BalanceService;
import com.resaletracker.financialapi.services.ExpenseService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@ActiveProfiles("dev")
@Transactional
class ExpenseIdempotencyIntegrationTests {

    @Autowired
    private ExpenseService expenseService;
    @Autowired
    private BalanceService balanceService;
    @Autowired
    private UserRepository userRepository;

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void retryPersistsOneExpenseAndChangesFinancialTotalsOnce() {
        User user = userRepository.findById(1L).orElseThrow();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, List.of())
        );
        BigDecimal expensesBefore = balanceService.calculateFinancialSummaryByUserId(1L)
                .getTotalExpenses();

        ExpenseInsertDTO request = request("3.75");
        var firstResponse = expenseService.create(request, "integration-retry");
        var retryResponse = expenseService.create(request("3.750"), "integration-retry");

        BigDecimal expensesAfter = balanceService.calculateFinancialSummaryByUserId(1L)
                .getTotalExpenses();
        assertEquals(firstResponse.getId(), retryResponse.getId());
        assertEquals(0, new BigDecimal("3.75").compareTo(expensesAfter.subtract(expensesBefore)));
    }

    private ExpenseInsertDTO request(String amount) {
        ExpenseInsertDTO request = new ExpenseInsertDTO();
        request.setName("Integration delivery");
        request.setAmount(new BigDecimal(amount));
        request.setItemId(2L);
        return request;
    }
}
