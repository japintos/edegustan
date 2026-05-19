import { Op } from "sequelize";
import { Combo, ComboProduct, Product } from "../models/index.js";
import { comboDisplayImageUrl, resolveAssetUrl } from "../utils/media.js";

const todayISO = () => new Date().toISOString().slice(0, 10);

/** Combos activos dentro de fecha inicio/fin (si están definidas). */
export const comboVigenciaWhere = () =>
  ({
    activo: true,
    [Op.and]: [
      {
        [Op.or]: [{ fechaInicio: { [Op.is]: null } }, { fechaInicio: { [Op.lte]: todayISO() } }]
      },
      {
        [Op.or]: [{ fechaFin: { [Op.is]: null } }, { fechaFin: { [Op.gte]: todayISO() } }]
      }
    ]
  }) as Record<string, unknown>;

/** Canal habilitado explícitamente para la web. */
export const comboWebWhere = () =>
  ({
    ...comboVigenciaWhere(),
    canal: { [Op.in]: ["web", "todos"] }
  }) as Record<string, unknown>;

export type ComboWebStoreMeta = {
  totalActivos: number;
  publicadosWeb: number;
  soloCanalLocal: number;
  incluyoCanalLocal: boolean;
};

/** Lista combos para la tienda web, con fallback si solo existen combos canal=local (POS). */
export async function findCombosForWebStore(): Promise<{ combos: Combo[]; meta: ComboWebStoreMeta }> {
  const base = comboVigenciaWhere();
  const order: [string, string][] = [["nombre", "ASC"]];

  let combos = await Combo.findAll({
    where: comboWebWhere() as Record<string, unknown>,
    include: hydrateComboIncludes,
    order
  });

  const [totalActivos, soloCanalLocal] = await Promise.all([
    Combo.count({ where: base as Record<string, unknown> }),
    Combo.count({ where: { ...base, canal: "local" } as Record<string, unknown> })
  ]);

  let incluyoCanalLocal = false;
  if (combos.length === 0 && soloCanalLocal > 0) {
    combos = await Combo.findAll({
      where: { ...base, canal: "local" } as Record<string, unknown>,
      include: hydrateComboIncludes,
      order
    });
    incluyoCanalLocal = combos.length > 0;
  }

  return {
    combos,
    meta: {
      totalActivos,
      publicadosWeb: combos.length,
      soloCanalLocal,
      incluyoCanalLocal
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
  if (combo.tipoStock === "armado") {
    const byComponents = stockDisponibleDinamico(combo);
    return Math.min(combo.stockActual, byComponents);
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
    tipoStock: combo.tipoStock,
    imagenUrl: comboDisplayImageUrl(combo),
    vigente: true,
    canal: combo.canal,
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
