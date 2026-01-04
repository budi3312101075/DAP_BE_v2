import express from "express";
import { privateRoutes } from "../../middleware/private.js";
import {
  addKeuangan,
  deletedKeuangan,
  getKeuangan,
  updatedKeuangan,
} from "../../controllers/keuangan.js";

const router = express.Router();

router.get("/keuangan", privateRoutes, getKeuangan);
router.post("/keuangan", privateRoutes, addKeuangan);
router.patch("/keuangan/:id", privateRoutes, updatedKeuangan);
router.delete("/keuangan/:id", privateRoutes, deletedKeuangan);

export default router;
