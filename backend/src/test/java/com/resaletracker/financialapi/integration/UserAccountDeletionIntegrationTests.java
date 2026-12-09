package com.resaletracker.financialapi.integration;

import com.resaletracker.financialapi.entities.Category;
import com.resaletracker.financialapi.entities.Expense;
import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import com.resaletracker.financialapi.entities.Item;
import com.resaletracker.financialapi.entities.ItemStatus;
import com.resaletracker.financialapi.entities.User;
import com.resaletracker.financialapi.repositories.CategoryRepository;
import com.resaletracker.financialapi.repositories.ExpenseIdempotencyRepository;
import com.resaletracker.financialapi.repositories.ExpenseRepository;
import com.resaletracker.financialapi.repositories.ItemRepository;
import com.resaletracker.financialapi.repositories.UserRepository;
import com.resaletracker.financialapi.services.TokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class UserAccountDeletionIntegrationTests {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private TokenService tokenService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private ItemRepository itemRepository;
    @Autowired
    private ExpenseRepository expenseRepository;
    @Autowired
    private ExpenseIdempotencyRepository expenseIdempotencyRepository;

    @Test
    void deletesOnlyTheAuthenticatedAccountAndItsAssociatedData() throws Exception {
        User user = createUser("account-delete");
        user.setCategories(new HashSet<>());
        Category category = new Category();
        category.setName("Deletion test category");
        category.setUser(user);
        category.setItems(new ArrayList<>());
        user.getCategories().add(category);
        category = categoryRepository.saveAndFlush(category);

        Item item = new Item();
        item.setName("Deletion test item");
        item.setBuyPrice(new BigDecimal("19.99"));
        item.setBuyDate(LocalDate.now().minusDays(1));
        item.setStatus(ItemStatus.AVAILABLE);
        item.setCategory(category);
        category.getItems().add(item);
        item = itemRepository.saveAndFlush(item);

        Expense expense = new Expense();
        expense.setName("Deletion test expense");
        expense.setAmount(new BigDecimal("2.50"));
        item.addExpense(expense);
        expense = expenseRepository.saveAndFlush(expense);

        ExpenseIdempotency idempotency = new ExpenseIdempotency();
        idempotency.setOwnerId(user.getId());
        idempotency.setIdempotencyKey("account-delete-test");
        idempotency.setRequestHash("a".repeat(64));
        idempotency.setExpenseId(expense.getId());
        expenseIdempotencyRepository.saveAndFlush(idempotency);

        mockMvc.perform(delete("/users/{id}", user.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenService.generateToken(user)))
                .andExpect(status().isNoContent());

        assertFalse(userRepository.existsById(user.getId()));
        assertFalse(categoryRepository.existsById(category.getId()));
        assertFalse(itemRepository.existsById(item.getId()));
        assertFalse(expenseRepository.existsById(expense.getId()));
        assertTrue(expenseIdempotencyRepository
                .findByOwnerIdAndIdempotencyKey(user.getId(), "account-delete-test").isEmpty());
    }

    @Test
    void rejectsAttemptToDeleteAnotherUserAccount() throws Exception {
        User owner = userRepository.findById(1L).orElseThrow();
        User otherUser = createUser("account-delete-target");

        mockMvc.perform(delete("/users/{id}", otherUser.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenService.generateToken(owner)))
                .andExpect(status().isForbidden());

        assertTrue(userRepository.existsById(otherUser.getId()));
    }

    private User createUser(String prefix) {
        User user = new User();
        user.setUsername(prefix + "-" + System.nanoTime());
        user.setPassword("not-used-for-token-validation");
        return userRepository.saveAndFlush(user);
    }
}
