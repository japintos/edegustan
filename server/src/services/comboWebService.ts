import { Op } from "sequelize";
import { Combo, ComboProduct, Product } from "../models/index.js";
import { comboDisplayImageUrl, resolveAssetUrl } from "../utils/media.js";
import { comboModelAttributes, getCombosSchemaInfo, type CombosSchemaInfo } from "./comboSchema.js";

const todayISO = () => new Date().toISOString().slice(0, 10);

/** Filtro mínimo: combos activos (solo columnas que existan en la BD). */
export const buildComboActiveWhere = (schema: CombosSchemaInfo): Record<string, unknown> => {
  const where: Record<string, unknown> = {};

  if (schema.combosColumns.includes("activo")) {
    where.activo = true;
  }

  if (schema.hasVigencia) {
    return {
      ...where,
      [Op.and]: [
        {
          [Op.or]: [{ fechaInicio: { [Op.is]: null } }, { fechaInicio: { [Op.lte]: todayISO() } }]
        },
        {
          [Op.or]: [{ fechaFin: { [Op.is]: null } }, { fechaFin: { [Op.gte]: todayISO() } }]
        }
      ]
    };
  }

  return where;
};

/** Filtro web cuando existe columna canal. */
export const buildComboWebWhere = (schema: CombosSchemaInfo) => {
  const where = buildComboActiveWhere(schema);
  if (schema.hasCanal) {
    where.canal = { [Op.in]: ["web", "todos"] };
  }
  return where;
};

/** @deprecated usar buildComboWebWhere(schema) */
export const comboVigenciaWhere = () => buildComboActiveWhere({
  databaseName: "",
  tablesQueried: ["combos"],
  combosColumns: ["activo", "fecha_inicio", "fecha_fin"],
  hasCanal: false,
  hasTipoStock: true,
  hasVigencia: true
});

/** @deprecated usar buildComboWebWhere(schema) */
export const comboWebWhere = () => buildComboWebWhere({
  databaseName: "",
  tablesQueried: ["combos"],
  combosColumns: ["activo", "fecha_inicio", "fecha_fin", "canal"],
  hasCanal: true,
  hasTipoStock: true,
  hasVigencia: true
});

export type ComboWebStoreMeta = CombosSchemaInfo & {
  rawTotalInTable: number;
  totalActivos: number;
  publicadosWeb: number;
  soloCanalLocal: number;
  incluyoCanalLocal: boolean;
  usedLegacySchema: boolean;
};

const listCombos = async (schema: CombosSchemaInfo, where: Record<string, unknown>) => {
  const columnSet = new Set(schema.combosColumns);
  const attributes = comboModelAttributes(columnSet);
  const order: [string, string][] = schema.combosColumns.includes("nombre") ? [["nombre", "ASC"]] : [["id", "ASC"]];

  return Combo.findAll({
    attributes: attributes.length > 0 ? attributes : undefined,
    where,
    include: hydrateComboIncludes,
    order
  });
};

/** Lista combos para la tienda web adaptándose al esquema real de `combos`. */
export async function findCombosForWebStore(): Promise<{ combos: Combo[]; meta: ComboWebStoreMeta }> {
  const schema = await getCombosSchemaInfo();
  const activeWhere = buildComboActiveWhere(schema);
  const webWhere = buildComboWebWhere(schema);
  const order: [string, string][] = schema.combosColumns.includes("nombre") ? [["nombre", "ASC"]] : [["id", "ASC"]];

  let combos = await listCombos(schema, webWhere);

  const countOpts = (where: Record<string, unknown>) => ({
    where,
    ...(schema.combosColumns.length > 0
      ? { attributes: comboModelAttributes(new Set(schema.combosColumns)) }
      : {})
  });

  const [rawTotalInTable, totalActivos, soloCanalLocal] = await Promise.all([
    Combo.count(),
    Object.keys(activeWhere).length > 0 ? Combo.count(countOpts(activeWhere)) : Combo.count(),
    schema.hasCanal && Object.keys(activeWhere).length > 0
      ? Combo.count(countOpts({ ...activeWhere, canal: "local" }))
      : Promise.resolve(0)
  ]);

  let incluyoCanalLocal = false;
  if (combos.length === 0 && soloCanalLocal > 0 && schema.hasCanal) {
    combos = await Combo.findAll({
      attributes: comboModelAttributes(new Set(schema.combosColumns)),
      where: { ...activeWhere, canal: "local" },
      include: hydrateComboIncludes,
      order
    });
    incluyoCanalLocal = combos.length > 0;
  }

  // Esquema POS viejo: sin canal ni vigencia → publicar todos los activos.
  if (combos.length === 0 && totalActivos > 0 && !schema.hasCanal) {
    combos = await listCombos(schema, activeWhere);
  }

  const usedLegacySchema = !schema.hasCanal || !schema.hasTipoStock;

  return {
    combos,
    meta: {
      ...schema,
      rawTotalInTable,
      totalActivos,
      publicadosWeb: combos.length,
      soloCanalLocal,
      incluyoCanalLocal,
      usedLegacySchema
    }
  };
}

export const hydrateComboIncludes = [
  {
    model: ComboProduct,
    as: "comboProducts",
    include: [{ model: Product, as: "product" }]
  }
];

type ComboHydrated = Combo & {
  comboProducts?: Array<{ cantidad: number; productoId: number; product?: Product | null }>;
  tipoStock?: "dinamico" | "armado";
  canal?: "todos" | "local" | "web";
};

/** Bundled price sum (componentes × cantidad por combo × 1 combo). */
export const sumPrecioIndividualCombo = (combo: ComboHydrated): number =>
  combo.comboProducts?.reduce((acc, cp) => {
    const p = cp.product;
    if (!p) return acc;
    return acc + Number(p.precioVenta) * cp.cantidad;
  }, 0) ?? 0;

/** Unidades máximas de combo vendibles por stock de componentes. */
export const stockDisponibleDinamico = (combo: ComboHydrated): number => {
  const rows = combo.comboProducts ?? [];
  if (rows.length === 0) return 0;

  let minSets = Infinity;
  for (const cp of rows) {
    const p = cp.product;
    if (!p || !p.activo) return 0;
    const qty = Math.floor(p.stockActual / cp.cantidad);
    minSets = Math.min(minSets, qty);
  }
  return Number.isFinite(minSets) ? minSets : 0;
};

export function stockDisponibleWeb(combo: ComboHydrated): number {
  const tipoStock = combo.tipoStock ?? "dinamico";
  if (tipoStock === "armado") {
    const byComponents = stockDisponibleDinamico(combo);
    return Math.min(combo.stockActual ?? 0, byComponents);
  }
  return stockDisponibleDinamico(combo);
}

export function toPublicComboPayload(combo: ComboHydrated) {
  const precioIndividual = sumPrecioIndividualCombo(combo);
  const precioVentaNum = Number(combo.precioVenta);
  const ahorroVsSeparado =
    precioIndividual > precioVentaNum ? +(precioIndividual - precioVentaNum).toFixed(2) : 0;
  const pct =
    precioIndividual > 0 && ahorroVsSeparado > 0
      ? Math.round(((precioIndividual - precioVentaNum) / precioIndividual) * 100)
      : 0;
  const stockDisponible = stockDisponibleWeb(combo);

  return {
    id: combo.id,
    codigo: combo.codigo,
    nombre: combo.nombre,
    descripcion: combo.descripcion,
    precioVenta: precioVentaNum,
    tipoStock: combo.tipoStock ?? "dinamico",
    imagenUrl: comboDisplayImageUrl(combo),
    vigente: true,
    canal: combo.canal ?? "todos",
    stockDisponible,
    precioIndividual,
    ahorroVsSeparado,
    porcentajeAhorro: pct,
    productos:
      combo.comboProducts?.map((cp) => ({
        productoId: cp.productoId,
        nombre: cp.product?.nombre ?? "Producto",
        cantidad: cp.cantidad,
        precioUnitario: cp.product ? Number(cp.product.precioVenta) : 0,
        imagenUrl: resolveAssetUrl(cp.product?.imagenUrl)
      })) ?? []
  };
}
