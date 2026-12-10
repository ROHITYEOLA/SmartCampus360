import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Gauge, Pencil, Plus, Search, Trash2, TriangleAlert, X } from "lucide-react";
import { createRecord, deleteRecord, listRecords, updateRecord } from "../services/api";

const categories = ["Energy", "Utilities", "Equipment", "Internet", "Other"];
const emptyForm = { name: "", category: "Energy", usage: "", unit: "%", utilization: "" };

function Resources() {
  const location = useLocation();
  const navigate = useNavigate();
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadResources() {
    setError("");
    try {
      const records = await listRecords("resources");
      setResources(Array.isArray(records) ? records : []);
    } catch (requestError) {
      setError(requestError.message || "Could not load campus resources.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResources();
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

  const resourceCategories = useMemo(() => [...new Set([
    ...categories,
    ...resources.map((resource) => resource.category).filter(Boolean),
  ])], [resources]);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return resources.filter((resource) =>
      `${resource.name || ""} ${resource.category || ""}`.toLocaleLowerCase().includes(query),
    );
  }, [resources, search]);

  const averageUtilization = resources.length
    ? Math.round(resources.reduce((sum, resource) => sum + (Number(resource.utilization ?? resource.usage) || 0), 0) / resources.length)
    : 0;
  const highUsageCount = resources.filter((resource) => Number(resource.utilization ?? resource.usage) >= 80).length;

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setFormOpen(true);
  }

  function startEdit(resource) {
    setEditingId(resource.id);
    setForm({
      name: resource.name || "",
      category: resource.category || "Energy",
      usage: String(resource.usage ?? ""),
      unit: resource.unit || "%",
      utilization: String(resource.utilization ?? resource.usage ?? ""),
    });
    setError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const usage = Number(form.usage);
    const utilization = Number(form.utilization);
    if (!form.name.trim() || !form.category.trim() || !form.unit.trim()) {
      setError("Enter a resource name, category, usage unit, and measurement unit.");
      return;
    }
    if (!Number.isFinite(usage) || usage < 0 || !Number.isFinite(utilization) || utilization < 0 || utilization > 100) {
      setError("Usage must be zero or more, and utilization must be between 0% and 100%.");
      return;
    }

    const resource = {
      name: form.name.trim(),
      category: form.category.trim(),
      usage,
      unit: form.unit.trim(),
      utilization,
    };
    setSaving(true);
    setError("");
    try {
      if (editingId) await updateRecord("resources", editingId, resource);
      else await createRecord("resources", resource);
      setFormOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadResources();
    } catch (requestError) {
      setError(requestError.message || "Could not save the resource.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(resource) {
    if (!window.confirm(`Delete “${resource.name}” from campus resources?`)) return;
    setError("");
    try {
      await deleteRecord("resources", resource.id);
      setResources((current) => current.filter((item) => item.id !== resource.id));
    } catch (requestError) {
      setError(requestError.message || "Could not delete the resource.");
    }
  }

  return (
    <div className="management-page">
      <section className="management-heading">
        <div><h2>Campus Resources</h2><p>Monitor campus utilities, equipment, and resource usage.</p></div>
        <button className="primary-button" type="button" onClick={startAdd}><Plus size={18} /> Add Resource</button>
      </section>

      <section className="management-stats" aria-label="Resource utilization summary">
        <div className="management-stat"><span>Total Resources</span><strong>{resources.length}</strong></div>
        <div className="management-stat"><span>Average Utilization</span><strong>{averageUtilization}%</strong></div>
        <div className="management-stat"><span>High Usage (80%+)</span><strong>{highUsageCount}</strong></div>
        <div className="management-stat"><span>Categories</span><strong>{new Set(resources.map((resource) => resource.category).filter(Boolean)).size}</strong></div>
      </section>

      {error && <p className="management-error" role="alert">{error}</p>}

      {formOpen && (
        <section className="management-form">
          <div className="form-heading">
            <h3>{editingId ? "Edit resource" : "Add resource"}</h3>
            <button className="icon-button" type="button" aria-label="Close form" onClick={() => { setFormOpen(false); setError(""); }}><X size={18} /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>Resource name<input autoFocus required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Electricity" /></label>
              <label>Category<input list="resource-categories" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Choose or enter a category" /><datalist id="resource-categories">{resourceCategories.map((category) => <option key={category} value={category} />)}</datalist></label>
              <label>Usage<input required type="number" min="0" step="any" value={form.usage} onChange={(event) => setForm({ ...form, usage: event.target.value })} placeholder="e.g. 76" /></label>
              <label>Measurement unit<input required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="e.g. %, kWh, m³" /></label>
              <label>Utilization percentage<input required type="number" min="0" max="100" step="1" value={form.utilization} onChange={(event) => setForm({ ...form, utilization: event.target.value })} placeholder="0–100" /></label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add resource"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading library-table-toolbar">
          <div><h3>Resource Inventory</h3><p>{filteredResources.length} of {resources.length} resources</p></div>
          <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or category" aria-label="Search resources by name or category" /></label>
        </div>

        {loading ? (
          <div className="management-message">Loading resources...</div>
        ) : filteredResources.length === 0 ? (
          <div className="management-message"><Gauge size={24} /><p>{search ? "No resources match your search." : "No resources yet. Add a campus resource to start tracking usage."}</p></div>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead><tr><th>Resource</th><th>Category</th><th>Usage</th><th>Utilization</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredResources.map((resource) => {
                  const utilization = Math.min(100, Math.max(0, Number(resource.utilization ?? resource.usage) || 0));
                  const isHighUsage = utilization >= 80;
                  return (
                    <tr key={resource.id} className={isHighUsage ? "resource-high-usage" : ""}>
                      <td className="book-title-cell">{resource.name}{isHighUsage && <span className="high-usage-label"><TriangleAlert size={14} /> High usage</span>}</td>
                      <td><span className="resource-category-badge">{resource.category}</span></td>
                      <td>{Number(resource.usage) || 0} {resource.unit}</td>
                      <td><div className="resource-utilization"><div className="parking-progress"><span className={isHighUsage ? "high" : ""} style={{ width: `${utilization}%` }} /></div><strong>{utilization}%</strong></div></td>
                      <td><div className="table-actions">
                        <button className="icon-button edit-button" type="button" aria-label={`Edit ${resource.name}`} onClick={() => startEdit(resource)}><Pencil size={16} /></button>
                        <button className="icon-button delete-button" type="button" aria-label={`Delete ${resource.name}`} onClick={() => handleDelete(resource)}><Trash2 size={16} /></button>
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

export default Resources;
