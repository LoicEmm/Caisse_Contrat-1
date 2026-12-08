package com.example.backend.accounts;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.test.util.ReflectionTestUtils;

class AccountActivationServiceTests {

    private static final Instant NOW = Instant.parse("2026-01-02T03:04:05Z");

    private final AccountService accounts = mock(AccountService.class);
    private final AccountActivationTokenRepository tokens = mock(AccountActivationTokenRepository.class);
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder =
            mock(org.springframework.security.crypto.password.PasswordEncoder.class);
    private final EmployeePhotoService photos = mock(EmployeePhotoService.class);
    private final UserAccount account = mock(UserAccount.class);
    private final AccountActivationService service = new AccountActivationService(
            accounts,
            tokens,
            passwordEncoder,
            photos,
            Clock.fixed(NOW, ZoneOffset.UTC));

    @BeforeEach
    void setFrontendUrl() {
        ReflectionTestUtils.setField(service, "frontendUrl", "https://app.example.test/");
        when(account.getId()).thenReturn(UUID.fromString("6a7cd6f6-040b-45e8-92d3-d72f117e105e"));
    }

    @Test
    void issuesSingleUseLinkAndStoresOnlyItsHash() throws Exception {
        when(account.getStatus()).thenReturn(AccountStatus.PENDING);
        when(tokens.save(any(AccountActivationToken.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        String activationUrl = service.issueActivationLink(account);
        String rawToken = URLDecoder.decode(
                URI.create(activationUrl).getRawQuery().substring("token=".length()),
                StandardCharsets.UTF_8);
        var savedToken = org.mockito.ArgumentCaptor.forClass(AccountActivationToken.class);

        assertTrue(activationUrl.startsWith("https://app.example.test/activation?token="));
        assertEquals(43, rawToken.length());
        InOrder tokenOperations = inOrder(tokens);
        tokenOperations.verify(tokens).deleteByAccount_Id(account.getId());
        tokenOperations.verify(tokens).flush();
        tokenOperations.verify(tokens).save(savedToken.capture());
        assertEquals(NOW.plusSeconds(24 * 60 * 60), savedToken.getValue().getExpiresAt());
        assertFalse(rawToken.equals(savedToken.getValue().getTokenHash()));
        assertEquals(sha256(rawToken), savedToken.getValue().getTokenHash());
    }

    @Test
    void activationLooksUpByHashAndDeletesTokenAfterSettingPassword() throws Exception {
        String rawToken = "one-time-token";
        String tokenHash = sha256(rawToken);
        AccountActivationToken token = mock(AccountActivationToken.class);
        when(tokens.findById(tokenHash)).thenReturn(Optional.of(token));
        when(token.getExpiresAt()).thenReturn(NOW.plusSeconds(60));
        when(token.getAccount()).thenReturn(account);
        when(account.getStatus()).thenReturn(AccountStatus.PENDING);
        when(passwordEncoder.encode("StrongPassword123!")).thenReturn("bcrypt-hash");
        doNothing().when(account).activateWithPassword("bcrypt-hash");

        service.activate(rawToken, "StrongPassword123!");

        verify(tokens).findById(tokenHash);
        verify(account).activateWithPassword("bcrypt-hash");
        verify(tokens).delete(token);
    }

    @Test
    void refusesToIssueLinkForAccountThatIsNotPending() {
        when(account.getStatus()).thenReturn(AccountStatus.ACTIVE);

        assertThrows(IllegalArgumentException.class, () -> service.issueActivationLink(account));

        verify(tokens, never()).deleteByAccount_Id(any());
        verify(tokens, never()).save(any());
    }

    @Test
    void refusesExpiredActivationLink() {
        String rawToken = "expired-token";
        AccountActivationToken token = mock(AccountActivationToken.class);
        when(tokens.findById(sha256(rawToken))).thenReturn(Optional.of(token));
        when(token.getExpiresAt()).thenReturn(NOW);

        assertThrows(IllegalArgumentException.class, () -> service.activate(rawToken, "StrongPassword123!"));

        verify(account, never()).activateWithPassword(anyString());
        verify(tokens, never()).delete(token);
    }

    private String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException exception) {
            throw new AssertionError(exception);
        }
    }
}
