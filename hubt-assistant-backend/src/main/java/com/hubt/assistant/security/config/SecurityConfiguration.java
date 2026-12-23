package com.hubt.assistant.security.config;

import com.hubt.assistant.security.jwt.JwtAuthenticationFilter;
import com.hubt.assistant.common.api.ApiErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;

import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;


@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfiguration {

    private final JwtAuthenticationFilter
            jwtAuthenticationFilter;
    private final ObjectMapper objectMapper;


    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http

                // =================================================
                // CSRF
                // =================================================
                .csrf(
                        csrf -> csrf.disable()
                )


                // =================================================
                // SESSION
                // =================================================
                .sessionManagement(
                        session -> session
                                .sessionCreationPolicy(
                                        SessionCreationPolicy.STATELESS
                                )
                )


                // Missing/expired/invalid JWT is 401; an authenticated user
                // lacking the required role is 403. Keep all role rules intact.
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, error) -> {
                            response.setHeader("WWW-Authenticate", "Bearer");
                            writeSecurityError(response, 401, "UNAUTHENTICATED",
                                    "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.");
                        })
                        .accessDeniedHandler((request, response, error) ->
                                writeSecurityError(response, 403, "FORBIDDEN",
                                        "Tài khoản không có quyền thực hiện chức năng này.")))
                
                // =================================================
                // AUTHORIZATION
                // =================================================
                .authorizeHttpRequests(
                        auth -> auth


                                // =================================
                                // PUBLIC
                                // =================================
                                .requestMatchers(

                                        "/api/v1/public/**",

                                        "/api/v1/auth/register",

                                        "/api/v1/auth/login",

                                        "/api/v1/auth/refresh-token",

                                        "/api/v1/auth/forgot-password",

                                        "/api/v1/auth/verify-reset-otp",

                                        "/api/v1/auth/reset-password",

                                        "/uploads/**",

                                        "/swagger-ui/**",

                                        "/swagger-ui.html",

                                        "/v3/api-docs/**",

                                        "/actuator/health"
                                )
                                .permitAll()


                                .requestMatchers("/api/v1/admin/management/users", "/api/v1/admin/management/users/**")
                                .hasRole("SYSTEM_ADMIN")

                                // =================================
                                // SYSTEM ADMIN
                                // UNIVERSITY ADMIN
                                // =================================
                                .requestMatchers(
                                        "/api/v1/admin/**"
                                )
                                .hasAnyRole(
                                        "SYSTEM_ADMIN",
                                        "UNIVERSITY_ADMIN"
                                )


                                // =================================
                                // SYSTEM HEALTH (ADMIN ONLY)
                                // =================================
                                .requestMatchers(
                                        "/api/v1/system/**"
                                )
                                .hasAnyRole(
                                        "SYSTEM_ADMIN",
                                        "UNIVERSITY_ADMIN"
                                )


                                // =================================
                                // CANDIDATE & PARENT PORTAL
                                // =================================
                                .requestMatchers(
                                        "/api/v1/candidates/**", "/api/v1/candidate/**"
                                )
                                .hasAnyRole(
                                        "CANDIDATE",
                                        "PARENT"
                                )


                                // =================================
                                // AUTH USER
                                // =================================
                                .requestMatchers(

                                        "/api/v1/auth/me",

                                        "/api/v1/auth/change-password",

                                        "/api/v1/auth/logout"

                                )
                                .authenticated()


                                // =================================
                                // DEFAULT
                                // =================================
                                .anyRequest()
                                .authenticated()
                )


                // =================================================
                // JWT FILTER
                // =================================================
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );


        return http.build();
    }


    private void writeSecurityError(HttpServletResponse response, int status, String code, String message) throws IOException {
        if (response.isCommitted()) return;
        response.setStatus(status);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        objectMapper.writeValue(response.getOutputStream(),
                new ApiErrorResponse(false, code, message, Map.of(), Instant.now()));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder(
                12
        );
    }
}