import { query } from "../utils/query.js";
import ExcelJS from "exceljs";
import path from "path";
import fs from "fs";

export const dataDashboard = async (req, res) => {
  const { id, role } = req.user;
  try {
    const [pemasukan] = await query(
      `SELECT SUM(nominal) AS pemasukan FROM keuangan WHERE is_Deleted = 0 AND status = "pemasukan"`
    );

    const [pengeluaran] = await query(
      `SELECT SUM(nominal) AS pengeluaran FROM keuangan WHERE is_Deleted = 0 AND status = "pengeluaran"`
    );

    const totalDana = pemasukan.pemasukan - pengeluaran.pengeluaran;

    if (role !== "Karyawan") {
      const data = await query(
        `SELECT pengajuan.id AS id, users.id AS usersId, users.nama, users.no_telepon, pengajuan.tanggal, pengajuan.deskripsi, pengajuan_nominal.nominal, pengajuan.bukti, pengajuan.bukti_transfer, pengajuan.status, pengajuan.deskripsi_status, kriteria.jenis_bantuan
      FROM pengajuan
      INNER JOIN users ON users.id = pengajuan.id_users
      INNER JOIN pengajuan_nominal ON pengajuan_nominal.id_pengajuan = pengajuan.id
      INNER JOIN kriteria ON pengajuan.id_kriteria = kriteria.id
      WHERE pengajuan.is_Deleted = 0 ORDER BY pengajuan.id DESC`
      );

      return res
        .status(200)
        .json({ success: true, data: data, totalDana: totalDana });
    }

    const data = await query(
      `SELECT pengajuan.id, pengajuan.tanggal, pengajuan_nominal.nominal, 
      kriteria.jenis_bantuan, pengajuan.deskripsi,pengajuan.bukti, pengajuan.bukti_transfer, 
      pengajuan.status, pengajuan.deskripsi_status 
      FROM pengajuan INNER JOIN users ON users.id = pengajuan.id_users 
      INNER JOIN pengajuan_nominal ON pengajuan.id = pengajuan_nominal.id_pengajuan 
      INNER JOIN kriteria ON pengajuan.id_kriteria = kriteria.id 
      WHERE pengajuan.is_Deleted = 0 AND pengajuan.id_users = ? ORDER BY pengajuan.id DESC;`,
      [id]
    );
    return res
      .status(200)
      .json({ success: true, data: data, totalDana: totalDana });
  } catch (error) {
    console.error("Terjadi kesalahan:", error);
    return res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

export const getPengajuan = async (req, res) => {
  const { id, role } = req.user;
  try {
    if (role !== "Karyawan") {
      const data = await query(
        `SELECT pengajuan.id AS id, users.id AS usersId, users.nama, users.no_telepon, pengajuan.tanggal, pengajuan.deskripsi, pengajuan_nominal.nominal, pengajuan.bukti, pengajuan.bukti_transfer, pengajuan.status, pengajuan.deskripsi_status, kriteria.jenis_bantuan
      FROM pengajuan
      INNER JOIN users ON users.id = pengajuan.id_users
      INNER JOIN pengajuan_nominal ON pengajuan_nominal.id_pengajuan = pengajuan.id
      INNER JOIN kriteria ON pengajuan.id_kriteria = kriteria.id
      WHERE pengajuan.is_Deleted = 0 ORDER BY pengajuan.id DESC`
      );

      return res.status(200).json({ success: true, data: data });
    }

    const data = await query(
      `SELECT pengajuan.id, pengajuan.tanggal, pengajuan_nominal.nominal, 
      kriteria.jenis_bantuan, pengajuan.deskripsi,pengajuan.bukti, pengajuan.bukti_transfer, 
      pengajuan.status, pengajuan.deskripsi_status 
      FROM pengajuan INNER JOIN users ON users.id = pengajuan.id_users 
      INNER JOIN pengajuan_nominal ON pengajuan.id = pengajuan_nominal.id_pengajuan 
      INNER JOIN kriteria ON pengajuan.id_kriteria = kriteria.id 
      WHERE pengajuan.is_Deleted = 0 AND pengajuan.id_users = ? ORDER BY pengajuan.id DESC;`,
      [id]
    );
    return res.status(200).json({ success: true, data: data });
  } catch (error) {
    console.error("Terjadi kesalahan:", error);
    return res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

export const pengajuan = async (req, res, next) => {
  const { tanggal, deskripsi, nominal, id_kriteria } = req.body;
  const id_users = req.user.id;
  try {
    if (!req.file) {
      return res.status(400).json({ msg: "No file uploaded" });
    }

    const { filename: bukti, size } = req.file;

    if (size > 5000000) {
      return res.status(422).json({
        msg: "Image must be smaller than 5MB",
      });
    }

    const [getLastId] = await query(
      `SELECT id FROM pengajuan ORDER BY id DESC LIMIT 1`
    );

    let idPengajuan = getLastId.id + 1;

    const existingPengajuan = await query(
      `SELECT * FROM pengajuan WHERE id_users = ? AND id_kriteria = ? AND is_Deleted = 0 AND status != 'tolak' ORDER BY tanggal DESC LIMIT 1`,
      [id_users, id_kriteria]
    );

    if (existingPengajuan.length > 0) {
      const jenisBantuanSekarang = id_kriteria;

      if (jenisBantuanSekarang == existingPengajuan[0].id_kriteria) {
        const batasWaktuValue = await query(
          `SELECT kriteria.batas_waktu FROM pengajuan INNER JOIN users ON users.id = pengajuan.id_users INNER JOIN kriteria ON pengajuan.id_kriteria = kriteria.id WHERE kriteria.id = ? LIMIT 1;`,
          [jenisBantuanSekarang]
        );

        const cooldownWaktu = batasWaktuValue[0].batas_waktu;

        const waktuPengajuanSebelumnya = new Date(existingPengajuan[0].tanggal);

        const waktuCooldown = new Date();
        waktuCooldown.setDate(waktuCooldown.getDate() - cooldownWaktu);

        if (waktuPengajuanSebelumnya > waktuCooldown) {
          return res
            .status(400)
            .json({ msg: "Pengajuan ditolak karena masih dalam cooldown" });
        }
      }
    }

    const [cekKriteria] = await query(
      `SELECT nominal, is_special FROM kriteria WHERE id = ?`,
      [id_kriteria]
    );

    if (cekKriteria.is_special == 1) {
      const [cekSisaNominal] = await query(
        `SELECT 
            SUM(pn.nominal) AS total
            FROM pengajuan_nominal pn
            INNER JOIN pengajuan p 
        ON p.id = pn.id_pengajuan
        WHERE pn.id_kriteria = ?
        AND p.id_users = ?
        AND p.status != 'tolak'
        AND p.is_Deleted = 0
        AND YEAR(p.tanggal) = YEAR(CURDATE());`,
        [id_kriteria, id_users]
      );

      const total = parseInt(cekSisaNominal.total, 10) || 0;
      const pengajuan = parseInt(nominal, 10) || 0;
      const limit = parseInt(cekKriteria.nominal, 10) || 0;

      if (total + pengajuan > limit) {
        return res.status(400).json({ msg: "Pengajuan anda sudah limit" });
      }
    }

    await query(
      `INSERT INTO pengajuan (id, tanggal, deskripsi, id_kriteria, bukti, bukti_transfer, status, deskripsi_status, is_Deleted, id_users) VALUES 
      (?, ?, ?, ?, ?, "","","", 0, ? );`,
      [idPengajuan, tanggal, deskripsi, id_kriteria, bukti, id_users]
    );

    if (cekKriteria.is_special == 1) {
      await query(
        `INSERT INTO pengajuan_nominal (nominal, id_pengajuan,id_kriteria ) VALUES (?,?, ?)`,
        [nominal, idPengajuan, id_kriteria]
      );
    } else {
      await query(
        `INSERT INTO pengajuan_nominal (nominal, id_pengajuan,id_kriteria ) VALUES (?,?, ?)`,
        [cekKriteria.nominal, idPengajuan, id_kriteria]
      );
    }

    next();
    return res.status(201).json({
      success: true,
      msg: "Pengajuan berhasil ditambahkan",
    });
  } catch (error) {
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const plafonPengajuan = async (req, res) => {
  const idUsers = req.user.id;
  try {
    const [dataProses] = await query(
      `SELECT COUNT(id) AS total FROM pengajuan WHERE status = '' and id_users = ? and is_Deleted = 0`,
      [idUsers]
    );

    const [dataSelesai] = await query(
      `SELECT COUNT(id) AS total FROM pengajuan WHERE status = 'selesai' and id_users = ? and is_Deleted = 0`,
      [idUsers]
    );

    const [dataAll] = await query(
      `SELECT COUNT(id) AS total FROM pengajuan WHERE id_users = ? and is_Deleted = 0`,
      [idUsers]
    );

    const plafonPengajuan = await query(
      `SELECT 
      k.id,
    k.jenis_bantuan AS name,
    k.nominal AS nominal,
    COALESCE(
        SUM(
            CASE 
                WHEN p.id IS NOT NULL THEN pn.nominal 
                ELSE 0 
            END
        ), 0
    ) AS total,
    k.nominal - COALESCE(
        SUM(
            CASE 
                WHEN p.id IS NOT NULL THEN pn.nominal 
                ELSE 0 
            END
        ), 0
    ) AS sisa
FROM kriteria k
LEFT JOIN pengajuan_nominal pn 
    ON k.id = pn.id_kriteria
LEFT JOIN pengajuan p 
    ON p.id = pn.id_pengajuan
    AND p.id_users = ?
    AND p.status <> 'tolak'
    AND p.is_deleted = 0
    AND YEAR(p.tanggal) = YEAR(CURDATE())
WHERE 
    k.is_special = 1
    AND k.is_deleted = 0
GROUP BY 
    k.id,
    k.jenis_bantuan,
    k.nominal;
`,
      [idUsers]
    );

    return res.status(201).json({
      success: true,
      msg: "Plafon pengajuan berhasil diambil",
      data: {
        dataProses: dataProses,
        dataSelesai: dataSelesai,
        dataAll: dataAll,
        plafonPengajuan: plafonPengajuan,
      },
    });
  } catch (error) {
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const updatedPengajuan = async (req, res) => {
  const { id } = req.params;
  const { deskripsi } = req.body;
  try {
    if (!req.file) {
      return res.status(400).json({ msg: "No file uploaded" });
    }

    const { filename: bukti, size } = req.file;

    if (size > 5000000) {
      return res.status(422).json({
        msg: "Image must be smaller than 5MB",
      });
    }

    await query(
      `UPDATE pengajuan SET deskripsi = ?, bukti = ?, status = ? WHERE id = ?`,
      [deskripsi, bukti, "", id]
    );

    return res.status(201).json({
      msg: "Pengajuan berhasil diupdate",
    });
  } catch (error) {
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const konfirmasiPengajuan = async (req, res) => {
  const { id } = req.params;
  const { status, deskripsiStatus } = req.body;
  try {
    if (
      status.toLowerCase() == "ditangguhkan" ||
      status.toLowerCase() == "tolak"
    ) {
      await query(
        `UPDATE pengajuan SET status = ?, deskripsi_status = ? WHERE id = ?;`,
        [status, deskripsiStatus, id]
      );

      return res
        .status(200)
        .json({ success: true, msg: "pengajuan berhasil di konfirmasi" });
    }

    if (status.toLowerCase() == "selesai") {
      const [pengajuanData] = await query(
        `SELECT kriteria.jenis_bantuan, pengajuan_nominal.nominal, pengajuan.tanggal, pengajuan.id_users 
        FROM pengajuan INNER JOIN kriteria ON kriteria.id = pengajuan.id_kriteria 
        INNER JOIN pengajuan_nominal ON pengajuan_nominal.id_pengajuan = pengajuan.id
        WHERE pengajuan.id = ? LIMIT 1;
        `,
        [id]
      );

      const keterangan = pengajuanData.jenis_bantuan;
      const nominal = pengajuanData.nominal;
      const tanggal = pengajuanData.tanggal;
      const id_users = pengajuanData.id_users;

      await query(
        `INSERT INTO keuangan (status, keterangan, tanggal, nominal, is_Deleted, id_users) VALUES (?, ?, ?, ?, ?, ?);`,
        ["pengeluaran", keterangan, tanggal, nominal, 0, id_users]
      );
    }
    if (!req.file) {
      return res.status(400).json({ msg: "No file uploaded" });
    }

    const { filename: buktiTransfer, size } = req.file;

    if (size > 5000000) {
      return res.status(422).json({
        msg: "Image must be smaller than 5MB",
      });
    }

    await query(
      `UPDATE pengajuan SET bukti_transfer = ?, status = ?, deskripsi_status = ? WHERE id = ?;`,
      [buktiTransfer, status, deskripsiStatus, id]
    );

    return res.status(201).json({
      msg: "Pengajuan berhasil dikonfirmasi",
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const deletePengajuan = async (req, res) => {
  const { id } = req.params;
  try {
    await query(`UPDATE pengajuan SET is_Deleted = 1 WHERE id = ?;`, [id]);

    return res.status(200).json({
      msg: "Pengajuan berhasil dihapus",
    });
  } catch (error) {
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const laporan = async (req, res) => {
  const { role } = req.user;
  try {
    if (role === "Admin" || role === "SuperAdmin" || role === "Manajemen") {
      const data = await query(`
        SELECT users.nama, users.no_telepon, pengajuan.id, pengajuan.tanggal, pengajuan.deskripsi, pengajuan_nominal.nominal, pengajuan.bukti, pengajuan.status, pengajuan.deskripsi_status, pengajuan.bukti_transfer, kriteria.jenis_bantuan 
        FROM pengajuan 
        INNER JOIN users ON users.id = pengajuan.id_users 
        INNER JOIN kriteria ON kriteria.id = pengajuan.id_kriteria
        INNER JOIN pengajuan_nominal ON pengajuan_nominal.id_pengajuan = pengajuan.id
        WHERE pengajuan.is_Deleted = 0 AND pengajuan.status = "selesai" ORDER BY pengajuan.id DESC;`);

      return res.status(200).json({ success: true, data: data });
    }

    return res
      .status(200)
      .json({ success: true, message: "Anda tidak memiliki akses" });
  } catch (error) {
    return res.status(500).json({
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const exportLaporanExcel = async (req, res) => {
  const { search, startDate, endDate } = req.query;
  const { role } = req.user;

  try {
    if (role !== "Admin" && role !== "SuperAdmin" && role !== "Manajemen") {
      return res
        .status(403)
        .json({ success: false, msg: "Anda tidak memiliki akses" });
    }

    let whereClause = `
      WHERE pengajuan.is_Deleted = 0
        AND pengajuan.status = "selesai"
    `;

    const params = [];

    // ===== FILTER TANGGAL =====
    if (startDate && endDate) {
      whereClause += ` AND pengajuan.tanggal BETWEEN ? AND ?`;
      params.push(startDate, endDate);
    }

    // ===== FILTER SEARCH (LIKE SEMUA KOLOM) =====
    if (search) {
      whereClause += `
        AND (
          users.nama LIKE ?
          OR users.no_telepon LIKE ?
          OR pengajuan.deskripsi LIKE ?
          OR pengajuan_nominal.nominal LIKE ?
          OR pengajuan.status LIKE ?
          OR pengajuan.deskripsi_status LIKE ?
          OR kriteria.jenis_bantuan LIKE ?
        )
      `;

      const keyword = `%${search}%`;
      params.push(
        keyword,
        keyword,
        keyword,
        keyword,
        keyword,
        keyword,
        keyword
      );
    }

    const sql = `
      SELECT 
        users.nama,
        users.no_telepon,
        pengajuan.id,
        pengajuan.tanggal,
        pengajuan.deskripsi,
        pengajuan_nominal.nominal,
        pengajuan.bukti,
        pengajuan.status,
        pengajuan.deskripsi_status,
        pengajuan.bukti_transfer,
        kriteria.jenis_bantuan
      FROM pengajuan
      INNER JOIN users ON users.id = pengajuan.id_users
      INNER JOIN kriteria ON kriteria.id = pengajuan.id_kriteria
      INNER JOIN pengajuan_nominal 
        ON pengajuan_nominal.id_pengajuan = pengajuan.id
      ${whereClause}
      ORDER BY pengajuan.id DESC
    `;

    const data = await query(sql, params);

    // ================= EXCEL =================
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Laporan Pengajuan");

    worksheet.columns = [
      { header: "No", width: 5 },
      { header: "Nama", width: 25 },
      { header: "No Telepon", width: 18 },
      { header: "Tanggal", width: 15 },
      { header: "Jenis Bantuan", width: 20 },
      { header: "Nominal", width: 15 },
      { header: "Deskripsi", width: 30 },
      { header: "Status", width: 15 },
      { header: "Deskripsi Status", width: 30 },
      { header: "Bukti", width: 18 },
      { header: "Bukti Transfer", width: 18 },
    ];

    worksheet.getRow(1).font = { bold: true };

    data.forEach((item, index) => {
      const rowIndex = index + 2;

      worksheet.addRow([
        index + 1,
        item.nama,
        item.no_telepon,
        item.tanggal,
        item.jenis_bantuan,
        item.nominal,
        item.deskripsi,
        item.status,
        item.deskripsi_status,
      ]);

      worksheet.getRow(rowIndex).height = 90;

      // ===== GAMBAR BUKTI =====
      if (item.bukti) {
        const buktiPath = path.join(
          process.cwd(),
          "public/bukti-pengajuan",
          item.bukti
        );

        if (fs.existsSync(buktiPath)) {
          const imageId = workbook.addImage({
            filename: buktiPath,
            extension: "jpeg",
          });

          worksheet.addImage(imageId, {
            tl: { col: 9, row: rowIndex - 1 },
            ext: { width: 90, height: 90 },
          });
        }
      }

      // ===== GAMBAR BUKTI TRANSFER =====
      if (item.bukti_transfer) {
        const transferPath = path.join(
          process.cwd(),
          "public/bukti-transfer",
          item.bukti_transfer
        );

        if (fs.existsSync(transferPath)) {
          const imageId = workbook.addImage({
            filename: transferPath,
            extension: "jpeg",
          });

          worksheet.addImage(imageId, {
            tl: { col: 10, row: rowIndex - 1 },
            ext: { width: 90, height: 90 },
          });
        }
      }
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=laporan_pengajuan.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      msg: "Gagal export data laporan ke Excel",
    });
  }
};
