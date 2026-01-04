import jwt from "jsonwebtoken";
import { query } from "../utils/query.js";

export const privateRoutes = async (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];

  if (!token) {
    return res
      .status(401)
      .json({ success: false, msg: "You don't have access!" });
  }

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    const userDetail = await query(
      `SELECT id, nama,username,role,email,no_telepon FROM users WHERE id = ?`,
      [decoded.id]
    );
    req.user = userDetail[0];
    next();
  } catch (error) {
    res.status(500).json({ success: false, msg: error.message });
  }
};

export function access(...permittedRoles) {
  return (req, res, next) => {
    const user = req.user;

    if (user && permittedRoles.includes(user.role)) {
      next();
    } else {
      res.status(401).json({ message: "Kamu Tidak Punya Akses" });
    }
  };
}
