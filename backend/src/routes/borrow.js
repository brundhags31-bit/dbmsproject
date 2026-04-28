import express from "express";
import { query } from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.post("/issue/:bookId", authenticate, async (req, res) => {
  try {
    const result = await query("SELECT issue_book($1, $2) AS borrow_id", [req.user.id, req.params.bookId]);
    return res.json({ message: "Book issued", borrowId: result.rows[0].borrow_id });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.post("/return/:borrowId", authenticate, async (req, res) => {
  try {
    const result = await query("SELECT return_book($1) AS fine_amount", [req.params.borrowId]);
    return res.json({ message: "Book returned", fineAmount: result.rows[0].fine_amount });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.get("/history", authenticate, async (req, res) => {
  const result = await query(
    `SELECT br.*, b.title
     FROM borrow_records br
     JOIN books b ON b.id = br.book_id
     WHERE br.user_id = $1
     ORDER BY br.borrow_date DESC`,
    [req.user.id]
  );
  return res.json(result.rows);
});

router.post("/scan", authenticate, async (req, res) => {
  const { qrValue } = req.body;
  if (!qrValue) return res.status(400).json({ message: "qrValue is required" });
  const book = await query("SELECT id FROM books WHERE qr_code_value = $1", [qrValue]);
  if (!book.rows.length) return res.status(404).json({ message: "Book not found for this QR code" });
  const bookId = book.rows[0].id;

  const activeBorrow = await query(
    "SELECT id FROM borrow_records WHERE user_id = $1 AND book_id = $2 AND status = 'issued' ORDER BY id DESC LIMIT 1",
    [req.user.id, bookId]
  );

  try {
    if (activeBorrow.rows.length) {
      const ret = await query("SELECT return_book($1) AS fine_amount", [activeBorrow.rows[0].id]);
      return res.json({ action: "returned", fineAmount: ret.rows[0].fine_amount, bookId });
    }
    const issue = await query("SELECT issue_book($1, $2) AS borrow_id", [req.user.id, bookId]);
    return res.json({ action: "issued", borrowId: issue.rows[0].borrow_id, bookId });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
});

router.get("/prediction/:bookId", async (req, res) => {
  const sql = `
    SELECT COALESCE(AVG(return_date - due_date), 0) AS avg_delay_days
    FROM borrow_records
    WHERE book_id = $1
      AND status = 'returned'
      AND return_date IS NOT NULL
  `;
  const avg = await query(sql, [req.params.bookId]);
  const active = await query(
    `SELECT due_date FROM borrow_records WHERE book_id = $1 AND status = 'issued' ORDER BY due_date ASC LIMIT 1`,
    [req.params.bookId]
  );
  if (!active.rows.length) return res.json({ predictedDate: "Available now" });
  const dueDate = new Date(active.rows[0].due_date);
  dueDate.setDate(dueDate.getDate() + Number(avg.rows[0].avg_delay_days || 0));
  return res.json({ predictedDate: dueDate.toISOString().slice(0, 10) });
});

export default router;

