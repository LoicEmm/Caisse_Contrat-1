package com.example.backend.cash;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.backend.accounts.AccountRole;
import com.example.backend.accounts.AccountStatus;
import com.example.backend.accounts.UserAccount;
import com.example.backend.accounts.UserAccountRepository;
import com.example.backend.security.UserSignatureRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CashVoucherServiceTests {

    private final CashRequestRepository requests = mock(CashRequestRepository.class);
    private final CashVoucherRepository vouchers = mock(CashVoucherRepository.class);
    private final CashVoucherSequenceRepository sequences = mock(CashVoucherSequenceRepository.class);
    private final CashRequestEventRepository events = mock(CashRequestEventRepository.class);
    private final UserAccountRepository accounts = mock(UserAccountRepository.class);
    private final CashVoucherVisaRepository visas = mock(CashVoucherVisaRepository.class);
    private final UserSignatureRepository signatures = mock(UserSignatureRepository.class);
    private final CashVoucherService service = new CashVoucherService(
            requests,
            vouchers,
            sequences,
            events,
            accounts,
            visas,
            signatures,
            Clock.fixed(Instant.parse("2026-12-07T12:00:00Z"), ZoneOffset.UTC),
            "1",
            5);

    @Test
    void requiresDirectionVisaBeforeCashVisa() {
        UUID requestId = UUID.fromString("6a7cd6f6-040b-45e8-92d3-d72f117e105e");
        UUID voucherId = UUID.fromString("a0e30ba9-4638-42b4-9f4e-8512bb43cb33");
        UserAccount cashier = mock(UserAccount.class);
        UserAccount beneficiary = mock(UserAccount.class);
        CashRequest request = mock(CashRequest.class);
        CashVoucher voucher = mock(CashVoucher.class);

        when(accounts.findByEmailIgnoreCase("cashier@example.test")).thenReturn(Optional.of(cashier));
        when(cashier.getStatus()).thenReturn(AccountStatus.ACTIVE);
        when(cashier.getRole()).thenReturn(AccountRole.COMPTABLE);
        when(cashier.getId()).thenReturn(UUID.fromString("db03b2a1-6ba0-4bfc-94e3-7d3b46e7c56e"));
        when(requests.findById(requestId)).thenReturn(Optional.of(request));
        when(request.getStatus()).thenReturn(CashRequestStatus.BON_EMIS);
        when(request.getRequester()).thenReturn(beneficiary);
        when(beneficiary.getId()).thenReturn(UUID.fromString("b74a057e-05e8-411b-8db5-11170f927567"));
        when(vouchers.lockByRequestId(requestId)).thenReturn(Optional.of(voucher));
        when(voucher.getId()).thenReturn(voucherId);
        when(voucher.getStatus()).thenReturn(CashVoucherStatus.EMIS);
        when(visas.existsByVoucherIdAndType(voucherId, CashVoucherVisaType.CAISSE)).thenReturn(false);
        when(visas.existsByVoucherIdAndType(voucherId, CashVoucherVisaType.DIRECTION)).thenReturn(false);

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> service.sign(requestId, CashVoucherVisaType.CAISSE, "cashier@example.test", Instant.now()));

        assertEquals("Le visa Caisse nécessite d'abord le visa Direction.", error.getMessage());
        verify(signatures, never()).findById(cashier.getId());
    }
}
