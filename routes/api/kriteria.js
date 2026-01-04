import express from "express";
import { privateRoutes } from "../../middleware/private.js";
import {
  deleteKriteria,
  getKriteria,
  tambahKriteria,
  updateKriteria,
} from "../../controllers/kriteria.js";

const router = express.Router();

router.get("/kriteria", privateRoutes, getKriteria);
router.post("/kriteria", privateRoutes, tambahKriteria);
router.patch("/kriteria/:id", privateRoutes, updateKriteria);
router.delete("/kriteria/:id", privateRoutes, deleteKriteria);

export default router;
