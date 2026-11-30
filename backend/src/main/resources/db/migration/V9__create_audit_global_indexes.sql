-- La auditoría global se filtra por fecha, usuario y acción; se ordena por occurred_at DESC.
CREATE INDEX idx_audit_occurred_at ON document_audits (occurred_at DESC);
CREATE INDEX idx_audit_user_occurred ON document_audits (user_id, occurred_at DESC);
CREATE INDEX idx_audit_action_occurred ON document_audits (action_type, occurred_at DESC);
