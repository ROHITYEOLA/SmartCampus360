import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CircleCheck, CircleX, Coffee, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/api";

const categories = ["Meals", "Snacks", "Beverages", "Desserts", "Other"];
const emptyForm = { name: "", category: "Meals", price: "", available: true };

function Canteen() {
  const location = useLocation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadItems() {
    setError("");
    try {
      const records = await listRecords("canteen");
      setItems(Array.isArray(records) ? records : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load menu items.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  useEffect(() => {
    if (location.state?.openCreate) {
      startAdd();
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (location.state?.search) setSearch(location.state.search);
  }, [location.state]);

  const availableCount = items.filter((item) => item.available === true).length;
  const menuCategories = useMemo(() => {
    return [...new Set([...categories, ...items.map((item) => item.category).filter(Boolean)])];
  }, [items]);
  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesName = !query || (item.name || "").toLocaleLowerCase().includes(query);
      const matchesCategory = categoryFilter === "All categories" || item.category === categoryFilter;
      return matchesName && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ name: item.name || "", category: item.category || "Meals", price: String(item.price ?? ""), available: item.available === true });
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const price = Number(form.price);
    if (!form.name.trim() || !form.category.trim()) {
      setError("Enter a food item name and category.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid price of zero or more.");
      return;
    }

    const item = { name: form.name.trim(), category: form.category.trim(), price, available: form.available };
    setSaving(true);
    setError("");
    try {
      if (editingId) await updateRecord("canteen", editingId, item);
      else await createRecord("canteen", item);
      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadItems();
    } catch (requestError) {
      setError(requestError.message || "Could not save the menu item.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item) {
    const available = item.available !== true;
    setError("");
    try {
      const updated = await updateRecord("canteen", item.id, { available });
      setItems((current) => current.map((entry) => entry.id === item.id ? updated : entry));
    } catch (requestError) {
      setError(requestError.message || "Could not update availability.");
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete “${item.name}” from the menu?`)) return;
    setError("");
    try {
      await deleteRecord("canteen", item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    } catch (requestError) {
      setError(requestError.message || "Could not delete the menu item.");
    }
  }

  return (
    <div className="management-page">
      <section className="management-heading">
        <div><h2>Canteen Management</h2><p>Manage the menu, prices, and item availability.</p></div>
        <button className="primary-button" type="button" onClick={startAdd}><Plus size={18} /> Add Food Item</button>
      </section>

      <section className="management-stats" aria-label="Menu summary">
        <div className="management-stat"><span>Total Menu Items</span><strong>{items.length}</strong></div>
        <div className="management-stat"><span>Available Items</span><strong>{availableCount}</strong></div>
        <div className="management-stat"><span>Out of Stock</span><strong>{items.length - availableCount}</strong></div>
        <div className="management-stat"><span>Categories</span><strong>{new Set(items.map((item) => item.category).filter(Boolean)).size}</strong></div>
      </section>

      {error && <p className="management-error" role="alert">{error}</p>}

      {formOpen && (
        <section className="management-form">
          <div className="form-heading">
            <h3>{editingId ? "Edit food item" : "Add food item"}</h3>
            <button className="icon-button" type="button" aria-label="Close form" onClick={() => { setFormOpen(false); setError(""); }}><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>Food item name<input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Vegetable rice bowl" /></label>
              <label>Category<input list="canteen-categories" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Choose or enter a category" /><datalist id="canteen-categories">{menuCategories.map((category) => <option key={category} value={category} />)}</datalist></label>
              <label>Price<input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0.00" /></label>
              <label>Availability<select value={form.available ? "available" : "out-of-stock"} onChange={(event) => setForm({ ...form, available: event.target.value === "available" })}><option value="available">Available</option><option value="out-of-stock">Out of Stock</option></select></label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add item"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading library-table-toolbar">
          <div><h3>Menu Items</h3><p>{filteredItems.length} of {items.length} items</p></div>
          <div className="canteen-filters">
            <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search food items" aria-label="Search food items by name" /></label>
            <label className="category-filter"><span>Category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option>All categories</option>{menuCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          </div>
        </div>

        {loading ? (
          <div className="management-message">Loading menu items...</div>
        ) : filteredItems.length === 0 ? (
          <div className="management-message"><Coffee size={24} /><p>{search || categoryFilter !== "All categories" ? "No menu items match these filters." : "No menu items yet. Add the first food item to your menu."}</p></div>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead><tr><th>Food item</th><th>Category</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td className="book-title-cell">{item.name}</td>
                    <td>{item.category}</td>
                    <td>{new Intl.NumberFormat(undefined, { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(item.price) || 0)}</td>
                    <td><button className={`availability-toggle ${item.available ? "is-available" : "is-unavailable"}`} type="button" onClick={() => toggleAvailability(item)} aria-label={`Mark ${item.name} ${item.available ? "out of stock" : "available"}`}>
                      {item.available ? <><CircleCheck size={16} /> Available</> : <><CircleX size={16} /> Out of Stock</>}
                    </button></td>
                    <td><div className="table-actions">
                      <button className="icon-button edit-button" type="button" aria-label={`Edit ${item.name}`} onClick={() => startEdit(item)}><Pencil size={16} /></button>
                      <button className="icon-button delete-button" type="button" aria-label={`Delete ${item.name}`} onClick={() => handleDelete(item)}><Trash2 size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Canteen;
