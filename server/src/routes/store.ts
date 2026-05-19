import { Router } from "express";
import { param } from "express-validator";
import { validate } from "../middleware/validate.js";
import { Combo } from "../models/index.js";
import { comboModelAttributes, getCombosSchemaInfo } from "../services/comboSchema.js";
import {
  buildComboActiveWhere,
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
    const message = error instanceof Error ? error.message : String(error);
    return res.status(500).json({
      message: /doesn't exist|no existe|Unknown column|Unknown table/i.test(message)
        ? `Error de esquema en tabla combos: ${message}. Ejecutá database/combos_web_update.sql en HeidiSQL.`
        : "No se pudieron cargar los combos"
    });
  }
});

storeRouter.get("/combos/:id", param("id").isInt(), validate, async (req, res) => {
  try {
    const schema = await getCombosSchemaInfo();
    const combo = await Combo.findOne({
      attributes: comboModelAttributes(new Set(schema.combosColumns)),
      where: {
        ...buildComboActiveWhere(schema),
        id: Number(req.params.id)
      },
      include: hydrateComboIncludes
    });

    if (!combo) {
      return res.status(404).json({ message: "Combo no encontrado o no disponible en la web" });
    }

    return res.json({ combo: toPublicComboPayload(combo) });
  } catch (error) {
    console.error("[store:combo-detail]", error);
    return res.status(500).json({ message: "No se pudo cargar el combo" });
  }
});
