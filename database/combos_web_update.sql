-- Columnas de combos que el POS nuevo usa y la web espera.
-- Ejecutar en HeidiSQL si la tabla combos es del esquema viejo (sin canal / tipo_stock / vigencia).
-- Compatible MySQL/MariaDB. Se puede correr mas de una vez.

USE `degustan_db`;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'tipo_stock'
    ),
    'SELECT ''Columna tipo_stock ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `tipo_stock` enum(''dinamico'',''armado'') NOT NULL DEFAULT ''dinamico'' AFTER `precio_venta`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'margen_objetivo'
    ),
    'SELECT ''Columna margen_objetivo ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `margen_objetivo` decimal(5,2) NOT NULL DEFAULT 25.00 AFTER `stock_minimo`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'descuento_porcentaje'
    ),
    'SELECT ''Columna descuento_porcentaje ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `descuento_porcentaje` decimal(5,2) NOT NULL DEFAULT 0.00 AFTER `margen_objetivo`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'fecha_inicio'
    ),
    'SELECT ''Columna fecha_inicio ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `fecha_inicio` date DEFAULT NULL AFTER `descuento_porcentaje`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'fecha_fin'
    ),
    'SELECT ''Columna fecha_fin ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `fecha_fin` date DEFAULT NULL AFTER `fecha_inicio`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(
    EXISTS(
      SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos' AND COLUMN_NAME = 'canal'
    ),
    'SELECT ''Columna canal ya existe'' AS info',
    'ALTER TABLE `combos` ADD COLUMN `canal` enum(''todos'',''local'',''web'') NOT NULL DEFAULT ''todos'' AFTER `fecha_fin`'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE `combos` SET `canal` = 'todos' WHERE `canal` IS NULL OR `canal` = '';
