-- Stored function to issue a book
CREATE OR REPLACE FUNCTION issue_book(p_user_id INT, p_book_id INT)
RETURNS INT AS $$
DECLARE
  v_available INT;
  v_borrow_id INT;
BEGIN
  SELECT available_copies INTO v_available FROM books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book not found';
  END IF;

  IF v_available <= 0 THEN
    RAISE EXCEPTION 'No copies available. Please reserve this book.';
  END IF;

  INSERT INTO borrow_records(user_id, book_id, borrow_date, due_date, status)
  VALUES (p_user_id, p_book_id, CURRENT_DATE, CURRENT_DATE + INTERVAL '14 days', 'issued')
  RETURNING id INTO v_borrow_id;

  UPDATE books
  SET available_copies = available_copies - 1,
      popularity_score = LEAST(100, popularity_score + 1)
  WHERE id = p_book_id;

  RETURN v_borrow_id;
END;
$$ LANGUAGE plpgsql;

-- Stored function to return a book
CREATE OR REPLACE FUNCTION return_book(p_borrow_id INT)
RETURNS NUMERIC AS $$
DECLARE
  v_book_id INT;
  v_due_date DATE;
  v_days_late INT;
  v_popularity INT;
  v_fine NUMERIC(10,2);
  v_next_reservation_id INT;
BEGIN
  SELECT book_id, due_date INTO v_book_id, v_due_date
  FROM borrow_records
  WHERE id = p_borrow_id AND status = 'issued'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Borrow record not found or already returned';
  END IF;

  SELECT popularity_score INTO v_popularity FROM books WHERE id = v_book_id;

  v_days_late := GREATEST(0, CURRENT_DATE - v_due_date);
  -- Dynamic late fee: base + escalation + popularity multiplier
  v_fine := (v_days_late * 2.0)
          + (CASE WHEN v_days_late > 7 THEN (v_days_late - 7) * 1.5 ELSE 0 END)
          + ((v_popularity / 100.0) * v_days_late);

  UPDATE borrow_records
  SET return_date = CURRENT_DATE,
      fine_amount = ROUND(v_fine, 2),
      status = 'returned'
  WHERE id = p_borrow_id;

  UPDATE books
  SET available_copies = available_copies + 1
  WHERE id = v_book_id;

  -- Gamification points
  UPDATE users
  SET points = points + 10
  WHERE id = (SELECT user_id FROM borrow_records WHERE id = p_borrow_id);

  -- Queue auto-notify (digital queue system)
  SELECT id INTO v_next_reservation_id
  FROM reservations
  WHERE book_id = v_book_id AND status = 'queued'
  ORDER BY queue_position
  LIMIT 1;

  IF v_next_reservation_id IS NOT NULL THEN
    UPDATE reservations
    SET status = 'notified', fulfilled_at = NOW()
    WHERE id = v_next_reservation_id;
  END IF;

  RETURN ROUND(v_fine, 2);
END;
$$ LANGUAGE plpgsql;

-- Trigger to recalculate fine if return_date changes manually
CREATE OR REPLACE FUNCTION trg_recalc_fine()
RETURNS TRIGGER AS $$
DECLARE
  v_days_late INT;
  v_popularity INT;
BEGIN
  IF NEW.return_date IS NOT NULL AND NEW.status = 'returned' THEN
    SELECT popularity_score INTO v_popularity FROM books WHERE id = NEW.book_id;
    v_days_late := GREATEST(0, NEW.return_date - NEW.due_date);
    NEW.fine_amount := ROUND(
      (v_days_late * 2.0)
      + (CASE WHEN v_days_late > 7 THEN (v_days_late - 7) * 1.5 ELSE 0 END)
      + ((v_popularity / 100.0) * v_days_late), 2
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS before_borrow_return_update ON borrow_records;
CREATE TRIGGER before_borrow_return_update
BEFORE UPDATE OF return_date, status ON borrow_records
FOR EACH ROW
EXECUTE FUNCTION trg_recalc_fine();

