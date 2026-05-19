import { Router } from "express";
import { param } from "express-validator";
import { validate } from "../middleware/validate.js";
import { Combo } from "../models/index.js";
import { hydrateComboIncludes, comboWebWhere, toPublicComboPayload } from "../services/comboWebService.js";

/** Lectura publica para la tienda (sin JWT). Rate limit aplicado desde app.ts global. */
export const storeRouter = Router();

storeRouter.get("/combos", async (_req, res) => {
  const combos = await Combo.findAll({
    where: comboWebWhere() as Record<string, unknown>,
    include: hydrateComboIncludes,
    order: [["nombre", "ASC"]]
  });

  return res.json({
    combos: combos.map((c) => toPublicComboPayload(c))
  });
});

storeRouter.get("/combos/:id", param("id").isInt(), validate, async (req, res) => {
  const combo = await Combo.findOne({
    where: {
      ...(comboWebWhere() as Record<string, unknown>),
      id: Number(req.params.id)
    },
    include: hydrateComboIncludes
  });

  if (!combo) {
    return res.status(404).json({ message: "Combo no encontrado o no disponible en la web" });
  }

  return res.json({ combo: toPublicComboPayload(combo) });
});
