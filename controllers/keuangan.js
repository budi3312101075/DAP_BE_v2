import { query } from "../utils/query.js";
import { dateValue } from "../utils/tools.cjs";

export const getKeuangan = async (req, res) => {
  try {
    const data = await query(
      `SELECT * FROM keuangan WHERE is_Deleted = 0 ORDER BY keuangan.id DESC;`
    );

    const [pemasukan] = await query(
      `SELECT SUM(nominal) AS pemasukan FROM keuangan WHERE is_Deleted = 0 AND status = "pemasukan"`
    );

    const [pengeluaran] = await query(
      `SELECT SUM(nominal) AS pengeluaran FROM keuangan WHERE is_Deleted = 0 AND status = "pengeluaran"`
    );

    const totalDana = pemasukan.pemasukan - pengeluaran.pengeluaran;

    return res.status(200).json({
      success: true,
      data: {
        keuangan: data,
        totalDana: totalDana,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const addKeuangan = async (req, res) => {
  const { keterangan, nominal } = req.body;
  const userId = req.user.id;
  try {
    await query(
      `INSERT INTO keuangan (status, keterangan, tanggal, nominal, is_Deleted, id_users) VALUES (?,?,?,?, ?, ?);`,
      ["pemasukan", keterangan, dateValue(), nominal, 0, userId]
    );

    return res.status(200).json({
      success: true,
      msg: "Keuangan berhasil ditambahkan",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const updatedKeuangan = async (req, res) => {
  const { id } = req.params;
  const { keterangan, nominal } = req.body;
  try {
    await query(
      `UPDATE keuangan SET keterangan = ?, nominal = ? WHERE id = ?;`,
      [keterangan, nominal, id]
    );

    return res
      .status(200)
      .json({ success: true, msg: "Keuangan Berhasil di update!" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const deletedKeuangan = async (req, res) => {
  const { id } = req.params;
  try {
    await query(`UPDATE keuangan SET is_Deleted = 1 WHERE id = ?;`, [id]);

    return res
      .status(200)
      .json({ success: true, msg: "Keuangan Berhasil dihapus!" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};
