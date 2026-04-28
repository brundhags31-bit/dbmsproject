import express from "express";
import { query } from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.post("/:bookId", authenticate, async (req, res) => {
  const bookId = Number(req.params.bookId);
  const positionResult = await query(
    "SELECT COALESCE(MAX(queue_position), 0) + 1 AS next_pos FROM reservations WHERE book_id = $1 AND status = 'queued'",
    [bookId]
  );
  const position = positionResult.rows[0].next_pos;
  const result = await query(
    `INSERT INTO reservations (user_id, book_id, queue_position, status)
     VALUES ($1,$2,$3,'queued') RETURNING *`,
    [req.user.id, bookId, position]
  );
  return res.status(201).json(result.rows[0]);
});

router.get("/mine", authenticate, async (req, res) => {
  const result = await query(
    `SELECT r.*, b.title
     FROM reservations r
     JOIN books b ON b.id = r.book_id
     WHERE r.user_id = $1
     ORDER BY r.created_at DESC`,
    [req.user.id]
  );
  return res.json(result.rows);
});

export default router;

