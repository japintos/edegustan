import { Router } from "express";
import { param } from "express-validator";
import { validate } from "../middleware/validate.js";
import { Combo } from "../models/index.js";
import {
  comboVigenciaWhere,
  findCombosForWebStore,
  hydrateComboIncludes,
  toPublicComboPayload
} from "../services/comboWebService.js";

/** Lectura publica para la tienda (sin JWT). Rate limit aplicado desde app.ts global. */
export const storeRouter = Router();

storeRouter.get("/combos", async (_req, res) => {
  try {
    const { combos, meta } = await findCombosForWebStore();

    return res.json({
      combos: combos.map((c) => toPublicComboPayload(c)),
      meta
    });
  } catch (error) {
    console.error("[store:combos]", error);
    return res.status(500).json({
      message:
        error instanceof Error && /doesn't exist|no existe|Unknown table/i.test(error.message)
          ? "La base no tiene la tabla de combos. Importá el dump del POS o creá combos desde el sistema de mostrador."
          : "No se pudieron cargar los combos"
    });
  }
});

storeRouter.get("/combos/:id", param("id").isInt(), validate, async (req, res) => {
  const combo = await Combo.findOne({
    where: {
      ...(comboVigenciaWhere() as Record<string, unknown>),
      id: Number(req.params.id)
    },
    include: hydrateComboIncludes
  });

  if (!combo) {
    return res.status(404).json({ message: "Combo no encontrado o no disponible en la web" });
  }

  return res.json({ combo: toPublicComboPayload(combo) });
});
