-- Sample users (password hashes are placeholders; use API register for real auth)
INSERT INTO users (full_name, email, password_hash, role, points) VALUES
('Admin User', 'admin@library.com', '$2a$10$dummyhashdummyhashdummyha', 'admin', 100),
('Aarav Singh', 'aarav@student.com', '$2a$10$dummyhashdummyhashdummyha', 'student', 40),
('Diya Sharma', 'diya@student.com', '$2a$10$dummyhashdummyhashdummyha', 'student', 70);

INSERT INTO authors (name, bio) VALUES
('George Orwell', 'English novelist and essayist'),
('J.K. Rowling', 'British author of Harry Potter'),
('Yuval Noah Harari', 'Historian and philosopher');

INSERT INTO categories (name) VALUES
('Fiction'),
('Fantasy'),
('History'),
('Technology');

INSERT INTO books (title, author_id, category_id, total_copies, available_copies, popularity_score, mood_tag, qr_code_value) VALUES
('1984', 1, 1, 5, 4, 90, 'curious', 'BOOK-1984'),
('Animal Farm', 1, 1, 4, 4, 86, 'curious', 'BOOK-AF'),
('Harry Potter and the Sorcerer''s Stone', 2, 2, 8, 7, 95, 'happy', 'BOOK-HP1'),
('Sapiens', 3, 3, 6, 6, 92, 'thoughtful', 'BOOK-SAPIENS');

-- DML examples: UPDATE and DELETE
UPDATE books SET popularity_score = 93 WHERE title = 'Sapiens';
DELETE FROM reviews WHERE rating < 1; -- noop safe sample

-- DML joins sample query
-- SELECT br.id, u.full_name, b.title, br.status, br.fine_amount
-- FROM borrow_records br
-- JOIN users u ON u.id = br.user_id
-- JOIN books b ON b.id = br.book_id
-- ORDER BY br.id DESC;

