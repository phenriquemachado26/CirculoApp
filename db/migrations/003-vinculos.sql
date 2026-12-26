-- Migração 003: Vínculos — convites, vínculos direcionais e bloqueios (Fase 4)
-- Ver docs/RegrasNegocio.md (RN-VINCULO-001 a 007) e docs/Arquitetura.md.

CREATE TABLE IF NOT EXISTS convites (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  solicitante_conta_id INT UNSIGNED NOT NULL COMMENT 'Quem quer ver a localização (observer)',
  destinatario_email VARCHAR(255) NOT NULL COMMENT 'Email de quem vai compartilhar (sharer); sempre preenchido, mesmo antes de a conta existir',
  destinatario_conta_id INT UNSIGNED NULL COMMENT 'Preenchido quando o email já corresponde a uma conta (no envio do convite ou no login seguinte)',
  tipo ENUM('convite', 'solicitacao_reciproca') DEFAULT 'convite' COMMENT 'convite = enviado manualmente por email; solicitacao_reciproca = gerada automaticamente ao aceitar um convite (RN-VINCULO-005)',
  status ENUM('pendente', 'aceito', 'recusado') DEFAULT 'pendente',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_solicitante_destinatario (solicitante_conta_id, destinatario_email),
  FOREIGN KEY (solicitante_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  FOREIGN KEY (destinatario_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  CONSTRAINT chk_convites_destinatario_diferente
    CHECK (destinatario_conta_id IS NULL OR destinatario_conta_id <> solicitante_conta_id),
  INDEX idx_destinatario_email (destinatario_email),
  INDEX idx_destinatario_conta_status (destinatario_conta_id, status),
  INDEX idx_solicitante_status (solicitante_conta_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vinculos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sharer_conta_id INT UNSIGNED NOT NULL COMMENT 'Quem compartilha a localização',
  observer_conta_id INT UNSIGNED NOT NULL COMMENT 'Quem vê a localização',
  ativo BOOLEAN DEFAULT true COMMENT 'false = compartilhamento revogado (RN-MAPA-001), mas histórico preservado',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sharer_observer (sharer_conta_id, observer_conta_id),
  FOREIGN KEY (sharer_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  FOREIGN KEY (observer_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  CONSTRAINT chk_vinculos_sharer_diferente CHECK (sharer_conta_id <> observer_conta_id),
  INDEX idx_sharer_ativo (sharer_conta_id, ativo),
  INDEX idx_observer_ativo (observer_conta_id, ativo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bloqueios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bloqueador_conta_id INT UNSIGNED NOT NULL,
  bloqueado_conta_id INT UNSIGNED NOT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_bloqueador_bloqueado (bloqueador_conta_id, bloqueado_conta_id),
  FOREIGN KEY (bloqueador_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  FOREIGN KEY (bloqueado_conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  CONSTRAINT chk_bloqueios_bloqueador_diferente CHECK (bloqueador_conta_id <> bloqueado_conta_id),
  INDEX idx_bloqueador (bloqueador_conta_id),
  INDEX idx_bloqueado (bloqueado_conta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
