package com.example.backend.contracts;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.backend.accounts.AccountRequest;
import com.example.backend.accounts.AccountRole;
import com.example.backend.accounts.AccountService;
import com.example.backend.accounts.UserAccount;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class ContractTemplateDataPersistenceTests {

    @Autowired
    private AccountService accountService;

    @Autowired
    private EmploymentContractRepository contracts;

    @PersistenceContext
    private EntityManager entityManager;

    @Test
    void persistsAndReloadsTemplateFieldsAsJson() {
        UserAccount director = accountService.create(new AccountRequest(
                "DG-TEMPLATE-001",
                "Direction",
                "Test",
                "dg-template-test@digin.example",
                "Direction",
                "Directeur général",
                AccountRole.DIRECTEUR_GENERAL,
                null,
                null));
        UserAccount employee = accountService.createWithPassword(new AccountRequest(
                "EMP-TEMPLATE-001",
                "Employé",
                "Test",
                "employee-template-test@digin.example",
                "DEV",
                "Développeur",
                null,
                director.getId(),
                null), "hashed-password");
        Map<String, String> templateData = Map.of(
                "employerName", "DIGIN FACTORY",
                "duties", "Développement et maintenance",
                "weeklyHours", "40");
        EmploymentContract contract = new EmploymentContract(
                UUID.randomUUID(),
                employee,
                ContractType.CDI,
                LocalDate.of(2026, 1, 1),
                null,
                "Développeur",
                "DEV",
                "3 mois",
                "Abidjan",
                director,
                null,
                BigDecimal.valueOf(500000),
                BigDecimal.valueOf(25000),
                "Prime de transport",
                null,
                templateData,
                director.getId(),
                Instant.parse("2026-01-01T00:00:00Z"));
        contracts.saveAndFlush(contract);

        entityManager.clear();

        EmploymentContract reloaded = contracts.findById(contract.getId()).orElseThrow();
        assertEquals(templateData, reloaded.getTemplateData());
    }
}
