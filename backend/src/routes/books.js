import express from "express";
import QRCode from "qrcode";
import { query } from "../db.js";
import { authenticate, authorize } from "../middleware/auth.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const { q = "", category = "", mood = "" } = req.query;
  const sql = `
    SELECT b.*, a.name AS author_name, c.name AS category_name
    FROM books b
    JOIN authors a ON a.id = b.author_id
    JOIN categories c ON c.id = b.category_id
    WHERE ($1 = '' OR b.title ILIKE '%' || $1 || '%' OR a.name ILIKE '%' || $1 || '%')
      AND ($2 = '' OR c.name ILIKE '%' || $2 || '%')
      AND ($3 = '' OR b.mood_tag ILIKE '%' || $3 || '%')
    ORDER BY b.id DESC
  `;
  const result = await query(sql, [q, category, mood]);
  return res.json(result.rows);
});

router.post("/", authenticate, authorize("admin"), async (req, res) => {
  const { title, authorId, categoryId, totalCopies, moodTag = "curious", popularityScore = 50 } = req.body;
  const qrValue = `BOOK-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const result = await query(
    `INSERT INTO books (title, author_id, category_id, total_copies, available_copies, mood_tag, popularity_score, qr_code_value)
     VALUES ($1,$2,$3,$4,$4,$5,$6,$7) RETURNING *`,
    [title, authorId, categoryId, totalCopies, moodTag, popularityScore, qrValue]
  );
  return res.status(201).json(result.rows[0]);
});

router.put("/:id", authenticate, authorize("admin"), async (req, res) => {
  const { title, authorId, categoryId, totalCopies, availableCopies, moodTag, popularityScore } = req.body;
  const result = await query(
    `UPDATE books SET title=$1, author_id=$2, category_id=$3, total_copies=$4, available_copies=$5, mood_tag=$6, popularity_score=$7
     WHERE id=$8 RETURNING *`,
    [title, authorId, categoryId, totalCopies, availableCopies, moodTag, popularityScore, req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ message: "Book not found" });
  return res.json(result.rows[0]);
});

router.delete("/:id", authenticate, authorize("admin"), async (req, res) => {
  await query("DELETE FROM books WHERE id = $1", [req.params.id]);
  return res.json({ message: "Book deleted" });
});

router.get("/:id/qr", async (req, res) => {
  const result = await query("SELECT qr_code_value FROM books WHERE id = $1", [req.params.id]);
  if (!result.rows.length) return res.status(404).json({ message: "Book not found" });
  const qrDataUrl = await QRCode.toDataURL(result.rows[0].qr_code_value);
  return res.json({ qrDataUrl, value: result.rows[0].qr_code_value });
});

router.get("/meta/options", async (_req, res) => {
  const [authors, categories] = await Promise.all([
    query("SELECT id, name FROM authors ORDER BY name"),
    query("SELECT id, name FROM categories ORDER BY name")
  ]);
  return res.json({ authors: authors.rows, categories: categories.rows });
});

export default router;

