import TelegramBot from "node-telegram-bot-api";
import { env } from "../config/env.js";
import {
  buildOrderConfirmationTelegramMessage,
  buildPromoTelegramMessage,
  type OrderConfirmationSummaryInput,
  type PromoMessageInput
} from "../utils/orderMessages.js";
import { completeTelegramLink, isTelegramConfigured } from "./telegramLinkService.js";

let bot: TelegramBot | null = null;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const getTelegramBot = () => bot;

export const initTelegramBot = () => {
  if (!isTelegramConfigured() || bot) return bot;

  bot = new TelegramBot(env.telegram.botToken!, {
    polling: env.telegram.usePolling
  });

  bot.onText(/\/start(?: (.+))?/, async (msg, match) => {
    const chatId = msg.chat.id;
    const payload = match?.[1]?.trim();

    if (payload?.startsWith("link_")) {
      const userId = await completeTelegramLink(payload, chatId);
      if (userId) {
        await bot!.sendMessage(
          chatId,
          "✅ Telegram vinculado con tu cuenta Degustan.\n\nYa podés recibir confirmaciones de pedido desde el checkout.\n\nSi querés promos, activá la opción en Mi cuenta."
        );
        return;
      }
      await bot!.sendMessage(
        chatId,
        "⚠️ El enlace expiró o no es válido.\n\nVolvé a la web, entrá a Mi cuenta y generá un nuevo enlace de vinculación."
      );
      return;
    }

    await bot!.sendMessage(
      chatId,
      `Hola! Soy el bot de Degustan 🍷\n\nPara vincular tu cuenta, iniciá sesión en la web y usá el botón "Conectar Telegram" en Mi cuenta o en el checkout.`
    );
  });

  bot.on("polling_error", (error) => {
    console.error("[telegram:polling_error]", error.message);
  });

  console.info("[telegram] Bot iniciado en modo polling");
  return bot;
};

export const notificarConfirmacionPedido = async (chatId: string | number, order: OrderConfirmationSummaryInput) => {
  if (!bot) return false;
  const text = buildOrderConfirmationTelegramMessage(order);
  await bot.sendMessage(chatId, text, { disable_web_page_preview: false });
  return true;
};

export const difundirPromo = async (chatIds: Array<string | number>, promo: PromoMessageInput, imagenUrl?: string | null) => {
  if (!bot) throw new Error("Bot de Telegram no iniciado");
  const text = buildPromoTelegramMessage(promo);
  let sent = 0;

  for (const chatId of chatIds) {
    try {
      if (imagenUrl) {
        await bot.sendPhoto(chatId, imagenUrl, { caption: text });
      } else {
        await bot.sendMessage(chatId, text, { disable_web_page_preview: false });
      }
      sent += 1;
      await sleep(50);
    } catch (error) {
      console.error(`[telegram:dm] chat ${chatId}`, error instanceof Error ? error.message : error);
    }
  }

  return sent;
};

export const publicarEnCanal = async (promo: PromoMessageInput, imagenUrl?: string | null) => {
  if (!bot) throw new Error("Bot de Telegram no iniciado");
  if (!env.telegram.channelId) throw new Error("TELEGRAM_CHANNEL_ID no configurado");

  const text = buildPromoTelegramMessage(promo);
  if (imagenUrl) {
    await bot.sendPhoto(env.telegram.channelId, imagenUrl, { caption: text });
  } else {
    await bot.sendMessage(env.telegram.channelId, text, { disable_web_page_preview: false });
  }
  return true;
};
