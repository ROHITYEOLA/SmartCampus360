import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/api";

const alertTypes = ["warning", "danger", "success", "information"];

function toLocalDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const emptyForm = () => ({
  title: "",
  description: "",
  type: "information",
  createdAt: toLocalDateTime(new Date()),
});

function Alerts() {
  const location = useLocation();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadAlerts() {
    setError("");
    try {
      const records = await listRecords("alerts");
      setAlerts(Array.isArray(records) ? records : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load campus alerts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAlerts();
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

  const unreadCount = alerts.filter((alert) => !alert.read).length;
  const criticalCount = alerts.filter((alert) => alert.type === "danger").length;
  const filteredAlerts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return alerts
      .filter((alert) => {
        const matchesSearch = !query || `${alert.title || ""} ${alert.description || ""}`.toLocaleLowerCase().includes(query);
        const matchesType = typeFilter === "all" || alert.type === typeFilter;
        const matchesRead = readFilter === "all" || (readFilter === "unread" ? !alert.read : alert.read);
        return matchesSearch && matchesType && matchesRead;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [alerts, search, typeFilter, readFilter]);

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setFormOpen(true);
  }

  function startEdit(alert) {
    setEditingId(alert.id);
    setForm({
      title: alert.title || "",
      description: alert.description || "",
      type: alert.type || "information",
      createdAt: toLocalDateTime(alert.createdAt),
    });
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const date = new Date(form.createdAt);
    if (!form.title.trim() || !form.description.trim()) {
      setError("Enter an alert title and description.");
      return;
    }
    if (Number.isNaN(date.getTime())) {
      setError("Choose a valid creation date and time.");
      return;
    }

    const record = { title: form.title.trim(), description: form.description.trim(), type: form.type, createdAt: date.toISOString() };
    setSaving(true);
    setError("");
    try {
      if (editingId) await updateRecord("alerts", editingId, record);
      else await createRecord("alerts", { ...record, read: false });
      setFormOpen(false);
      setForm(emptyForm());
      setEditingId(null);
      await loadAlerts();
    } catch (requestError) {
      setError(requestError.message || "Could not save the alert.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRead(alert) {
    setError("");
    try {
      const updated = await updateRecord("alerts", alert.id, { read: !alert.read });
      setAlerts((current) => current.map((item) => item.id === alert.id ? updated : item));
    } catch (requestError) {
      setError(requestError.message || "Could not update read status.");
    }
  }

  async function handleDelete(alert) {
    if (!window.confirm(`Delete the alert “${alert.title}”?`)) return;
    setError("");
    try {
      await deleteRecord("alerts", alert.id);
      setAlerts((current) => current.filter((item) => item.id !== alert.id));
    } catch (requestError) {
      setError(requestError.message || "Could not delete the alert.");
    }
  }

  return (
    <div className="management-page">
      <section className="management-heading">
        <div><h2>Alerts &amp; Notifications</h2><p>Review and manage campus notifications.</p></div>
        <button className="primary-button" type="button" onClick={startAdd}><Plus size={18} /> Create Alert</button>
      </section>

      <section className="management-stats" aria-label="Alert summary">
        <div className="management-stat"><span>Total Alerts</span><strong>{alerts.length}</strong></div>
        <div className="management-stat"><span>Unread Alerts</span><strong>{unreadCount}</strong></div>
        <div className="management-stat"><span>Critical (Danger)</span><strong>{criticalCount}</strong></div>
        <div className="management-stat"><span>Read Alerts</span><strong>{alerts.length - unreadCount}</strong></div>
      </section>

      {error && <p className="management-error" role="alert">{error}</p>}

      {formOpen && (
        <section className="management-form">
          <div className="form-heading">
            <h3>{editingId ? "Edit alert" : "Create alert"}</h3>
            <button className="icon-button" type="button" aria-label="Close form" onClick={() => { setFormOpen(false); setError(""); }}><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>Title<input autoFocus required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Alert title" /></label>
              <label>Type<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{alertTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
              <label className="alert-description-field">Description<textarea required rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add details for this notification" /></label>
              <label>Creation date and time<input required type="datetime-local" value={form.createdAt} onChange={(event) => setForm({ ...form, createdAt: event.target.value })} /></label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Create alert"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading alerts-toolbar">
          <div><h3>All Alerts</h3><p>{filteredAlerts.length} of {alerts.length} notifications · newest first</p></div>
          <div className="alert-filters">
            <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or description" aria-label="Search alerts by title or description" /></label>
            <label className="filter-select"><span>Type</span><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">All types</option>{alertTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
            <label className="filter-select"><span>Status</span><select value={readFilter} onChange={(event) => setReadFilter(event.target.value)}><option value="all">All</option><option value="unread">Unread</option><option value="read">Read</option></select></label>
          </div>
        </div>

        {loading ? (
          <div className="management-message">Loading alerts...</div>
        ) : filteredAlerts.length === 0 ? (
          <div className="management-message"><Bell size={24} /><p>{search || typeFilter !== "all" || readFilter !== "all" ? "No alerts match these filters." : "No alerts yet. Create a notification to share campus updates."}</p></div>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead><tr><th>Alert</th><th>Type</th><th>Created</th><th>Read status</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredAlerts.map((alert) => (
                  <tr key={alert.id} className={alert.read ? "alert-read-row" : "alert-unread-row"}>
                    <td className="alert-title-cell"><strong>{alert.title}</strong><span>{alert.description}</span>{alert.autoGenerated && <span className="alert-auto-badge">Automatic{alert.resolvedAt ? " · Resolved" : ""}</span>}</td>
                    <td><span className={`alert-type-badge ${alert.type}`}>{alert.type}</span></td>
                    <td>{new Date(alert.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td><button className={`read-toggle ${alert.read ? "is-read" : "is-unread"}`} type="button" onClick={() => toggleRead(alert)} aria-label={`Mark ${alert.title} as ${alert.read ? "unread" : "read"}`}>
                      {alert.read ? <><Check size={15} /> Read</> : "Unread · Mark read"}
                    </button></td>
                    <td><div className="table-actions">
                      <button className="icon-button edit-button" type="button" aria-label={`Edit ${alert.title}`} onClick={() => startEdit(alert)}><Pencil size={16} /></button>
                      <button className="icon-button delete-button" type="button" aria-label={`Delete ${alert.title}`} onClick={() => handleDelete(alert)}><Trash2 size={16} /></button>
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

export default Alerts;
