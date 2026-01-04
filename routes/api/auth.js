import express from "express";
import {
  blockUser,
  deletedUser,
  getAllUsers,
  getMe,
  login,
  logout,
  resetPassword,
  updatedUser,
} from "../../controllers/auth.js";
import { privateRoutes } from "../../middleware/private.js";

const router = express.Router();

router.post("/login", login);
router.get("/logout", logout);
router.get("/getMe", privateRoutes, getMe);

router.get("/users", privateRoutes, getAllUsers);
router.patch("/users/:id", privateRoutes, updatedUser);
router.delete("/users/:id", privateRoutes, deletedUser);

router.patch("/blockUser/:id", privateRoutes, blockUser);
router.patch("/resetPassword/:id", privateRoutes, resetPassword);

export default router;
