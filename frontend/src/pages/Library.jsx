import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/api";

const emptyForm = { title: "", author: "", copies: "", available: "" };

function Library() {
  const location = useLocation();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadBooks() {
    setError("");
    try {
      const records = await listRecords("library");
      setBooks(Array.isArray(records) ? records : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load books.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  useEffect(() => {
    if (location.state?.openCreate) {
      openAddForm();
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (location.state?.search) setSearch(location.state.search);
  }, [location.state]);

  const filteredBooks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return books;
    return books.filter((book) =>
      `${book.title || ""} ${book.author || ""}`.toLocaleLowerCase().includes(query),
    );
  }, [books, search]);

  const totalCopies = books.reduce((sum, book) => sum + (Number(book.copies) || 0), 0);
  const availableCopies = books.reduce((sum, book) => sum + (Number(book.available) || 0), 0);

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  }

  function openEditForm(book) {
    setEditingId(book.id);
    setForm({
      title: book.title || "",
      author: book.author || "",
      copies: String(book.copies ?? ""),
      available: String(book.available ?? ""),
    });
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const copies = Number(form.copies);
    const available = Number(form.available);
    if (!form.title.trim() || !form.author.trim()) {
      setError("Enter both a book title and author.");
      return;
    }
    if (!Number.isInteger(copies) || !Number.isInteger(available) || copies < 0 || available < 0 || available > copies) {
      setError("Copy counts must be whole numbers, and available copies cannot exceed total copies.");
      return;
    }

    const book = { title: form.title.trim(), author: form.author.trim(), copies, available };
    setSaving(true);
    setError("");
    try {
      if (editingId) await updateRecord("library", editingId, book);
      else await createRecord("library", book);
      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadBooks();
    } catch (requestError) {
      setError(requestError.message || "Could not save the book.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    if (!window.confirm(`Delete “${book.title}” from the library?`)) return;
    setError("");
    try {
      await deleteRecord("library", book.id);
      setBooks((current) => current.filter((item) => item.id !== book.id));
    } catch (requestError) {
      setError(requestError.message || "Could not delete the book.");
    }
  }

  return (
    <div className="management-page">
      <section className="management-heading">
        <div>
          <h2>Library Management</h2>
          <p>Manage your book collection and track availability.</p>
        </div>
        <button className="primary-button" type="button" onClick={openAddForm}>
          <Plus size={18} /> Add Book
        </button>
      </section>

      <section className="management-stats" aria-label="Library inventory summary">
        <div className="management-stat"><span>Book Titles</span><strong>{books.length}</strong></div>
        <div className="management-stat"><span>Total Copies</span><strong>{totalCopies.toLocaleString()}</strong></div>
        <div className="management-stat"><span>Available Copies</span><strong>{availableCopies.toLocaleString()}</strong></div>
        <div className="management-stat"><span>Checked Out</span><strong>{Math.max(0, totalCopies - availableCopies).toLocaleString()}</strong></div>
      </section>

      {error && <p className="management-error" role="alert">{error}</p>}

      {formOpen && (
        <section className="management-form">
          <div className="form-heading">
            <h3>{editingId ? "Edit book details" : "Add a new book"}</h3>
            <button className="icon-button" type="button" aria-label="Close form" onClick={() => { setFormOpen(false); setError(""); }}>
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>Book title<input autoFocus required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Introduction to Computer Science" /></label>
              <label>Author<input required value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} placeholder="e.g. A. Sharma" /></label>
              <label>Total copies<input required type="number" min="0" step="1" value={form.copies} onChange={(event) => setForm({ ...form, copies: event.target.value })} /></label>
              <label>Available copies<input required type="number" min="0" step="1" value={form.available} onChange={(event) => setForm({ ...form, available: event.target.value })} /></label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add book"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading library-table-toolbar">
          <div>
            <h3>Book Collection</h3>
            <p>{filteredBooks.length} of {books.length} titles</p>
          </div>
          <label className="library-search">
            <Search size={18} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or author" aria-label="Search books by title or author" />
          </label>
        </div>

        {loading ? (
          <div className="management-message">Loading books...</div>
        ) : filteredBooks.length === 0 ? (
          <div className="management-message">
            <BookOpen size={24} />
            <p>{search ? "No books match your search." : "No books in the collection yet. Add your first book to get started."}</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead><tr><th>Book title</th><th>Author</th><th>Total copies</th><th>Available</th><th>Checked out</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredBooks.map((book) => {
                  const copies = Number(book.copies) || 0;
                  const available = Number(book.available) || 0;
                  return (
                    <tr key={book.id}>
                      <td className="book-title-cell">{book.title}</td>
                      <td>{book.author}</td>
                      <td>{copies}</td>
                      <td><span className={`status-badge ${available === 0 ? "occupied" : ""}`}>{available}</span></td>
                      <td>{Math.max(0, copies - available)}</td>
                      <td><div className="table-actions">
                        <button className="icon-button edit-button" type="button" aria-label={`Edit ${book.title}`} onClick={() => openEditForm(book)}><Pencil size={16} /></button>
                        <button className="icon-button delete-button" type="button" aria-label={`Delete ${book.title}`} onClick={() => handleDelete(book)}><Trash2 size={16} /></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Library;
