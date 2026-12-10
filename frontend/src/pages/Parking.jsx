import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Car, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/api";

const emptyForm = { name: "", capacity: "", occupied: "", status: "open" };

function Parking() {
  const location = useLocation();
  const navigate = useNavigate();
  const [lots, setLots] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadLots() {
    setError("");
    try {
      const records = await listRecords("parking");
      setLots(Array.isArray(records) ? records : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load parking areas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLots();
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

  const filteredLots = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return lots;
    return lots.filter((lot) => `${lot.name || ""} ${lot.status || ""}`.toLocaleLowerCase().includes(query));
  }, [lots, search]);

  const totals = lots.reduce((summary, lot) => ({
    capacity: summary.capacity + (Number(lot.capacity) || 0),
    occupied: summary.occupied + (Number(lot.occupied) || 0),
  }), { capacity: 0, occupied: 0 });
  const available = Math.max(0, totals.capacity - totals.occupied);
  const occupancy = totals.capacity ? Math.round((totals.occupied / totals.capacity) * 100) : 0;

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  }

  function startEdit(lot) {
    setEditingId(lot.id);
    setForm({
      name: lot.name || "",
      capacity: String(lot.capacity ?? ""),
      occupied: String(lot.occupied ?? ""),
      status: lot.status || "open",
    });
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const capacity = Number(form.capacity);
    const occupied = Number(form.occupied);
    if (!form.name.trim()) {
      setError("Enter a name for this parking area.");
      return;
    }
    if (!Number.isInteger(capacity) || !Number.isInteger(occupied) || capacity < 0 || occupied < 0 || occupied > capacity) {
      setError("Capacity and occupied spaces must be whole numbers, and occupancy cannot exceed capacity.");
      return;
    }

    const lot = { name: form.name.trim(), capacity, occupied, status: form.status };
    setSaving(true);
    setError("");
    try {
      if (editingId) await updateRecord("parking", editingId, lot);
      else await createRecord("parking", lot);
      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadLots();
    } catch (requestError) {
      setError(requestError.message || "Could not save the parking area.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(lot) {
    if (!window.confirm(`Delete “${lot.name}” and its parking data?`)) return;
    setError("");
    try {
      await deleteRecord("parking", lot.id);
      setLots((current) => current.filter((item) => item.id !== lot.id));
    } catch (requestError) {
      setError(requestError.message || "Could not delete the parking area.");
    }
  }

  return (
    <div className="management-page">
      <section className="management-heading">
        <div>
          <h2>Parking Management</h2>
          <p>Track parking capacity and availability across campus.</p>
        </div>
        <button className="primary-button" type="button" onClick={startAdd}><Plus size={18} /> Add Parking Area</button>
      </section>

      <section className="management-stats" aria-label="Parking summary">
        <div className="management-stat"><span>Parking Areas</span><strong>{lots.length}</strong></div>
        <div className="management-stat"><span>Total Spaces</span><strong>{totals.capacity.toLocaleString()}</strong></div>
        <div className="management-stat"><span>Available Spaces</span><strong>{available.toLocaleString()}</strong></div>
        <div className="management-stat"><span>Occupancy</span><strong>{occupancy}%</strong></div>
      </section>

      {error && <p className="management-error" role="alert">{error}</p>}

      {formOpen && (
        <section className="management-form">
          <div className="form-heading">
            <h3>{editingId ? "Edit parking area" : "Add parking area"}</h3>
            <button className="icon-button" type="button" aria-label="Close form" onClick={() => { setFormOpen(false); setError(""); }}><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>Parking area name<input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. North campus parking" /></label>
              <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="open">Open</option><option value="closed">Closed</option><option value="maintenance">Maintenance</option></select></label>
              <label>Total spaces<input required type="number" min="0" step="1" value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} /></label>
              <label>Occupied spaces<input required type="number" min="0" step="1" value={form.occupied} onChange={(event) => setForm({ ...form, occupied: event.target.value })} /></label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add area"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading library-table-toolbar">
          <div><h3>Parking Areas</h3><p>{filteredLots.length} of {lots.length} areas</p></div>
          <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search parking areas" aria-label="Search parking areas" /></label>
        </div>

        {loading ? (
          <div className="management-message">Loading parking areas...</div>
        ) : filteredLots.length === 0 ? (
          <div className="management-message"><Car size={24} /><p>{search ? "No parking areas match your search." : "No parking areas yet. Add one to start tracking campus parking."}</p></div>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead><tr><th>Parking area</th><th>Status</th><th>Total spaces</th><th>Occupied</th><th>Available</th><th>Occupancy</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredLots.map((lot) => {
                  const capacity = Number(lot.capacity) || 0;
                  const occupied = Number(lot.occupied) || 0;
                  const freeSpaces = Math.max(0, capacity - occupied);
                  const percent = capacity ? Math.round((occupied / capacity) * 100) : 0;
                  return (
                    <tr key={lot.id}>
                      <td className="book-title-cell">{lot.name}</td>
                      <td><span className={`status-badge ${lot.status === "maintenance" ? "maintenance" : lot.status === "closed" ? "occupied" : ""}`}>{lot.status || "open"}</span></td>
                      <td>{capacity.toLocaleString()}</td>
                      <td>{occupied.toLocaleString()}</td>
                      <td>{freeSpaces.toLocaleString()}</td>
                      <td><div className="parking-occupancy"><div className="parking-progress"><span style={{ width: `${percent}%` }} /></div><span>{percent}%</span></div></td>
                      <td><div className="table-actions">
                        <button className="icon-button edit-button" type="button" aria-label={`Edit ${lot.name}`} onClick={() => startEdit(lot)}><Pencil size={16} /></button>
                        <button className="icon-button delete-button" type="button" aria-label={`Delete ${lot.name}`} onClick={() => handleDelete(lot)}><Trash2 size={16} /></button>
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

export default Parking;
