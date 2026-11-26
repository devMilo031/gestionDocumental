package com.gestiondocumental.auth.service;

import java.time.Instant;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.gestiondocumental.auth.dto.request.LoginRequest;
import com.gestiondocumental.auth.dto.response.LoginResponse;
import com.gestiondocumental.exception.AccountDisabledException;
import com.gestiondocumental.exception.AccountLockedException;
import com.gestiondocumental.exception.InvalidCredentialsException;
import com.gestiondocumental.security.JwtService;
import com.gestiondocumental.users.dto.response.UserSummary;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.mapper.UserMapper;
import com.gestiondocumental.users.repository.UserRepository;
import com.gestiondocumental.users.service.UserService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, UserService userService, PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.identifier())
                .orElseThrow(InvalidCredentialsException::new);

        if (!user.isActive()) {
            throw new AccountDisabledException();
        }

        Instant now = Instant.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            throw new AccountLockedException();
        }
        if (user.getLockedUntil() != null) {
            // Bloqueo ya expirado: se reinicia el contador antes de volver a validar.
            userService.resetFailedLogin(user.getId());
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            userService.registerFailedLogin(user.getId());
            throw new InvalidCredentialsException();
        }

        userService.resetFailedLogin(user.getId());
        return new LoginResponse(jwtService.generateToken(user), "Bearer", jwtService.expiresIn(),
                UserMapper.toSummary(user));
    }

    public UserSummary currentUser(String email) {
        return UserMapper.toSummary(userService.findByEmail(email));
    }
}
