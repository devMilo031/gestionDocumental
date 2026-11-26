-- Usuario administrador inicial SOLO para desarrollo local.
-- Valores por defecto definidos en application.yml (spring.flyway.placeholders) y
-- sobreescribibles con SEED_ADMIN_FULL_NAME, SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD_HASH.
-- SEED_ADMIN_PASSWORD_HASH debe ser un hash BCrypt; la contraseña por defecto se documenta en README.md.
-- Inserción idempotente: no crea duplicados si el correo ya existe (con independencia de mayúsculas).

INSERT INTO users (full_name, email, password_hash, role, active)
SELECT '${seedAdminFullName}', '${seedAdminEmail}', '${seedAdminPasswordHash}', 'ROLE_ADMIN', TRUE
WHERE NOT EXISTS (
    SELECT 1
    FROM users
    WHERE lower(email) = lower('${seedAdminEmail}')
);
