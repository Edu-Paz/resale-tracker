package com.resaletracker.financialapi.dtos;

import com.resaletracker.financialapi.dtos.expense.ExpenseInsertDTO;
import com.resaletracker.financialapi.dtos.item.ItemUpdateDTO;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UpdateDTOValidationTests {

    private static Validator validator;
    private static ValidatorFactory validatorFactory;

    @BeforeAll
    static void setUpValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidatorFactory() {
        validatorFactory.close();
    }

    @Test
    void expenseInsertRequiresNameAmountAndItem() {
        assertFalse(validator.validate(new ExpenseInsertDTO()).isEmpty());

        ExpenseInsertDTO valid = new ExpenseInsertDTO();
        valid.setName("Shipping");
        valid.setAmount(new BigDecimal("1.00"));
        valid.setItemId(1L);
        assertTrue(validator.validate(valid).isEmpty());
    }

    @Test
    void expenseInsertRequiresPositiveAmount() {
        ExpenseInsertDTO request = new ExpenseInsertDTO();
        request.setName("Shipping");
        request.setItemId(1L);

        request.setAmount(BigDecimal.ZERO);
        assertFalse(validator.validate(request).isEmpty());

        request.setAmount(new BigDecimal("-0.01"));
        assertFalse(validator.validate(request).isEmpty());
    }

    @Test
    void itemUpdateRejectsNonPositivePricesAndFutureDates() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setName("Item");
        update.setBuyPrice(BigDecimal.ZERO);
        update.setSellPrice(new BigDecimal("-1"));
        update.setBuyDate(LocalDate.now().plusDays(1));
        update.setSellDate(LocalDate.now().plusDays(1));

        assertFalse(validator.validate(update).isEmpty());

        update.setBuyPrice(new BigDecimal("0.01"));
        update.setSellPrice(new BigDecimal("0.01"));
        update.setBuyDate(LocalDate.now());
        update.setSellDate(LocalDate.now());
        assertTrue(validator.validate(update).isEmpty());
    }

    @Test
    void itemUpdateAllowsOmittedOptionalFieldsAndRejectsBlankName() {
        ItemUpdateDTO update = new ItemUpdateDTO();
        update.setName("Item");
        assertTrue(validator.validate(update).isEmpty());

        update.setName(" ");
        assertFalse(validator.validate(update).isEmpty());
    }
}
