import express from "express";
import auth from "./api/auth.js";
import kriteria from "./api/kriteria.js";
import pengajuan from "./api/pengajuan.js";
import keuangan from "./api/keuangan.js";

const router = express.Router();

router.use(auth);
router.use(kriteria);
router.use(pengajuan);
router.use(keuangan);

export default router;
