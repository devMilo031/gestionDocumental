package com.gestiondocumental.users.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.gestiondocumental.config.LoginPolicyProperties;
import com.gestiondocumental.exception.DuplicateEmailException;
import com.gestiondocumental.exception.ResourceNotFoundException;
import com.gestiondocumental.users.dto.request.CreateUserRequest;
import com.gestiondocumental.users.dto.request.UpdateUserRequest;
import com.gestiondocumental.users.dto.response.UserResponse;
import com.gestiondocumental.users.dto.response.UserSummary;
import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.mapper.UserMapper;
import com.gestiondocumental.users.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginPolicyProperties loginPolicy;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       LoginPolicyProperties loginPolicy) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginPolicy = loginPolicy;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return userRepository.findAll().stream()
                .map(UserMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserSummary> findApprovers() {
        return userRepository.findByRoleAndActiveTrue(Role.ROLE_APPROVER).stream()
                .map(UserMapper::toSummary)
                .toList();
    }

    /** El filtro JWT necesita recargar el usuario en cada petición. */
    @Transactional(readOnly = true)
    public User findByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("El usuario no existe"));
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new DuplicateEmailException();
        }

        User user = new User();
        user.setFullName(request.fullName());
        user.setEmail(request.email());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setActive(true);
        user.setFailedLoginAttempts(0);

        return UserMapper.toResponse(userRepository.save(user));
    }

    /** Cambios de rol/estado: el siguiente request ya los ve porque el filtro recarga la BD. */
    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("El usuario no existe"));

        if (request.role() != null) {
            user.setRole(request.role());
        }
        if (request.active() != null) {
            user.setActive(request.active());
        }

        return UserMapper.toResponse(user);
    }

    /**
     * Transacción nueva para que el contador se persista aunque el login termine
     * lanzando InvalidCredentialsException.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registerFailedLogin(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("El usuario no existe"));

        int attempts = user.getFailedLoginAttempts() + 1;
        user.setFailedLoginAttempts(attempts);
        if (attempts >= loginPolicy.maxFailedAttempts()) {
            user.setLockedUntil(Instant.now().plus(loginPolicy.lockMinutes(), ChronoUnit.MINUTES));
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void resetFailedLogin(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("El usuario no existe"));
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
    }
}
