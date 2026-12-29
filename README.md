# Gestión Documental

Aplicación web para subir documentos, enviarlos a revisión y aprobarlos o devolverlos con comentarios. Guarda todas las versiones y registra **quién hizo qué y cuándo** en un historial que no se puede modificar.

Proyecto personal de portafolio, hecho con **Java 21 + Spring Boot 3**, **Angular 22** y **PostgreSQL**.

![Explorador de carpetas con documentos en distintos estados](docs/img/explorador.png)

## Qué resuelve

Cuando un contrato circula por correo es difícil saber cuál es la última versión, quién la aprobó o por qué se devolvió. Aquí cada documento tiene un estado visible, un responsable y un historial completo.

- **Carpetas y archivos:** carpetas anidadas y carga de PDF, DOCX y XLSX de hasta 20 MB.
- **Revisión:** se envía a una persona concreta, que aprueba o devuelve. Devolver exige explicar el motivo.
- **Versiones:** cada corrección crea una versión nueva; las anteriores se pueden seguir descargando.
- **Auditoría:** historial por documento y vista global con filtros, incluso de documentos eliminados.
- **Tres roles:** administración, carga y revisión, cada uno con su menú y sus permisos.
- **Interfaz:** adaptada a móvil, con modo claro y oscuro según el sistema.

## Cómo avanza un documento

```mermaid
stateDiagram-v2
    state "Borrador" as DRAFT
    state "En revisión" as IN_REVIEW
    state "Cambios solicitados" as CHANGES
    state "Aprobado" as APPROVED

    [*] --> DRAFT: subir archivo
    DRAFT --> IN_REVIEW: enviar a revisión
    IN_REVIEW --> APPROVED: aprobar
    IN_REVIEW --> CHANGES: devolver con motivo
    CHANGES --> DRAFT: subir nueva versión
    CHANGES --> IN_REVIEW: reenviar
    APPROVED --> [*]
```

Mientras está en revisión, y una vez aprobado, el documento queda bloqueado: no se puede editar ni eliminar.

## Pruébalo

Solo necesitas [Docker](https://www.docker.com/products/docker-desktop/), con los puertos 4200, 4566, 5432 y 8080 libres. La primera vez tarda unos minutos, porque compila las imágenes.

```bash
git clone https://github.com/devMilo031/gestionDocumental.git
cd gestionDocumental
docker compose --profile app up -d --build --wait
docker compose --profile demo run --rm demo-data
```

Abre <http://localhost:4200> y entra con una de estas cuentas:

| Rol | Correo | Contraseña |
|---|---|---|
| Carga | `laura.mendez@gestiondocumental.local` | `Demo12345!` |
| Revisión | `andres.rojas@gestiondocumental.local` | `Demo12345!` |
| Administración | `admin@gestiondocumental.local` | `Admin12345!` |

Un recorrido corto: entra como Andrés, devuelve un documento con un comentario y luego entra como Laura para corregirlo y reenviarlo.

Para detenerlo, `docker compose --profile app down`. Si añades `-v`, también se borran los datos.

> Las personas, los documentos y las credenciales son ficticios y solo sirven en local. La configuración incluida no está pensada para producción.

## Capturas

| Historial de un documento | Decisión de revisión |
|---|---|
| ![Historial con envíos, devolución y aprobación](docs/img/detalle-historial.png) | ![Diálogo para aprobar o devolver](docs/img/revision.png) |

| Auditoría global, en modo oscuro | En móvil |
|---|---|
| ![Tabla de auditoría con filtros](docs/img/auditoria-oscuro.png) | ![Explorador y detalle a 375 píxeles](docs/img/movil.png) |

## Arquitectura

```mermaid
flowchart LR
    N[Navegador] -->|:4200| W[nginx + Angular 22]
    W -->|/api| B[Spring Boot 3]
    B -->|datos y auditoría| P[(PostgreSQL 16)]
    B -->|guarda archivos| S[(S3 local: VersityGW)]
    N -.->|descarga con enlace temporal| S
```

| Parte | Tecnologías |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security, JPA, Flyway |
| Frontend | Angular 22 (standalone y Signals), Angular Material 3, SCSS |
| Datos | PostgreSQL 16 y almacenamiento compatible con S3 |
| Tests | JUnit, Mockito, Testcontainers y Vitest |
| Infraestructura | Docker Compose y nginx |

## Decisiones técnicas

- **Auditoría inalterable.** Un trigger de PostgreSQL rechaza cualquier `UPDATE` o `DELETE` sobre el historial, aunque venga de SQL directo. Cada registro se guarda en la misma transacción que la acción: o se guardan ambos, o ninguno.
- **Un único lugar para las transiciones.** [`DocumentStateMachine`](backend/src/main/java/com/gestiondocumental/documents/service/DocumentStateMachine.java) decide qué cambios de estado son válidos y quién puede hacerlos; ningún controlador modifica el estado.
- **Sin decisiones pisadas.** Con bloqueo optimista, si dos acciones coinciden sobre el mismo documento, la segunda recibe un conflicto y la interfaz ofrece recargar.
- **Permisos al momento.** El JWT identifica a la persona, pero el rol y el estado de la cuenta se leen de la base de datos en cada petición. Desactivar a alguien tiene efecto inmediato.
- **Descargas directas.** El backend entrega un enlace de S3 que caduca a los 15 minutos, así que las descargas no pasan por él.
- **Sin archivos huérfanos.** Si la transacción falla después de subir un archivo, ese archivo se elimina de S3.
- **Errores uniformes.** La API responde con `ProblemDetail` (RFC 7807) y un código propio, que la interfaz traduce a mensajes comprensibles.

## Tests

| | Cantidad | Comando |
|---|---|---|
| Backend | 98 unitarios + 4 de integración | `./mvnw clean verify` (desde `backend/`, con Docker en marcha) |
| Frontend | 176, en 32 archivos | `npm test -- --watch=false` (desde `frontend/`) |

## Desarrollo

Necesitas JDK 21, Node 24 y Docker. En Windows usa `.\mvnw.cmd` en lugar de `./mvnw`.

```bash
docker compose up -d --wait                       # solo PostgreSQL y S3
cd backend && ./mvnw spring-boot:run              # http://localhost:8080
cd frontend && npm ci && npm start                # http://localhost:4200, en otra terminal
```

Si tienes la aplicación completa en marcha, detenla antes: usa los mismos puertos.

## Documentación

- [Plan de implementación](docs/PLAN_IMPLEMENTACION.md), con las [fases](docs/phases) y las [historias de usuario](docs/stories).
- [Convenciones técnicas](docs/AGENT_CONTEXT.md).
- [Bitácora](docs/BITACORA.md): variables de entorno, matriz de roles, mapa de endpoints y verificaciones de cada fase.

## Cómo se hizo

Definí los requisitos y revisé y aprobé los cambios. Para generar el código me apoyé en herramientas de IA, que trabajaron con las reglas del proyecto recogidas en [`AGENTS.md`](AGENTS.md).

El desarrollo avanzó por fases, con GitFlow: cada una parte de sus requisitos y se cierra con sus pruebas y una versión publicada.

## Licencia

Sin licencia de uso: todos los derechos reservados. Puedes leer el código y probarlo en local; para cualquier otro uso, pide permiso.
