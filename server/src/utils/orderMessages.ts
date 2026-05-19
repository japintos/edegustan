export interface OrderConfirmationSummaryInput {
  orderId: number;
  invoiceNumber?: string | null;
  total: string | number;
  subtotal: string | number;
  shippingCost: string | number;
  paymentMethod: "transferencia" | "mercadopago" | "efectivo";
  deliveryType: "delivery" | "retiro";
  deliveryFrom?: Date | null;
  deliveryTo?: Date | null;
  deliveryAddress?: string | null;
  deliveryBuyerPays: boolean;
  checkoutUrl?: string | null;
  bank?: {
    holder: string;
    bank: string;
    cbu: string;
    alias: string;
  } | null;
}

export interface PromoMessageInput {
  titulo: string;
  descripcion: string;
  precio: number;
  linkUrl: string;
}

const money = (value: string | number) =>
  Number(value).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatTime = (value?: Date | null) =>
  value ? value.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) : null;

export const buildOrderConfirmationTelegramMessage = (order: OrderConfirmationSummaryInput) => {
  const deliveryLabel = order.deliveryType === "retiro" ? "Retiro en local" : "Delivery";
  const deliveryWindow = `${formatTime(order.deliveryFrom) ?? "18:30"} a ${formatTime(order.deliveryTo) ?? "23:00"}`;
  const paymentLabel =
    order.paymentMethod === "mercadopago"
      ? "Mercado Pago"
      : order.paymentMethod === "efectivo"
        ? "Pago al retirar / efectivo en local"
        : "Transferencia bancaria";

  const lines = [
    "✅ Pedido confirmado!",
    "",
    `Número: #${order.orderId}`,
    order.invoiceNumber ? `Referencia: ${order.invoiceNumber}` : null,
    `Total: $${money(order.total)}`,
    "",
    `Entrega: ${deliveryLabel}`,
    `Horario: ${deliveryWindow}`,
    `Dirección: ${order.deliveryAddress ?? "Retiro en local"}`,
    order.deliveryType === "delivery" && order.deliveryBuyerPays ? "El delivery corre por cuenta del comprador." : null,
    "",
    `Pago: ${paymentLabel}`,
    `Subtotal: $${money(order.subtotal)}`,
    Number(order.shippingCost) > 0 ? `Envío registrado: $${money(order.shippingCost)}` : null,
    order.paymentMethod === "transferencia" && order.bank
      ? `\nTransferencia:\nTitular: ${order.bank.holder}\nBanco: ${order.bank.bank}\nCBU: ${order.bank.cbu}\nAlias: ${order.bank.alias}`
      : null,
    order.checkoutUrl ? `\n👉 Pagar con Mercado Pago:\n${order.checkoutUrl}` : null,
    order.deliveryType === "retiro"
      ? "\nImportante: pedidos no retirados en 72 hs se consideran desistidos."
      : null,
    "",
    "Gracias por elegir Degustan 🍷"
  ];

  return lines.filter(Boolean).join("\n");
};

export const buildPromoTelegramMessage = (promo: PromoMessageInput) =>
  [
    "🎉 Nueva promoción Degustan 🎉",
    "",
    promo.titulo,
    promo.descripcion,
    "",
    `Precio: $${money(promo.precio)}`,
    "",
    `👉 ${promo.linkUrl}`
  ].join("\n");
