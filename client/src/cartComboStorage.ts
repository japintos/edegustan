import type { Cart, CartLine } from "./types";

export interface LocalComboCartLine {
  comboId: number;
  cantidad: number;
  nombre: string;
  precioUnitario: number;
  imagenUrl: string | null;
}

const storageKey = (userId: number) => `degustan_combo_cart_${userId}`;

export const loadLocalComboLines = (userId: number): LocalComboCartLine[] => {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? (JSON.parse(raw) as LocalComboCartLine[]) : [];
  } catch {
    return [];
  }
};

export const saveLocalComboLines = (userId: number, lines: LocalComboCartLine[]) => {
  localStorage.setItem(storageKey(userId), JSON.stringify(lines));
};

export const clearLocalComboLines = (userId: number) => {
  localStorage.removeItem(storageKey(userId));
};

export const mergeCartView = (
  serverCart: { id?: number; items: CartLine[]; total: number },
  comboLines: LocalComboCartLine[]
): Cart => {
  const comboItems: CartLine[] = comboLines.map((line) => ({
    id: -line.comboId,
    tipo: "combo" as const,
    comboId: line.comboId,
    cantidad: line.cantidad,
    precioUnitario: line.precioUnitario,
    subtotal: line.precioUnitario * line.cantidad,
    combo: {
      id: line.comboId,
      nombre: line.nombre,
      imagenUrl: line.imagenUrl
    }
  }));

  const items = [...serverCart.items, ...comboItems];
  return {
    id: serverCart.id,
    items,
    total: items.reduce((sum, item) => sum + item.subtotal, 0)
  };
};
