import express from "express";
import { query } from "../db.js";

const router = express.Router();

router.get("/dashboard", async (_req, res) => {
  const [mostBorrowed, activeUsers, monthlyTrend, heatmap] = await Promise.all([
    query(
      `SELECT b.title, COUNT(*)::int AS borrow_count
       FROM borrow_records br
       JOIN books b ON b.id = br.book_id
       GROUP BY b.id
       ORDER BY borrow_count DESC
       LIMIT 10`
    ),
    query(
      `SELECT u.full_name, COUNT(*)::int AS total_borrows
       FROM borrow_records br
       JOIN users u ON u.id = br.user_id
       GROUP BY u.id
       ORDER BY total_borrows DESC
       LIMIT 10`
    ),
    query(
      `SELECT TO_CHAR(borrow_date, 'YYYY-MM') AS month, COUNT(*)::int AS borrow_count
       FROM borrow_records
       GROUP BY month
       ORDER BY month`
    ),
    query(
      `SELECT b.title, b.popularity_score, COUNT(br.id)::int AS borrow_count
       FROM books b
       LEFT JOIN borrow_records br ON br.book_id = b.id
       GROUP BY b.id
       ORDER BY b.popularity_score DESC, borrow_count DESC
       LIMIT 20`
    )
  ]);

  return res.json({
    mostBorrowed: mostBorrowed.rows,
    activeUsers: activeUsers.rows,
    monthlyTrend: monthlyTrend.rows,
    heatmap: heatmap.rows
  });
});

router.get("/leaderboard", async (_req, res) => {
  const result = await query("SELECT full_name, points FROM users ORDER BY points DESC, full_name ASC LIMIT 20");
  return res.json(result.rows);
});

export default router;

