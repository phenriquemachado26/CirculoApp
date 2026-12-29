-- Migração 005: histórico de percursos por até sete dias.
-- Guarda somente pontos que se afastam pelo menos 30 m do último ponto salvo.

CREATE TABLE IF NOT EXISTS localizacao_historico (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conta_id INT UNSIGNED NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  precisao FLOAT NULL,
  registrado_em TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  CONSTRAINT chk_historico_latitude CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_historico_longitude CHECK (longitude BETWEEN -180 AND 180),
  INDEX idx_historico_conta_tempo (conta_id, registrado_em),
  INDEX idx_historico_expiracao (registrado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
