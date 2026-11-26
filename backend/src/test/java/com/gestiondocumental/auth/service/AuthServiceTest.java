package com.gestiondocumental.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.gestiondocumental.auth.dto.request.LoginRequest;
import com.gestiondocumental.auth.dto.response.LoginResponse;
import com.gestiondocumental.exception.AccountDisabledException;
import com.gestiondocumental.exception.AccountLockedException;
import com.gestiondocumental.exception.InvalidCredentialsException;
import com.gestiondocumental.security.JwtService;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;
import com.gestiondocumental.users.service.UserService;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserService userService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, userService, passwordEncoder, jwtService);
    }

    @Test
    void validCredentialsReturnTokenAndUserSummary() {
        User user = user(1L, Role.ROLE_ADMIN, true, null);
        when(userRepository.findByEmailIgnoreCase("ADMIN@ejemplo.local")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Password123!", "hash")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.expiresIn()).thenReturn(3600L);

        LoginResponse response = authService.login(new LoginRequest("ADMIN@ejemplo.local", "Password123!"));

        assertEquals("jwt-token", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(3600L, response.expiresIn());
        assertEquals(1L, response.user().id());
        assertEquals(Role.ROLE_ADMIN, response.user().role());
        verify(userService).resetFailedLogin(1L);
        verify(userService, never()).registerFailedLogin(anyLong());
    }

    @Test
    void unknownEmailUsesGenericInvalidCredentialsError() {
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.empty());

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("nobody@ejemplo.local", "Password123!")));
    }

    @Test
    void inactiveAccountIsForbidden() {
        User user = user(2L, Role.ROLE_UPLOADER, false, null);
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.of(user));

        assertThrows(AccountDisabledException.class,
                () -> authService.login(new LoginRequest("user@ejemplo.local", "Password123!")));
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void wrongPasswordIncrementsFailedAttempts() {
        User user = user(3L, Role.ROLE_ADMIN, true, null);
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(false);

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("user@ejemplo.local", "wrong")));
        verify(userService).registerFailedLogin(3L);
    }

    @Test
    void lockedAccountIsForbiddenEvenWithCorrectPassword() {
        User user = user(4L, Role.ROLE_ADMIN, true, Instant.now().plusSeconds(300));
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.of(user));

        assertThrows(AccountLockedException.class,
                () -> authService.login(new LoginRequest("user@ejemplo.local", "Password123!")));
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void expiredLockIsResetBeforeValidatingAgain() {
        User user = user(5L, Role.ROLE_ADMIN, true, Instant.now().minusSeconds(300));
        when(userRepository.findByEmailIgnoreCase(anyString())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");

        authService.login(new LoginRequest("user@ejemplo.local", "Password123!"));

        verify(userService, times(2)).resetFailedLogin(5L);
    }

    private User user(Long id, Role role, boolean active, Instant lockedUntil) {
        User user = new User();
        user.setId(id);
        user.setFullName("Usuario " + id);
        user.setEmail("user@ejemplo.local");
        user.setPasswordHash("hash");
        user.setRole(role);
        user.setActive(active);
        user.setLockedUntil(lockedUntil);
        return user;
    }
}
