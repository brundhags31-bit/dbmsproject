import express from "express";
import { query } from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.get("/ai", authenticate, async (req, res) => {
  const sql = `
    WITH user_pref AS (
      SELECT b.category_id, COUNT(*) AS score
      FROM borrow_records br
      JOIN books b ON b.id = br.book_id
      WHERE br.user_id = $1
      GROUP BY b.category_id
      ORDER BY score DESC
      LIMIT 3
    ),
    read_books AS (
      SELECT book_id FROM borrow_records WHERE user_id = $1
    )
    SELECT b.id, b.title, c.name AS category_name, a.name AS author_name
    FROM books b
    JOIN categories c ON c.id = b.category_id
    JOIN authors a ON a.id = b.author_id
    WHERE b.category_id IN (SELECT category_id FROM user_pref)
      AND b.id NOT IN (SELECT book_id FROM read_books)
    ORDER BY b.popularity_score DESC
    LIMIT 8
  `;
  const result = await query(sql, [req.user.id]);
  return res.json(result.rows);
});

router.get("/mood/:mood", async (req, res) => {
  const result = await query(
    `SELECT b.id, b.title, b.mood_tag, a.name AS author_name
     FROM books b
     JOIN authors a ON a.id = b.author_id
     WHERE b.mood_tag ILIKE '%' || $1 || '%'
     ORDER BY b.popularity_score DESC
     LIMIT 10`,
    [req.params.mood]
  );
  return res.json(result.rows);
});

export default router;

