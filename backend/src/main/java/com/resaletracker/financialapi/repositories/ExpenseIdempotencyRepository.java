package com.resaletracker.financialapi.repositories;

import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ExpenseIdempotencyRepository extends JpaRepository<ExpenseIdempotency, Long> {
    Optional<ExpenseIdempotency> findByOwnerIdAndIdempotencyKey(Long ownerId, String idempotencyKey);
}
