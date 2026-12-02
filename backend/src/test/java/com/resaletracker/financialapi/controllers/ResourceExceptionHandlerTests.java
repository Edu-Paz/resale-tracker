package com.resaletracker.financialapi.controllers;

import com.resaletracker.financialapi.controllers.exceptions.ResourceExceptionHandler;
import com.resaletracker.financialapi.controllers.exceptions.StandardError;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class ResourceExceptionHandlerTests {

    private final ResourceExceptionHandler handler = new ResourceExceptionHandler();

    @Test
    void databaseErrorsDoNotExposeSqlOrDriverMessagesAndIncludeCorrelationId() {
        String sensitiveDatabaseMessage =
                "duplicate key value violates constraint; SQL: INSERT INTO tb_user (...); password=private";
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/categories");

        var response = handler.database(
                new DataIntegrityViolationException(sensitiveDatabaseMessage),
                request
        );

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        StandardError body = response.getBody();
        assertEquals(
                "The request could not be completed because it conflicts with stored data.",
                body.getMessage()
        );
        assertEquals("/categories", body.getPath());
        assertFalse(body.getMessage().contains("SQL"));
        assertFalse(body.getMessage().contains("private"));
        assertEquals(36, body.getErrorId().length());
    }
}
