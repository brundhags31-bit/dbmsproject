import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

function App() {
  const [theme, setTheme] = useState("light");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "student" });
  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState("happy");
  const [moodResults, setMoodResults] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [analytics, setAnalytics] = useState({ mostBorrowed: [], activeUsers: [], monthlyTrend: [], heatmap: [] });
  const [myHistory, setMyHistory] = useState([]);
  const [myReservations, setMyReservations] = useState([]);
  const [prediction, setPrediction] = useState("");
  const [message, setMessage] = useState("");
  const [adminBook, setAdminBook] = useState({ title: "", authorId: "", categoryId: "", totalCopies: 1, moodTag: "curious", popularityScore: 50 });
  const [options, setOptions] = useState({ authors: [], categories: [] });
  const [qrValue, setQrValue] = useState("");

  useEffect(() => {
    document.body.className = theme;
  }, [theme]);

  async function loadAll() {
    try {
      const [bookData, lbData, dashboard] = await Promise.all([
        api(`/books?q=${encodeURIComponent(query)}`),
        api("/analytics/leaderboard"),
        api("/analytics/dashboard")
      ]);
      setBooks(bookData);
      setLeaderboard(lbData);
      setAnalytics(dashboard);
      if (token) {
        const [rec, hist, resv] = await Promise.all([
          api("/recommendations/ai", { token }),
          api("/borrow/history", { token }),
          api("/reservations/mine", { token })
        ]);
        setAiSuggestions(rec);
        setMyHistory(hist);
        setMyReservations(resv);
      }
      if (isAdmin || token) {
        const meta = await api("/books/meta/options");
        setOptions(meta);
      }
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, query]);

  const isAdmin = user?.role === "admin";
  const topHeat = useMemo(() => analytics.heatmap.slice(0, 8), [analytics.heatmap]);

  async function register() {
    try {
      await api("/auth/register", { method: "POST", body: form });
      setMessage("Registration successful. Please login.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function login() {
    try {
      const data = await api("/auth/login", { method: "POST", body: { email: form.email, password: form.password } });
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setMessage("Login successful.");
    } catch (error) {
      setMessage(error.message);
    }
  }

  function logout() {
    setToken("");
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  async function issueBook(bookId) {
    try {
      await api(`/borrow/issue/${bookId}`, { method: "POST", token });
      setMessage("Book issued.");
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function returnBook(borrowId) {
    try {
      const data = await api(`/borrow/return/${borrowId}`, { method: "POST", token });
      setMessage(`Book returned. Fine: ${data.fineAmount}`);
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function reserveBook(bookId) {
    try {
      await api(`/reservations/${bookId}`, { method: "POST", token });
      setMessage("Added to reservation queue.");
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function predictAvailability(bookId) {
    try {
      const data = await api(`/borrow/prediction/${bookId}`);
      setPrediction(`Predicted availability: ${data.predictedDate}`);
    } catch (error) {
      setPrediction(error.message);
    }
  }

  async function findByMood() {
    try {
      const data = await api(`/recommendations/mood/${mood}`);
      setMoodResults(data);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function createBook() {
    try {
      await api("/books", { method: "POST", token, body: { ...adminBook, totalCopies: Number(adminBook.totalCopies), authorId: Number(adminBook.authorId), categoryId: Number(adminBook.categoryId), popularityScore: Number(adminBook.popularityScore) } });
      setMessage("Book created.");
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteBook(bookId) {
    try {
      await api(`/books/${bookId}`, { method: "DELETE", token });
      setMessage("Book deleted.");
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateBook(book) {
    const title = window.prompt("New title", book.title);
    if (!title) return;
    try {
      await api(`/books/${book.id}`, {
        method: "PUT",
        token,
        body: {
          title,
          authorId: book.author_id,
          categoryId: book.category_id,
          totalCopies: book.total_copies,
          availableCopies: book.available_copies,
          moodTag: book.mood_tag,
          popularityScore: book.popularity_score
        }
      });
      setMessage("Book updated.");
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function scanQrAction() {
    try {
      const data = await api("/borrow/scan", { method: "POST", token, body: { qrValue } });
      setMessage(`QR action: ${data.action}`);
      await loadAll();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function startVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessage("Voice search is not supported in this browser.");
      return;
    }
    const recog = new SpeechRecognition();
    recog.lang = "en-US";
    recog.onresult = (e) => setQuery(e.results[0][0].transcript);
    recog.start();
  }

  return (
    <div className="container">
      <header className="topbar">
        <h1>Smart Library Management System</h1>
        <div className="top-actions">
          <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Toggle {theme === "light" ? "Dark" : "Light"}</button>
          {user ? <button onClick={logout}>Logout ({user.fullName})</button> : null}
        </div>
      </header>

      {message ? <p className="message">{message}</p> : null}

      {!user ? (
        <section className="card grid2">
          <h2>Register / Login</h2>
          <input placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
          <div className="row">
            <button onClick={register}>Register</button>
            <button onClick={login}>Login</button>
          </div>
        </section>
      ) : null}

      <section className="card">
        <h2>Book Catalog</h2>
        <div className="row">
          <input placeholder="Search by title/author/category" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button onClick={startVoiceSearch}>Voice Search</button>
        </div>
        <div className="grid">
          {books.map((b) => (
            <article key={b.id} className="book">
              <h3>{b.title}</h3>
              <p>{b.author_name} • {b.category_name}</p>
              <p>Available: {b.available_copies}/{b.total_copies}</p>
              <p>Mood: {b.mood_tag}</p>
              <p>Popularity: {b.popularity_score}</p>
              <div className="row">
                {token ? <button onClick={() => issueBook(b.id)}>Issue</button> : null}
                {token ? <button onClick={() => reserveBook(b.id)}>Reserve</button> : null}
                <button onClick={() => predictAvailability(b.id)}>Predict</button>
                {isAdmin ? <button onClick={() => updateBook(b)}>Update</button> : null}
                {isAdmin ? <button onClick={() => deleteBook(b.id)}>Delete</button> : null}
              </div>
            </article>
          ))}
        </div>
        {prediction ? <p>{prediction}</p> : null}
      </section>

      {isAdmin ? (
        <section className="card">
          <h2>Admin: Add Book</h2>
          <div className="grid">
            <input placeholder="Title" value={adminBook.title} onChange={(e) => setAdminBook({ ...adminBook, title: e.target.value })} />
            <select value={adminBook.authorId} onChange={(e) => setAdminBook({ ...adminBook, authorId: e.target.value })}>
              <option value="">Select Author</option>
              {options.authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={adminBook.categoryId} onChange={(e) => setAdminBook({ ...adminBook, categoryId: e.target.value })}>
              <option value="">Select Category</option>
              {options.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="number" min="1" placeholder="Total Copies" value={adminBook.totalCopies} onChange={(e) => setAdminBook({ ...adminBook, totalCopies: e.target.value })} />
            <input placeholder="Mood tag" value={adminBook.moodTag} onChange={(e) => setAdminBook({ ...adminBook, moodTag: e.target.value })} />
            <input type="number" min="0" max="100" placeholder="Popularity" value={adminBook.popularityScore} onChange={(e) => setAdminBook({ ...adminBook, popularityScore: e.target.value })} />
          </div>
          <button onClick={createBook}>Add Book</button>
        </section>
      ) : null}

      <section className="card grid2">
        <div>
          <h2>AI Recommendations</h2>
          <ul>
            {aiSuggestions.map((r) => <li key={r.id}>{r.title} ({r.category_name})</li>)}
          </ul>
        </div>
        <div>
          <h2>Mood Finder</h2>
          <div className="row">
            <select value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="happy">Happy</option>
              <option value="sad">Sad</option>
              <option value="curious">Curious</option>
              <option value="thoughtful">Thoughtful</option>
            </select>
            <button onClick={findByMood}>Find</button>
          </div>
          <ul>{moodResults.map((m) => <li key={m.id}>{m.title} - {m.author_name}</li>)}</ul>
        </div>
      </section>

      {token ? (
        <section className="card">
          <h2>QR Code Issue / Return</h2>
          <div className="row">
            <input placeholder="Enter book QR value (e.g. BOOK-1984)" value={qrValue} onChange={(e) => setQrValue(e.target.value)} />
            <button onClick={scanQrAction}>Scan Action</button>
          </div>
        </section>
      ) : null}

      <section className="card grid2">
        <div>
          <h2>My Borrow History</h2>
          <ul>
            {myHistory.map((h) => (
              <li key={h.id}>
                {h.title} • {h.status} • Fine: {h.fine_amount}
                {h.status === "issued" ? <button onClick={() => returnBook(h.id)}>Return</button> : null}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>My Reservations (Queue)</h2>
          <ul>
            {myReservations.map((r) => <li key={r.id}>{r.title} • Position {r.queue_position} • {r.status}</li>)}
          </ul>
        </div>
      </section>

      <section className="card grid2">
        <div>
          <h2>Gamification Leaderboard</h2>
          <ol>{leaderboard.map((u, i) => <li key={i}>{u.full_name} - {u.points} pts</li>)}</ol>
        </div>
        <div>
          <h2>Reading Analytics</h2>
          <p>Most Borrowed:</p>
          <ul>{analytics.mostBorrowed.map((x, i) => <li key={i}>{x.title} ({x.borrow_count})</li>)}</ul>
          <p>Monthly Trend:</p>
          <ul>{analytics.monthlyTrend.map((x, i) => <li key={i}>{x.month}: {x.borrow_count}</li>)}</ul>
        </div>
      </section>

      <section className="card">
        <h2>Library Heatmap (Popularity)</h2>
        <div className="heatmap">
          {topHeat.map((h, i) => (
            <div
              key={i}
              className="heatcell"
              style={{ backgroundColor: `rgba(255, 80, 80, ${Math.max(0.2, h.popularity_score / 100)})` }}
            >
              <strong>{h.title}</strong>
              <span>Score {h.popularity_score}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default App;

