package com.resaletracker.financialapi.repositories;

import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@DataJpaTest
class ExpenseIdempotencyRepositoryTests {

    @Autowired
    private ExpenseIdempotencyRepository repository;

    @Test
    void lookupScopesIdempotencyKeysToOwner() {
        repository.saveAndFlush(record(7L, "retry", "hash-a", 11L));
        repository.saveAndFlush(record(8L, "retry", "hash-b", 12L));

        assertEquals(
                "hash-a",
                repository.findByOwnerIdAndIdempotencyKey(7L, "retry").orElseThrow()
                        .getRequestHash()
        );
        assertEquals(
                "hash-b",
                repository.findByOwnerIdAndIdempotencyKey(8L, "retry").orElseThrow()
                        .getRequestHash()
        );
        assertEquals(
                java.util.Optional.empty(),
                repository.findByOwnerIdAndIdempotencyKey(9L, "retry")
        );
    }

    @Test
    void uniqueOwnerAndKeyConstraintRejectsDuplicates() {
        repository.saveAndFlush(record(7L, "retry", "hash-a", 11L));

        assertThrows(
                DataIntegrityViolationException.class,
                () -> repository.saveAndFlush(record(7L, "retry", "hash-b", 12L))
        );
    }

    private ExpenseIdempotency record(
            Long ownerId,
            String key,
            String hash,
            Long expenseId
    ) {
        ExpenseIdempotency record = new ExpenseIdempotency();
        record.setOwnerId(ownerId);
        record.setIdempotencyKey(key);
        record.setRequestHash(hash);
        record.setExpenseId(expenseId);
        return record;
    }
}
