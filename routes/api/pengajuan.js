import express from "express";
import { privateRoutes } from "../../middleware/private.js";
import {
  deletePengajuan,
  getPengajuan,
  konfirmasiPengajuan,
  laporan,
  pengajuan,
  plafonPengajuan,
  updatedPengajuan,
} from "../../controllers/pengajuan.js";
import multer from "../../middleware/multer.js";
import multerTransfer from "../../middleware/multerTransfer.js";

const router = express.Router();

router.get("/pengajuan", privateRoutes, getPengajuan);
router.post("/pengajuan", privateRoutes, multer, pengajuan);
router.get("/plafonPengajuan", privateRoutes, plafonPengajuan);
router.patch("/pengajuan/:id", privateRoutes, multer, updatedPengajuan);
router.patch(
  "/konfirmasiPengajuan/:id",
  privateRoutes,
  multerTransfer,
  konfirmasiPengajuan
);
router.delete("/pengajuan/:id", privateRoutes, deletePengajuan);
router.get("/laporan", privateRoutes, laporan);

export default router;
