-- Telegram: vinculacion de bot, opt-in promos y tokens de deep link.
-- Compatible con MySQL y MariaDB (HeidiSQL).
-- Ejecutar sobre degustan_db. Se puede correr mas de una vez sin error.

USE `degustan_db`;

-- Columna telegram_chat_id
SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND COLUMN_NAME = 'telegram_chat_id'
    ),
    'SELECT ''Columna telegram_chat_id ya existe'' AS info',
    'ALTER TABLE `usuarios` ADD COLUMN `telegram_chat_id` BIGINT NULL AFTER `perfil_imagen_url`'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Columna telegram_promo_opt_in
SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND COLUMN_NAME = 'telegram_promo_opt_in'
    ),
    'SELECT ''Columna telegram_promo_opt_in ya existe'' AS info',
    'ALTER TABLE `usuarios` ADD COLUMN `telegram_promo_opt_in` TINYINT(1) NOT NULL DEFAULT 0 AFTER `telegram_chat_id`'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Columna telegram_linked_at
SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND COLUMN_NAME = 'telegram_linked_at'
    ),
    'SELECT ''Columna telegram_linked_at ya existe'' AS info',
    'ALTER TABLE `usuarios` ADD COLUMN `telegram_linked_at` TIMESTAMP NULL DEFAULT NULL AFTER `telegram_promo_opt_in`'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Indice en telegram_chat_id
SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'usuarios'
        AND INDEX_NAME = 'idx_usuarios_telegram_chat_id'
    ),
    'SELECT ''Indice idx_usuarios_telegram_chat_id ya existe'' AS info',
    'CREATE INDEX `idx_usuarios_telegram_chat_id` ON `usuarios` (`telegram_chat_id`)'
  )
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS `telegram_link_tokens` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) NOT NULL,
  `token` varchar(64) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_telegram_link_token` (`token`),
  KEY `idx_telegram_link_usuario` (`usuario_id`),
  CONSTRAINT `telegram_link_usuario_fk` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
