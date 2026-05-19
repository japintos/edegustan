import type { Includeable, Transaction } from "sequelize";
import { Cart, CartItem, Product } from "../models/index.js";
import { resolveAssetUrl } from "../utils/media.js";

const cartIncludes: Includeable[] = [
  {
    model: CartItem,
    as: "items",
    include: [{ model: Product, as: "product" }]
  }
];

export const getActiveCart = async (userId: number, opts?: { transaction?: Transaction }) => {
  const [cart] = await Cart.findOrCreate({
    where: { usuarioId: userId, estado: "activo" },
    defaults: { usuarioId: userId, estado: "activo" },
    transaction: opts?.transaction
  });

  return Cart.findByPk(cart!.id, {
    include: cartIncludes,
    transaction: opts?.transaction
  });
};

export const cartSummary = (cart: Cart | null) => {
  const items = cart?.items ?? [];
  const mapped = items.map((item) => {
    const unit = Number(item.precioUnitario);
    const subtotal = unit * item.cantidad;
    const product = item.product
      ? {
          ...item.product.toJSON(),
          imagenUrl: resolveAssetUrl(item.product.imagenUrl)
        }
      : undefined;

    return {
      id: item.id,
      tipo: "producto" as const,
      productoId: item.productoId,
      cantidad: item.cantidad,
      precioUnitario: unit,
      subtotal,
      product
    };
  });

  return {
    id: cart?.id,
    items: mapped,
    total: mapped.reduce((sum, item) => sum + item.subtotal, 0)
  };
};
