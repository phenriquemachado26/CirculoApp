-- Migração 004: Localização (Fase 5) — última posição conhecida por conta
-- Ver docs/RegrasNegocio.md (RN-MAPA-001 a 005) e docs/Arquitetura.md (ADR-016).

CREATE TABLE IF NOT EXISTS localizacoes (
  conta_id INT UNSIGNED PRIMARY KEY COMMENT 'Uma linha por conta compartilhando agora; ausência de linha = não está compartilhando (RN-MAPA-001)',
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  precisao FLOAT NULL COMMENT 'Precisão em metros, reportada pelo navegador (GeolocationCoordinates.accuracy); opcional',
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (conta_id) REFERENCES contas(id) ON DELETE CASCADE,
  CONSTRAINT chk_localizacoes_latitude CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_localizacoes_longitude CHECK (longitude BETWEEN -180 AND 180)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
