package com.resaletracker.financialapi.repositories;

import com.resaletracker.financialapi.entities.ExpenseIdempotency;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ExpenseIdempotencyRepository extends JpaRepository<ExpenseIdempotency, Long> {
    Optional<ExpenseIdempotency> findByOwnerIdAndIdempotencyKey(Long ownerId, String idempotencyKey);

    @Modifying
    @Query("DELETE FROM ExpenseIdempotency e WHERE e.ownerId = :ownerId")
    void deleteAllByOwnerId(@Param("ownerId") Long ownerId);
}
