-- Migração 001: Tabelas de contas, permissões e auditoria (Fase 2)
-- MySQL 8.0+ com charset utf8mb4

CREATE TABLE IF NOT EXISTS contas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  google_sub VARCHAR(255) UNIQUE NOT NULL COMMENT 'Google OpenID Connect subject (stable identifier)',
  email VARCHAR(255) NOT NULL COMMENT 'Email verificado pelo Google',
  email_verificado BOOLEAN DEFAULT true COMMENT 'Sempre true (verificação Google é pré-requisito)',
  papel ENUM('usuario', 'admin') DEFAULT 'usuario' COMMENT 'Papel na aplicação',
  estado VARCHAR(50) DEFAULT 'ativo' COMMENT 'Estado da conta (ativo, suspenso, etc.)',
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_criado_em (criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissoes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conta_id INT UNSIGNED NOT NULL COMMENT 'Referência à conta',
  funcionalidade ENUM('perfil', 'vinculos', 'mapa') NOT NULL COMMENT 'Qual funcionalidade é controlada',
  habilitada BOOLEAN DEFAULT false COMMENT 'Se a permissão está ligada',
  responsavel_id INT UNSIGNED COMMENT 'Quem habilitou/desabilitou (admin)',
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_conta_funcionalidade (conta_id, funcionalidade),
  FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES contas(id) ON DELETE SET NULL,
  INDEX idx_conta_id (conta_id),
  INDEX idx_habilitada (habilitada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auditoria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ator_id INT UNSIGNED COMMENT 'ID da conta que realizou a ação (NULL para sistema)',
  ator_tipo VARCHAR(50) DEFAULT 'usuario' COMMENT 'Tipo de ator: usuario, sistema/script',
  acao VARCHAR(100) NOT NULL COMMENT 'Ação realizada (provisionar_admin, atualizar_permissao, etc.)',
  alvo_id INT UNSIGNED COMMENT 'ID da conta-alvo afetada',
  resultado VARCHAR(50) DEFAULT 'sucesso' COMMENT 'Resultado: sucesso, erro',
  mensagem TEXT COMMENT 'Detalhe da ação ou erro',
  data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ator_id) REFERENCES contas(id) ON DELETE SET NULL,
  FOREIGN KEY (alvo_id) REFERENCES contas(id) ON DELETE SET NULL,
  INDEX idx_data (data),
  INDEX idx_ator_id (ator_id),
  INDEX idx_alvo_id (alvo_id),
  INDEX idx_acao (acao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
