package com.gestiondocumental.security;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import com.gestiondocumental.users.entity.Role;
import com.gestiondocumental.users.entity.User;
import com.gestiondocumental.users.repository.UserRepository;

import io.jsonwebtoken.Claims;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SecurityErrorResponse errorResponse;

    private JwtAuthenticationFilter filter;
    private MockHttpServletRequest request;
    private MockHttpServletResponse response;
    private MockFilterChain chain;

    @BeforeEach
    void setUp() {
        filter = new JwtAuthenticationFilter(jwtService, userRepository, errorResponse);
        request = new MockHttpServletRequest("GET", "/api/users");
        request.setServletPath("/api/users");
        request.addHeader("Authorization", "Bearer valid-token");
        response = new MockHttpServletResponse();
        chain = new MockFilterChain();
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void roleIsReloadedFromDatabaseOnEveryRequest() throws Exception {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("7");
        when(jwtService.isValid("valid-token")).thenReturn(true);
        when(jwtService.getClaims("valid-token")).thenReturn(claims);
        when(userRepository.findById(7L)).thenReturn(Optional.of(user(Role.ROLE_APPROVER, true)));

        filter.doFilter(request, response, chain);

        assertTrue(SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(authority -> "ROLE_APPROVER".equals(authority.getAuthority())));
        verify(errorResponse, never()).write(any(), any(), any(), any(), any(), any());
    }

    @Test
    void loginIsSkippedByFilter() throws Exception {
        request.setServletPath("/api/auth/login");

        filter.doFilter(request, response, chain);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(jwtService, never()).isValid(any());
    }

    @Test
    void inactiveUserIsRejectedWithProblemDetail() throws Exception {
        Claims claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("8");
        when(jwtService.isValid("valid-token")).thenReturn(true);
        when(jwtService.getClaims("valid-token")).thenReturn(claims);
        when(userRepository.findById(8L)).thenReturn(Optional.of(user(Role.ROLE_UPLOADER, false)));

        filter.doFilter(request, response, chain);

        verify(errorResponse).write(any(), any(), eq(HttpStatus.FORBIDDEN),
                eq("AUTH_ACCOUNT_DISABLED"), any(), any());
        assertNull(chain.getRequest());
    }

    @Test
    void invalidTokenIsRejectedWithProblemDetail() throws Exception {
        when(jwtService.isValid("valid-token")).thenReturn(false);

        filter.doFilter(request, response, chain);

        verify(errorResponse).write(any(), any(), eq(HttpStatus.UNAUTHORIZED),
                eq("AUTH_INVALID_CREDENTIALS"), any(), any());
        assertNull(chain.getRequest());
    }

    private User user(Role role, boolean active) {
        User user = new User();
        user.setId(7L);
        user.setFullName("Usuario");
        user.setEmail("user@ejemplo.local");
        user.setPasswordHash("hash");
        user.setRole(role);
        user.setActive(active);
        return user;
    }
}
