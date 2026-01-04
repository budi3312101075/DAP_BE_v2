import { query } from "../utils/query.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        msg: "Username dan password wajib diisi",
      });
    }

    const users = await query(
      `SELECT 
          id, username, password, nama, email, role, no_telepon
        FROM users
        WHERE username = ?
          AND is_deleted = 0
          AND is_blocked = 0
        LIMIT 1`,
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        msg: "Username atau password salah",
      });
    }

    const user = users[0];

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        msg: "Username atau password salah",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        nama: user.nama,
        email: user.email,
        role: user.role,
        no_telepon: user.no_telepon,
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      msg: "Terjadi kesalahan pada server",
    });
  }
};

export const logout = async (req, res) => {
  try {
    res
      .status(200)
      .clearCookie("token")
      .json({ success: true, msg: "Logout succes!" });
  } catch (err) {
    return res.status(400).json({ status: 400, message: err });
  }
};

export const getMe = async (req, res) => {
  const userData = req.user;
  try {
    if (!userData) {
      return res.status(403).json({ success: false, msg: "User not found!" });
    }

    return res.status(200).json({ success: true, users: userData });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await query(
      `SELECT users.id, users.nama, users.username, users.role, users.email, users.no_telepon, users.is_Blocked FROM users WHERE users.is_Deleted = 0;`
    );
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const blockUser = async (req, res) => {
  const { id } = req.params;
  try {
    const [dataUser] = await query(
      `SELECT is_Blocked FROM users WHERE id = ?`,
      [id]
    );

    if (dataUser.is_Blocked === 1) {
      await query(`UPDATE users SET is_Blocked = 0 WHERE id = ?;`, [id]);
      return res
        .status(200)
        .json({ success: true, msg: "Akun Berhasil di unblock!" });
    }

    if (dataUser.is_Blocked === 0) {
      await query(`UPDATE users SET is_Blocked = 1 WHERE id = ?;`, [id]);
      return res
        .status(200)
        .json({ success: true, msg: "Akun Berhasil di block!" });
    }
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const updatedUser = async (req, res) => {
  const { id } = req.params;
  const { nama, username, email, no_telepon, role } = req.body;
  try {
    const userExists = await query(
      `SELECT id FROM users WHERE username = ? AND id != ? AND is_Deleted = 0`,
      [username, id]
    );

    const emailExists = await query(
      `SELECT id FROM users WHERE email = ? AND id != ? AND is_Deleted = 0`,
      [email, id]
    );

    if (userExists.length > 0 && emailExists.length > 0) {
      return res.status(400).json({
        failed: "Username dan Email sudah digunakan",
      });
    } else if (userExists.length > 0) {
      return res.status(400).json({
        failed: "Username sudah digunakan",
      });
    } else if (emailExists.length > 0) {
      return res.status(400).json({
        failed: "Email sudah digunakan",
      });
    } else {
      await query(
        `UPDATE users SET nama = ?, username = ?, email = ?, no_telepon = ?, role = ? WHERE id = ?;`,
        [nama, username, email, no_telepon, role, id]
      );
      return res
        .status(200)
        .json({ success: true, msg: "Akun Berhasil di update!" });
    }
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const resetPassword = async (req, res) => {
  const { id } = req.params;
  const { currentPassword, newPassword, confirmPassword } = req.body;

  try {
    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        failed: "Password baru dan konfirmasi wajib diisi",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        failed: "Password baru dan konfirmasi password tidak sesuai",
      });
    }

    const user = await query(
      `SELECT password FROM users WHERE id = ? AND is_Deleted = 0`,
      [id]
    );

    if (user.length === 0) {
      return res.status(404).json({
        failed: "User tidak ditemukan",
      });
    }

    if (req.user?.role !== "admin" && req.user?.role !== "SuperAdmin") {
      if (!currentPassword) {
        return res.status(400).json({
          failed: "Password lama wajib diisi",
        });
      }

      const isMatch = await bcrypt.compare(currentPassword, user[0].password);

      if (!isMatch) {
        return res.status(400).json({
          failed: "Password lama tidak sesuai",
        });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(newPassword, salt);

    await query(`UPDATE users SET password = ? WHERE id = ?`, [
      hashPassword,
      id,
    ]);

    return res.status(200).json({
      success: true,
      msg: "Password berhasil diubah",
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message,
    });
  }
};

export const deletedUser = async (req, res) => {
  const { id } = req.params;
  try {
    await query(`UPDATE users SET is_Deleted = 1 WHERE id = ?;`, [id]);
    return res
      .status(200)
      .json({ success: true, msg: "Akun Berhasil di hapus!" });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};
