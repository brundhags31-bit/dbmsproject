import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../db.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const { fullName, email, password, role = "student" } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ message: "Missing required fields" });
  }
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query(
      "INSERT INTO users (full_name, email, password_hash, role) VALUES ($1,$2,$3,$4) RETURNING id, full_name, email, role, points",
      [fullName, email.toLowerCase(), passwordHash, role]
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return res.status(400).json({ message: "User already exists or invalid role" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const result = await query("SELECT * FROM users WHERE email = $1", [email.toLowerCase()]);
  if (!result.rows.length) return res.status(401).json({ message: "Invalid credentials" });

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ id: user.id, role: user.role, name: user.full_name }, process.env.JWT_SECRET, {
    expiresIn: "8h"
  });
  return res.json({
    token,
    user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role, points: user.points }
  });
});

export default router;

