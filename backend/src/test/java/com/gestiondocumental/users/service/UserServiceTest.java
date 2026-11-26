package com.gestiondocumental.users.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.gestiondocumental.config.LoginPolicyProperties;
import com.gestiondocumental.exception.DuplicateEmailException;
import com.gestiondocumental.users.dto.request.CreateUserRequest;
import com.gestiondocumental.users.dto.request.UpdateUserRequest;
import com.gestiondocumental.users.dto.response.UserResponse;
import com.gestiondocumental.users.dto.response.UserSummary;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder, new LoginPolicyProperties(5, 15));
    }

    @Test
    void createHashesPasswordAndReturnsActiveUser() {
        CreateUserRequest request = new CreateUserRequest("Nuevo Usuario", "nuevo@ejemplo.local",
                "Password123!", Role.ROLE_UPLOADER);
        when(userRepository.existsByEmailIgnoreCase(request.email())).thenReturn(false);
        when(passwordEncoder.encode(request.password())).thenReturn("hash-bcrypt");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = userService.create(request);

        assertEquals("Nuevo Usuario", response.fullName());
        assertEquals(Role.ROLE_UPLOADER, response.role());
        assertTrue(response.active());
        verify(userRepository).save(org.mockito.ArgumentMatchers.argThat(user ->
                "hash-bcrypt".equals(user.getPasswordHash()) && user.isActive()));
    }

    @Test
    void createRejectsDuplicateEmailIgnoringCase() {
        CreateUserRequest request = new CreateUserRequest("Otro", "ADMIN@ejemplo.local",
                "Password123!", Role.ROLE_ADMIN);
        when(userRepository.existsByEmailIgnoreCase(request.email())).thenReturn(true);

        assertThrows(DuplicateEmailException.class, () -> userService.create(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    void updateChangesRoleAndActive() {
        User user = user(9L, Role.ROLE_UPLOADER, true);
        when(userRepository.findById(9L)).thenReturn(Optional.of(user));

        UserResponse response = userService.update(9L,
                new UpdateUserRequest(Role.ROLE_APPROVER, false));

        assertEquals(Role.ROLE_APPROVER, response.role());
        assertFalse(response.active());
    }

    @Test
    void failedLoginLocksUserWhenThresholdIsReached() {
        User user = user(3L, Role.ROLE_ADMIN, true);
        user.setFailedLoginAttempts(4);
        when(userRepository.findById(3L)).thenReturn(Optional.of(user));

        userService.registerFailedLogin(3L);

        assertEquals(5, user.getFailedLoginAttempts());
        assertNotNull(user.getLockedUntil());
        assertTrue(user.getLockedUntil().isAfter(Instant.now()));
    }

    @Test
    void resetFailedLoginClearsCounterAndLock() {
        User user = user(3L, Role.ROLE_ADMIN, true);
        user.setFailedLoginAttempts(5);
        user.setLockedUntil(Instant.now().plusSeconds(60));
        when(userRepository.findById(3L)).thenReturn(Optional.of(user));

        userService.resetFailedLogin(3L);

        assertEquals(0, user.getFailedLoginAttempts());
        assertEquals(null, user.getLockedUntil());
    }

    @Test
    void findApproversOnlyReturnsActiveApprovers() {
        when(userRepository.findByRoleAndActiveTrue(Role.ROLE_APPROVER))
                .thenReturn(List.of(user(8L, Role.ROLE_APPROVER, true)));

        List<UserSummary> approvers = userService.findApprovers();

        assertEquals(1, approvers.size());
        assertEquals(Role.ROLE_APPROVER, approvers.get(0).role());
    }

    private User user(Long id, Role role, boolean active) {
        User user = new User();
        user.setId(id);
        user.setFullName("Usuario " + id);
        user.setEmail("user" + id + "@ejemplo.local");
        user.setPasswordHash("hash");
        user.setRole(role);
        user.setActive(active);
        return user;
    }
}
