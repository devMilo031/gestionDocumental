-- @Version en Document: bloqueo optimista para transiciones de estado concurrentes.
ALTER TABLE documents ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
