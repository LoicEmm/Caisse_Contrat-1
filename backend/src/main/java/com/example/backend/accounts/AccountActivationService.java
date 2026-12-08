package com.example.backend.accounts;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountActivationService {

    private static final Duration TOKEN_LIFETIME = Duration.ofHours(24);
    private final AccountService accounts;
    private final AccountActivationTokenRepository tokens;
    private final PasswordEncoder passwordEncoder;
    private final EmployeePhotoService photos;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Autowired
    public AccountActivationService(
            AccountService accounts,
            AccountActivationTokenRepository tokens,
            PasswordEncoder passwordEncoder,
            EmployeePhotoService photos) {
        this(accounts, tokens, passwordEncoder, photos, Clock.systemUTC());
    }

    AccountActivationService(
            AccountService accounts,
            AccountActivationTokenRepository tokens,
            PasswordEncoder passwordEncoder,
            EmployeePhotoService photos,
            Clock clock) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.photos = photos;
        this.clock = clock;
    }

    @Transactional
    public ProvisionedAccount createPendingAccount(
            AccountRequest request,
            EmployeePhotoService.Photo photo) {
        UserAccount account = accounts.createPendingAccount(request);
        if (photo != null) {
            photos.store(account, photo);
        }
        return new ProvisionedAccount(account, issueActivationLink(account));
    }

    @Transactional
    public String issueActivationLink(UserAccount account) {
        if (account.getStatus() != AccountStatus.PENDING) {
            throw new IllegalArgumentException("Seuls les comptes en attente d’activation peuvent recevoir une nouvelle invitation.");
        }
        byte[] tokenBytes = new byte[32];
        secureRandom.nextBytes(tokenBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
        Instant now = clock.instant();
        tokens.deleteByAccount_Id(account.getId());
        tokens.flush();
        tokens.save(new AccountActivationToken(
                sha256(rawToken),
                account,
                now.plus(TOKEN_LIFETIME),
                now));

        String activationUrl = frontendUrl.replaceAll("/+$", "")
                + "/activation?token="
                + java.net.URLEncoder.encode(rawToken, StandardCharsets.UTF_8);
        return activationUrl;
    }

    @Transactional
    public void invalidateActivation(UUID accountId) {
        tokens.deleteByAccount_Id(accountId);
    }

    @Transactional
    public void activate(String rawToken, String password) {
        String hash = sha256(rawToken);
        AccountActivationToken token = tokens.findById(hash)
                .orElseThrow(() -> new IllegalArgumentException("Le lien d’activation est invalide ou a déjà été utilisé."));
        Instant now = clock.instant();
        if (!token.getExpiresAt().isAfter(now)) {
            throw new IllegalArgumentException("Le lien d’activation a expiré. Demandez à l’administrateur de renvoyer l’invitation.");
        }
        UserAccount account = token.getAccount();
        if (account.getStatus() != AccountStatus.PENDING) {
            throw new IllegalArgumentException("Ce compte n’attend plus d’activation.");
        }
        account.activateWithPassword(passwordEncoder.encode(password));
        tokens.delete(token);
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 n’est pas disponible.", exception);
        }
    }

    public record ProvisionedAccount(UserAccount account, String activationUrl) {
    }
}
