# FASE 0 — Infraestructura y cimientos

## 1. Objetivo

Dejar un entorno reproducible (PostgreSQL + LocalStack sobre WSL2) y los esqueletos de backend y frontend con seguridad, errores RFC 7807 y configuración de storage listos para que las fases 1-4 solo añadan funcionalidad de negocio.

## 2. Historias cubiertas

Ninguna historia de usuario directamente. Es prerrequisito técnico de todas; habilita los requisitos de `AGENT_CONTEXT.md` (stack, migraciones, JWT, storage S3 y convenciones de frontend).

## 3. Prerrequisitos

- Windows 10/11 con WSL2 disponible y virtualización activada en BIOS.
- Java 21 JDK, Node 20+ / npm, Maven o Gradle (se prefiere Maven Wrapper), Docker Desktop con integración WSL2 **o** Docker Engine dentro de la distro.
- Acceso a Internet para descargar imágenes y dependencias.

## 4. Tareas

### 4.1 Máquina virtual WSL2

- [x] Instalar distro Ubuntu: `wsl --install -d Ubuntu-22.04`, reiniciar y crear usuario Linux. (Usuario Linux creado: `milo`.)
- [x] Instalar Docker dentro de WSL2: `curl -fsSL https://get.docker.com | sudo sh`, `sudo usermod -aG docker $USER`, verificar `docker ps`. (Se satisfizo con la integración WSL2 de Docker Desktop, opción recomendada; `docker ps` verificado desde Windows y desde `Ubuntu-22.04`. No se instaló Docker Engine puro en la distro.)
- [x] **Recomendado**: usar Docker Desktop con el motor WSL2 para que los puertos publicados sean accesibles desde Windows en `localhost`, evitando cambios de IP. Si se usa Docker Engine puro dentro de WSL2, obtener la IP con `hostname -I` y añadir `localstack.local` al `/etc/hosts` de WSL2 y al `C:\Windows\System32\drivers\etc\hosts` de Windows.
- [x] Documentar en el README la IP/nombre elegido; las propiedades `storage.s3.endpoint` y `storage.s3.public-endpoint` se rellenarán con ese valor. (Endpoint elegido: `http://localhost:4566` para ambos.)

### 4.2 docker-compose.yml (raíz del proyecto)

- [x] Crear `docker-compose.yml` con:
  - `postgres`: imagen `postgres:16`, base `gestion_documental`, usuario/contraseña por variables de entorno, volumen `pgdata:/var/lib/postgresql/data`, puerto `5432`, healthcheck `pg_isready`.
  - `localstack`: imagen `localstack/localstack:4.13.1` (ver nota abajo), puerto `4566`, variable `SERVICES=s3`, volumen `localstack-data:/var/lib/localstack`, healthcheck contra `http://localhost:4566/_localstack/health`.
  - Red interna `gestion-documental-net`.
- [x] Crear `.env.example` con `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `AWS_REGION=us-east-1`, `S3_BUCKET=gestion-documental`. Copiar a `.env` (no versionar el real; añadir a `.gitignore`).
- [x] Arrancar: `docker compose up -d` y verificar `docker compose ps` con ambos servicios `healthy`.
- [x] Instalar `awscli-local` (`pipx install awscli-local` o `pip install awscli-local`) y crear el bucket: `awslocal s3 mb s3://gestion-documental`. Verificar `awslocal s3 ls`.
- [x] Aplicar CORS al bucket para permitir GETs directos desde el navegador (origen `http://localhost:4200`, método `GET`) mediante `awslocal s3api put-bucket-cors --bucket gestion-documental --cors-configuration file://cors.json`, con:
  ```json
  { "CORSRules": [{ "AllowedOrigins": ["http://localhost:4200"],
                    "AllowedMethods": ["GET", "HEAD"],
                    "AllowedHeaders": ["*"], "MaxAgeSeconds": 3000 }] }
  ```

> Nota (2026-11-25): `localstack/localstack:latest` pasó a la serie 2026.x y exige `LOCALSTACK_AUTH_TOKEN` (exit code 55 sin licencia). Se fija `4.13.1`, última versión community estable sin autenticación, y se documenta en el README. El healthcheck acepta `s3` en `available` o `running`.

### 4.3 Backend base

- [x] Generar proyecto Maven/Gradle: `backend/` con Java 21 y Spring Boot 3.x. (Maven Wrapper 3.3.4; Spring Boot 3.5.16.)
- [x] Dependencias: `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-security`, `spring-boot-starter-validation`, `spring-boot-starter-aop` (si se usa AOP), `flyway-core`, `postgresql`, `jjwt-api/impl/jackson`, `software.amazon.awssdk:s3`, `lombok`, `spring-boot-starter-test`, `spring-security-test`, `testcontainers` (junit-jupiter, postgresql, localstack). (Añadidos además `spring-boot-starter-actuator` y `flyway-database-postgresql`; ver nota abajo.)
- [x] Estructura de paquetes: `com.gestiondocumental` con `config`, `security`, `exception`, `common`, y carpetas vacías `auth`, `users`, `folders`, `documents`, `reviews`, `audit`.
- [x] `application.yml` con datasource (variables de entorno), Flyway activado, JWT (`security.jwt.secret`, `security.jwt.expiration-minutes`) y storage:
  ```yaml
  storage:
    s3:
      endpoint: http://localhost:4566
      public-endpoint: http://localhost:4566
      region: us-east-1
      bucket: gestion-documental
      access-key: test
      secret-key: test
  file:
    max-size-mb: 20
    allowed-extensions: pdf,docx,xlsx
  ```
- [x] `@ConfigurationProperties(prefix = "storage.s3")` en `record S3Properties` y bean `S3Client` con `endpointOverride(URI.create(endpoint))`, `region(Region.of(...))`, `credentialsProvider(StaticCredentialsProvider...)`, `serviceConfiguration(S3Configuration.builder().pathStyleAccessEnabled(true).build())`.
- [x] `SecurityConfig`: `SecurityFilterChain` con `SessionCreationPolicy.STATELESS`, CSRF desactivado, CORS para `http://localhost:4200`, `/api/auth/**` permitido, resto `authenticated()`, `BCryptPasswordEncoder`, `AuthenticationManager` y `@EnableMethodSecurity`.
- [x] `GlobalExceptionHandler` (`@RestControllerAdvice`) con manejadores para `MethodArgumentNotValidException` (400), `AccessDeniedException` (403), entidad no encontrada (404), conflicto (409), `MaxUploadSizeExceededException` (413) y `Exception` (500). Todos devuelven `ProblemDetail`. (Se añadieron `NoResourceFoundException` y `NoHandlerFoundException` al manejador de 404 para no convertir rutas inexistentes en 500.)
- [x] `application-test.yml` para tests con Testcontainers y credenciales de S3 dummy.

> Nota (2026-11-25): Spring Initializr ya solo genera Boot 4.x, por lo que el `pom.xml` se escribió manualmente con Boot 3.5.16 y el wrapper se tomó de un proyecto temporal. Boot 3.5 no gestiona AWS SDK v2 (BOM 2.59.9 importado), Flyway 11 requiere `flyway-database-postgresql` y se añadió Actuator para `/actuator/health`. Verificado: `./mvnw clean verify` → BUILD SUCCESS y `/actuator/health` → `UP`.

### 4.4 Frontend base

- [x] Generar proyecto Angular: `frontend/` con `ng new --standalone --style=scss --routing`. (Angular CLI 22.2.1, `--file-name-style-guide=2016` para conservar los nombres `*.component.ts` del plan.)
- [x] Añadir Angular Material (`ng add @angular/material`), elegir tema y tipografía. (Material 22.3.0, tema `azure-blue` + Roboto, generado por el schematic.)
- [x] `app.config.ts`: `provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`, `provideRouter(routes)`, `provideAnimationsAsync()`.
- [x] `core/models`: `role.model.ts` (`Role = 'ROLE_ADMIN' | 'ROLE_UPLOADER' | 'ROLE_APPROVER'`), `user.model.ts`, `problem-detail.model.ts`. (Se añade `auth.model.ts` con los contratos de login.)
- [x] `core/services/token.service.ts`: guardar/leer/borrar JWT en `sessionStorage`; expuesto como signal.
- [x] `core/services/auth.service.ts`: `isAuthenticated()` signal, `currentUser()` signal, `login()`, `logout()`, `hasRole()` (+ `hasAnyRole()` para el guard).
- [x] `core/interceptors/auth.interceptor.ts`: añade `Authorization: Bearer <token>` salvo que la URL empiece por `/api/auth/login`.
- [x] `core/interceptors/error.interceptor.ts`: en 401 limpia sesión y navega a `/login` con `returnUrl`; en 403 muestra mensaje; en el resto extrae `ProblemDetail.detail` y lo publica en un servicio de notificaciones. Evitar redirección cuando la petición ya es a `/login`.
- [x] `core/guards/auth.guard.ts` y `core/guards/role.guard.ts`: `CanActivateFn` que comprueban sesión y rol; redirigen a `/login` o a `/forbidden`.
- [x] `core/layout/main-layout.component.ts`: toolbar + sidenav con menú construido a partir del rol del usuario; incluir `<router-outlet>`.
- [x] `app.routes.ts`: ruta raíz protegida con el layout y hijos lazy de `auth`, `admin`, `folders`, `documents`, `approvals`, `audit` (las features se crearán en fases posteriores; dejar rutas pendientes documentadas).

> Nota (2026-11-25): el CLI global es 22.2.1 y Node 24, así que se genera Angular 22 (cumple "17+") en lugar de instalar una versión antigua incompatible con el entorno. `provideAnimationsAsync()` sigue existiendo en v22 pero está deprecado desde 20.2 (`animate.enter`/`animate.leave`); se mantiene porque el plan lo exige y se instaló `@angular/animations` para que compile. Las features aún no implementadas se resuelven con un `PlaceholderComponent` lazy y comentarios con la fase destino, de modo que `npm run build` funcione desde hoy. Se añaden 21 tests Vitest de sesión, interceptores, guards y rutas reales. Verificado: `npm run build` y `npm test -- --watch=false` → OK.

### 4.5 Verificación de la fase

- [x] `docker compose ps` → postgres y localstack healthy; `awslocal s3 ls` → bucket visible.
- [x] `./mvnw clean verify` (aún sin tests de negocio) compila.
- [x] `npm run build` compila; arrancar `npm start` y comprobar que `/forbidden` responde y que una ruta protegida redirige a `/login`.

> Nota (2026-11-25): ejecutado todo. `docker compose ps` → ambos `healthy`; `awslocal s3 ls` → `gestion-documental` (se invocó con la ruta absoluta de `%APPDATA%\Python\Python314\Scripts\awslocal.bat` porque el PATH de la sesión no lo tenía); `get-bucket-cors` → `GET`/`HEAD` desde `http://localhost:4200`. `./mvnw.cmd clean verify` → BUILD SUCCESS; `./mvnw.cmd spring-boot:run` → `{"status":"UP"}` en `/actuator/health` y Flyway conectado a PostgreSQL 16.16 sin migraciones de negocio. `npm run build` → OK; `npm start -- --port 4200` → `/forbidden` y `/folders` devuelven 200 (SPA fallback). La redirección client-side de `/folders` a `/login?returnUrl=%2Ffolders` y el rol no autorizado a `/forbidden` se comprueban con `app.routes.spec.ts` (RouterTestingHarness sobre las rutas reales) porque el entorno no dispone de navegador automatizado. `npm test -- --watch=false` → 6 archivos, 21 tests OK. Los servidores temporales se detuvieron tras la verificación.

## 5. Definition of Done

- [x] Contenedores y bucket reproducibles desde cero con `docker compose up -d` + un solo comando de creación de bucket. (Comprobado al construirlos en 4.2; no se repitió `down -v` para no borrar el volumen actual.)
- [x] Backend arranca con `./mvnw spring-boot:run` y `/actuator/health` (si se añade actuator) o el log de Flyway indicando conexión correcta.
- [x] Frontend compila y el interceptor/guards están implementados, aunque las pantallas reales lleguen en la Fase 1.
- [x] README inicial con pasos de WSL2, Docker, bucket y credenciales de ejemplo.

## 6. Riesgos y notas

- Si se usa Docker Engine puro en WSL2, la IP puede cambiar tras reiniciar: documentar el paso de actualización de `hosts` y de las propiedades.
- El presigned URL generado por el backend debe usar `public-endpoint`; si el navegador está en Windows y LocalStack en WSL2, `localhost:4566` funciona con Docker Desktop, pero no necesariamente con Docker Engine puro.
- No crear aún tablas de negocio: se introducen con Flyway en las fases 1-3 para mantener el historial de migraciones ordenado.
