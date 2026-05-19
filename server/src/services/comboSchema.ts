import { QueryTypes } from "sequelize";
import { Combo } from "../models/index.js";
import { sequelize } from "../config/database.js";

export type CombosSchemaInfo = {
  databaseName: string;
  tablesQueried: string[];
  combosColumns: string[];
  hasCanal: boolean;
  hasTipoStock: boolean;
  hasVigencia: boolean;
};

let cachedSchema: CombosSchemaInfo | null = null;

export const getCombosSchemaInfo = async (): Promise<CombosSchemaInfo> => {
  if (cachedSchema) return cachedSchema;

  const dbRows = await sequelize.query<{ db: string }>("SELECT DATABASE() AS db", {
    type: QueryTypes.SELECT
  });
  const databaseName = dbRows[0]?.db ?? "unknown";

  const columnRows = await sequelize.query<{ COLUMN_NAME: string }>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'combos'
     ORDER BY ORDINAL_POSITION`,
    { type: QueryTypes.SELECT }
  );

  const combosColumns = columnRows.map((row) => row.COLUMN_NAME);

  cachedSchema = {
    databaseName,
    tablesQueried: ["combos", "combo_productos", "productos"],
    combosColumns,
    hasCanal: combosColumns.includes("canal"),
    hasTipoStock: combosColumns.includes("tipo_stock"),
    hasVigencia: combosColumns.includes("fecha_inicio") && combosColumns.includes("fecha_fin")
  };

  return cachedSchema;
};

/** Atributos del modelo Combo que existen como columnas en la BD remota. */
export const comboModelAttributes = (columns: Set<string>) =>
  Object.entries(Combo.rawAttributes)
    .filter(([, def]) => {
      const col = def.field ?? "";
      return columns.has(col);
    })
    .map(([attr]) => attr);

export const resetCombosSchemaCache = () => {
  cachedSchema = null;
};
