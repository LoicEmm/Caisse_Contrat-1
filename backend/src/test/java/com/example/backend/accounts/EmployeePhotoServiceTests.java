package com.example.backend.accounts;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class EmployeePhotoServiceTests {

    private final EmployeePhotoRepository photos = mock(EmployeePhotoRepository.class);
    private final EmployeePhotoService service = new EmployeePhotoService(photos);

    @Test
    void replacesAnExistingEmployeePhotoInsteadOfInsertingADuplicate() {
        UUID accountId = UUID.fromString("6a7cd6f6-040b-45e8-92d3-d72f117e105e");
        UserAccount account = mock(UserAccount.class);
        when(account.getId()).thenReturn(accountId);
        EmployeePhoto existingPhoto = new EmployeePhoto(account, new byte[] { 1, 2 }, "image/png", Instant.EPOCH);
        byte[] replacement = { 3, 4, 5 };
        when(photos.findById(accountId)).thenReturn(Optional.of(existingPhoto));

        service.store(account, new EmployeePhotoService.Photo(replacement, "image/png"));

        ArgumentCaptor<EmployeePhoto> savedPhoto = ArgumentCaptor.forClass(EmployeePhoto.class);
        verify(photos).save(savedPhoto.capture());
        assertSame(existingPhoto, savedPhoto.getValue());
        assertArrayEquals(replacement, savedPhoto.getValue().getData());
    }
}
