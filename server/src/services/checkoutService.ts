import { Preference, MercadoPagoConfig } from "mercadopago";
import type { Transaction } from "sequelize";
import { env } from "../config/env.js";
import { sequelize } from "../config/database.js";
import {
  Cart,
  CartItem,
  Combo,
  Customer,
  PaymentTransaction,
  Product,
  Sale,
  SaleItem,
  StockMovement,
  User
} from "../models/index.js";
import { sendOrderConfirmationEmail } from "../utils/mailer.js";
import { comboWebWhere, hydrateComboIncludes, stockDisponibleWeb } from "./comboWebService.js";
import { notificarConfirmacionPedido } from "./telegramService.js";

const mpClient = env.mercadoPago.accessToken ? new MercadoPagoConfig({ accessToken: env.mercadoPago.accessToken }) : null;

export type CheckoutComboLine = { comboId: number; cantidad: number };
export type CheckoutOptions = { notifyTelegram?: boolean };

const todayDeliveryWindow = () => {
  const from = new Date();
  from.setHours(18, 30, 0, 0);
  const to = new Date();
  to.setHours(23, 0, 0, 0);
  return { from, to };
};

const getOrCreateCustomer = async (user: User, transaction: Transaction) => {
  const [customer] = await Customer.findOrCreate({
    where: { usuarioId: user.id },
    defaults: {
      usuarioId: user.id,
      nombre: `${user.nombre} ${user.apellido}`,
      email: user.email,
      telefono: user.telefono,
      direccion: user.direccion,
      activo: true
    },
    transaction
  });

  await customer.update(
    {
      nombre: `${user.nombre} ${user.apellido}`,
      email: user.email,
      telefono: user.telefono,
      direccion: user.direccion
    },
    { transaction }
  );

  return customer;
};

const mergeComboLines = (lines: CheckoutComboLine[]) => {
  const map = new Map<number, number>();
  for (const line of lines) {
    map.set(line.comboId, (map.get(line.comboId) ?? 0) + line.cantidad);
  }
  return [...map.entries()].map(([comboId, cantidad]) => ({ comboId, cantidad }));
};

export const createOrderFromCart = async (
  userId: number,
  paymentMethod: "transferencia" | "mercadopago" | "efectivo",
  shipping: {
    direccion?: string;
    telefono?: string;
    email?: string;
    tipoEntrega: "delivery" | "retiro";
  },
  comboLines: CheckoutComboLine[] = [],
  options: CheckoutOptions = {}
) =>
  sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(userId, { transaction });
    if (!user) throw new Error("Usuario no encontrado");
    if (paymentMethod === "efectivo" && shipping.tipoEntrega !== "retiro") {
      throw new Error("El pago en efectivo solo esta disponible para retiro en local");
    }

    const cart = await Cart.findOne({
      where: { usuarioId: userId, estado: "activo" },
      include: [
        {
          model: CartItem,
          as: "items",
          include: [{ model: Product, as: "product" }]
        }
      ],
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    const productLines = cart?.items ?? [];
    const combos = mergeComboLines(comboLines);

    if (!productLines.length && !combos.length) throw new Error("El carrito esta vacio");

    for (const line of productLines) {
      if (!line.product || !line.product.activo || line.product.stockActual < line.cantidad) {
        throw new Error(`Stock insuficiente para ${line.product?.nombre ?? "producto"}`);
      }
    }

    for (const line of combos) {
      const hydrated = await Combo.findOne({
        where: { ...(comboWebWhere() as Record<string, unknown>), id: line.comboId },
        include: hydrateComboIncludes as any,
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!hydrated?.activo) throw new Error("Combo no disponible");
      const cap = stockDisponibleWeb(hydrated as any);
      if (cap < line.cantidad) throw new Error(`Stock insuficiente para el combo "${hydrated.nombre}"`);
    }

    const productSubtotal = productLines.reduce((sum, item) => sum + Number(item.precioUnitario) * item.cantidad, 0);
    let comboSubtotal = 0;
    for (const line of combos) {
      const combo = await Combo.findByPk(line.comboId, { transaction });
      if (!combo) throw new Error("Combo no disponible");
      comboSubtotal += Number(combo.precioVenta) * line.cantidad;
    }
    const subtotal = productSubtotal + comboSubtotal;

    const customer = await getOrCreateCustomer(user, transaction);
    const deliveryWindow = todayDeliveryWindow();
    const deliveryNote =
      shipping.tipoEntrega === "delivery"
        ? "Delivery a cargo del comprador. Franja estimada: 18:30 a 23:00."
        : "Retiro en local disponible desde las 18:30 hasta las 23:00.";
    const paymentNote =
      paymentMethod === "transferencia"
        ? "Pendiente de acreditacion por transferencia. "
        : paymentMethod === "efectivo"
          ? "Pago al retirar en el local. "
          : "";
    const cancellationPolicy =
      " Los pedidos no retirados dentro de las 72 hs se consideran desistidos. En pedidos pagados por Mercado Pago o transferencia no hay devolucion del dinero.";
    const sale = await Sale.create(
      {
        numeroFactura: `WEB-${Date.now()}`,
        origen: "web",
        clienteId: customer.id,
        usuarioId: user.id,
        cajaId: null,
        subtotal,
        descuento: 0,
        costoEnvio: 0,
        total: subtotal,
        metodoPago: paymentMethod,
        estado: "pendiente",
        direccionEnvio: shipping.tipoEntrega === "delivery" ? shipping.direccion : "Retiro en local",
        emailContacto: shipping.email ?? user.email,
        telefonoContacto: shipping.telefono ?? user.telefono,
        tipoEntrega: shipping.tipoEntrega,
        entregaDesde: deliveryWindow.from,
        entregaHasta: deliveryWindow.to,
        deliveryACargoComprador: shipping.tipoEntrega === "delivery",
        observaciones: `${paymentNote}${deliveryNote}${shipping.tipoEntrega === "retiro" ? cancellationPolicy : ""}`
      } as any,
      { transaction }
    );

    const mpPreferenceItems: Array<{ id: string; title: string; quantity: number; unit_price: number; currency_id: string }> =
      [];

    for (const line of productLines) {
      await SaleItem.create(
        {
          tipo: "producto",
          ventaId: sale.id,
          productoId: line.productoId,
          comboId: null,
          cantidad: line.cantidad,
          precioUnitario: line.precioUnitario,
          subtotal: Number(line.precioUnitario) * line.cantidad
        } as any,
        { transaction }
      );

      const product = await Product.findByPk(line.productoId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!product) throw new Error("Producto no encontrado en checkout");
      const previousStock = product.stockActual;
      const nextStock = previousStock - line.cantidad;
      await product.update({ stockActual: nextStock }, { transaction });
      await StockMovement.create(
        {
          productoId: product.id,
          tipo: "salida",
          cantidad: line.cantidad,
          cantidadAnterior: previousStock,
          cantidadNueva: nextStock,
          motivo: "Venta ecommerce",
          usuarioId: user.id,
          referencia: sale.numeroFactura ?? String(sale.id)
        },
        { transaction }
      );

      mpPreferenceItems.push({
        id: String(product.id),
        title: product.nombre,
        quantity: line.cantidad,
        unit_price: Number(line.precioUnitario),
        currency_id: "ARS"
      });
    }

    for (const line of combos) {
      const combo = await Combo.findByPk(line.comboId, {
        include: hydrateComboIncludes as any,
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!combo?.activo) throw new Error("Combo no disponible");
      if (!combo.comboProducts?.length) throw new Error("Combo sin componentes");

      await SaleItem.create(
        {
          tipo: "combo",
          ventaId: sale.id,
          productoId: null,
          comboId: line.comboId,
          cantidad: line.cantidad,
          precioUnitario: combo.precioVenta,
          subtotal: Number(combo.precioVenta) * line.cantidad
        } as any,
        { transaction }
      );

      for (const cp of combo.comboProducts) {
        const product = await Product.findByPk(cp.productoId, { transaction, lock: transaction.LOCK.UPDATE });
        if (!product) throw new Error("Producto componente no encontrado");
        const qtyOut = cp.cantidad * line.cantidad;
        const prev = product.stockActual;
        const next = prev - qtyOut;
        if (next < 0) throw new Error(`Stock insuficiente al armar combo: ${product.nombre}`);
        await product.update({ stockActual: next }, { transaction });
        await StockMovement.create(
          {
            productoId: product.id,
            tipo: "salida",
            cantidad: qtyOut,
            cantidadAnterior: prev,
            cantidadNueva: next,
            motivo: `Venta ecommerce combo (${line.cantidad} x ${combo.nombre})`,
            usuarioId: user.id,
            referencia: sale.numeroFactura ?? String(sale.id)
          },
          { transaction }
        );
      }

      if (combo.tipoStock === "armado") {
        const nc = combo.stockActual - line.cantidad;
        await combo.update({ stockActual: Math.max(nc, 0) }, { transaction });
      }

      mpPreferenceItems.push({
        id: `combo-${combo.id}`,
        title: combo.nombre,
        quantity: line.cantidad,
        unit_price: Number(combo.precioVenta),
        currency_id: "ARS"
      });
    }

    let checkoutUrl: string | null = null;
    let reference: string | null = null;

    if (paymentMethod === "mercadopago" && mpClient) {
      const preference = new Preference(mpClient);
      const response = await preference.create({
        body: {
          external_reference: String(sale.id),
          items: mpPreferenceItems,
          back_urls: {
            success: `${env.clientUrl}/mi-cuenta`,
            failure: `${env.clientUrl}/checkout`,
            pending: `${env.clientUrl}/mi-cuenta`
          },
          notification_url: undefined
        }
      });
      checkoutUrl = response.init_point ?? null;
      reference = response.id ?? null;
    }

    await PaymentTransaction.create(
      {
        ventaId: sale.id,
        proveedor: paymentMethod,
        estado: "pendiente",
        monto: subtotal,
        referenciaExterna: reference,
        checkoutUrl,
        payload: null
      },
      { transaction }
    );

    if (cart) {
      await cart.update({ estado: "convertido" }, { transaction });
      await CartItem.destroy({ where: { carritoId: cart.id }, transaction });
    }

    if (user.email) {
      await sendOrderConfirmationEmail(user.email, {
        orderId: sale.id,
        invoiceNumber: sale.numeroFactura,
        total: sale.total,
        subtotal: sale.subtotal,
        shippingCost: sale.costoEnvio,
        paymentMethod,
        deliveryType: shipping.tipoEntrega,
        deliveryFrom: deliveryWindow.from,
        deliveryTo: deliveryWindow.to,
        deliveryAddress: sale.direccionEnvio,
        phone: sale.telefonoContacto,
        deliveryBuyerPays: sale.deliveryACargoComprador,
        checkoutUrl,
        bank: paymentMethod === "transferencia" ? env.bank : null
      });
    }

    let telegramSent = false;
    if (options.notifyTelegram && user.telegramChatId) {
      try {
        telegramSent = await notificarConfirmacionPedido(user.telegramChatId, {
          orderId: sale.id,
          invoiceNumber: sale.numeroFactura,
          total: sale.total,
          subtotal: sale.subtotal,
          shippingCost: sale.costoEnvio,
          paymentMethod,
          deliveryType: shipping.tipoEntrega,
          deliveryFrom: deliveryWindow.from,
          deliveryTo: deliveryWindow.to,
          deliveryAddress: sale.direccionEnvio,
          deliveryBuyerPays: sale.deliveryACargoComprador,
          checkoutUrl,
          bank: paymentMethod === "transferencia" ? env.bank : null
        });
      } catch (error) {
        console.error("[telegram:checkout]", error instanceof Error ? error.message : error);
      }
    }

    return { sale, checkoutUrl, telegramSent, telegramLinked: Boolean(user.telegramChatId) };
  });
