import crypto from "node:crypto";
import { Op } from "sequelize";
import { env } from "../config/env.js";
import { TelegramLinkToken, User } from "../models/index.js";

export const isTelegramConfigured = () => Boolean(env.telegram.botToken && env.telegram.botUsername);

export const buildTelegramDeepLink = (token: string) =>
  `https://t.me/${env.telegram.botUsername}?start=link_${token}`;

export const createTelegramLinkToken = async (userId: number) => {
  if (!isTelegramConfigured()) {
    throw new Error("Telegram no esta configurado en el servidor");
  }

  const token = crypto.randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + env.telegram.linkTokenMinutes * 60 * 1000);

  await TelegramLinkToken.destroy({ where: { usuarioId: userId } });
  await TelegramLinkToken.create({ usuarioId: userId, token, expiresAt });

  return {
    token,
    linkUrl: buildTelegramDeepLink(token),
    expiresAt,
    botUsername: env.telegram.botUsername
  };
};

export const completeTelegramLink = async (rawToken: string, chatId: number) => {
  const token = rawToken.startsWith("link_") ? rawToken.slice(5) : rawToken;
  const row = await TelegramLinkToken.findOne({
    where: {
      token,
      expiresAt: { [Op.gt]: new Date() }
    }
  });

  if (!row) return null;

  await User.update(
    {
      telegramChatId: String(chatId),
      telegramLinkedAt: new Date()
    },
    { where: { id: row.usuarioId } }
  );
  await row.destroy();

  return row.usuarioId;
};

export const countTelegramAudience = async () => {
  const linkedUsers = await User.count({
    where: { telegramChatId: { [Op.not]: null }, activo: true }
  });
  const promoSubscribers = await User.count({
    where: { telegramChatId: { [Op.not]: null }, telegramPromoOptIn: true, activo: true }
  });
  return { linkedUsers, promoSubscribers };
};

export const listPromoSubscriberChatIds = async () => {
  const users = await User.findAll({
    where: { telegramChatId: { [Op.not]: null }, telegramPromoOptIn: true, activo: true },
    attributes: ["telegramChatId"]
  });
  return users.map((u) => String(u.telegramChatId)).filter(Boolean);
};
