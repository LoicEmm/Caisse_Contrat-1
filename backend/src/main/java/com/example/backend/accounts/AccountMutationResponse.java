package com.example.backend.accounts;

public record AccountMutationResponse(AccountResponse account, String activationUrl) {
}
