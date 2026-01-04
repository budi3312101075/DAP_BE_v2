import { query } from "../utils/query.js";

export const getKriteria = async (req, res) => {
  try {
    const data = await query(
      `SELECT 
        id,
        jenis_bantuan AS jenisBantuan,
        nominal,
        keterangan,
        dokumen,
        batas_waktu AS batasWaktu,
        is_special AS isSpecial
      FROM kriteria
      WHERE is_Deleted = 0`
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Get kriteria error:", error);
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const tambahKriteria = async (req, res) => {
  const {
    jenis_bantuan,
    nominal,
    keterangan,
    dokumen,
    batas_waktu,
    is_special,
  } = req.body;
  try {
    if (
      !jenis_bantuan ||
      !nominal ||
      !keterangan ||
      !dokumen ||
      !batas_waktu ||
      typeof is_special === "undefined"
    ) {
      return res.status(400).json({
        status: 400,
        message: "Invalid Data.",
      });
    }

    const validateKriteria = await query(
      `SELECT * FROM kriteria WHERE jenis_bantuan = ? AND is_Deleted = 0`,
      [jenis_bantuan]
    );

    if (validateKriteria.length > 0) {
      return res.status(400).json({
        status: 400,
        message: "Kriteria sudah ada.",
      });
    }

    await query(
      `INSERT INTO kriteria 
        (jenis_bantuan, nominal, keterangan, dokumen, batas_waktu, is_special, is_Deleted)
      VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [jenis_bantuan, nominal, keterangan, dokumen, batas_waktu, is_special]
    );

    return res.status(201).json({
      success: true,
      msg: "Kriteria berhasil ditambahkan",
    });
  } catch (error) {
    console.error("Tambah kriteria error:", error);
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const updateKriteria = async (req, res) => {
  const { id } = req.params;
  const { jenis_bantuan, nominal, keterangan, dokumen, batas_waktu } = req.body;
  try {
    if (!jenis_bantuan || !nominal || !keterangan || !dokumen || !batas_waktu) {
      return res.status(400).json({
        status: 400,
        message: "Invalid Data.",
      });
    }

    const validateKriteria = await query(
      `SELECT id FROM kriteria WHERE id = ? AND is_Deleted = 0`,
      [id]
    );

    if (validateKriteria.length === 0) {
      return res.status(404).json({
        success: false,
        msg: "Kriteria tidak ditemukan",
      });
    }

    await query(
      `UPDATE kriteria
      SET 
        jenis_bantuan = ?,
        nominal = ?,
        keterangan = ?,
        dokumen = ?,
        batas_waktu = ?
      WHERE id = ? AND is_Deleted = 0`,
      [jenis_bantuan, nominal, keterangan, dokumen, batas_waktu, id]
    );

    return res.status(200).json({
      success: true,
      msg: "Kriteria berhasil diperbarui",
    });
  } catch (error) {
    console.error("Update kriteria error:", error);
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const deleteKriteria = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ success: false, msg: "ID tidak valid" });
    }

    await query(
      `UPDATE kriteria
      SET is_Deleted = 1
      WHERE id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      msg: "Kriteria berhasil dihapus",
    });
  } catch (error) {
    console.error("Delete kriteria error:", error);
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};
