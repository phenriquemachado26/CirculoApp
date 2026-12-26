-- Migração 002: Perfil e personalização (Fase 3)
-- Campos opcionais: nome de exibição, apelido, avatar (AV01-AV10).
-- E-PERFIL — ver docs/RegrasNegocio.md.

CREATE TABLE IF NOT EXISTS perfis (
  conta_id INT UNSIGNED PRIMARY KEY COMMENT 'Uma linha por conta',
  nome_exibicao VARCHAR(100) NULL COMMENT 'Opcional — nunca o email Google',
  apelido VARCHAR(50) NULL COMMENT 'Opcional',
  avatar_slug VARCHAR(10) NULL COMMENT 'AV01-AV10, ver lib/perfil/avatares.ts',
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
