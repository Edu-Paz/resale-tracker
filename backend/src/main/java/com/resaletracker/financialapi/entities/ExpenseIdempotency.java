package com.resaletracker.financialapi.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "tb_expense_idempotency",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_tb_expense_idempotency_owner_key",
                columnNames = {"owner_id", "idempotency_key"}
        )
)
@Getter
@Setter
@NoArgsConstructor
public class ExpenseIdempotency {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "idempotency_key", nullable = false, length = 128)
    private String idempotencyKey;

    @Column(name = "request_hash", nullable = false, length = 64)
    private String requestHash;

    @Column(name = "expense_id", nullable = false)
    private Long expenseId;
}
