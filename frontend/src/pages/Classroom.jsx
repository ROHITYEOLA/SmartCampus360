
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, X, Save, Search } from "lucide-react";
import {
  listRecords,
  createRecord,
  updateRecord,
  deleteRecord,
} from "../services/api";

export default function Classrooms() {
  const location = useLocation();
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState([]);
  const [search, setSearch] = useState(location.state?.search || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    name: "",
    building: "",
    capacity: "",
    occupied: "",
    status: "available",
  };

  const [form, setForm] = useState(emptyForm);

  async function loadClassrooms() {
    try {
      setError("");
      const data = await listRecords("classrooms");
      setClassrooms(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClassrooms();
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

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(room) {
    setEditingId(room.id);
    setForm({
      name: room.name,
      building: room.building,
      capacity: String(room.capacity),
      occupied: String(room.occupied),
      status: room.status,
    });
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const capacity = Number(form.capacity);
    const occupied = Number(form.occupied);

    if (
      !form.name.trim() ||
      !form.building.trim() ||
      !Number.isFinite(capacity) ||
      !Number.isFinite(occupied) ||
      capacity <= 0 ||
      occupied < 0 ||
      occupied > capacity
    ) {
      setError("Enter valid classroom details. Occupied students cannot exceed capacity.");
      return;
    }

    const record = {
      ...form,
      capacity,
      occupied,
    };

    setSaving(true);
    setError("");

    try {
      if (editingId) {
        await updateRecord("classrooms", editingId, record);
      } else {
        await createRecord("classrooms", record);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadClassrooms();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this classroom?")) {
      return;
    }

    try {
      setError("");
      await deleteRecord("classrooms", id);
      await loadClassrooms();
    } catch (err) {
      setError(err.message);
    }
  }

  const totalCapacity = classrooms.reduce(
    (sum, room) => sum + Number(room.capacity || 0),
    0
  );

  const totalOccupied = classrooms.reduce(
    (sum, room) => sum + Number(room.occupied || 0),
    0
  );
  const filteredClassrooms = classrooms.filter((room) =>
    `${room.name || ""} ${room.building || ""} ${room.status || ""}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );

  return (
    <div className="management-page">
      <div className="management-heading">
        <div>
          <h2>Classroom Management</h2>
          <p>Manage classrooms, capacity and availability.</p>
        </div>

        <button className="primary-button" onClick={openAddForm}>
          <Plus size={18} /> Add Classroom
        </button>
      </div>

      {error && <p className="management-error">{error}</p>}

      <div className="management-stats">
        <div className="management-stat">
          <span>Total Classrooms</span>
          <strong>{classrooms.length}</strong>
        </div>
        <div className="management-stat">
          <span>Total Capacity</span>
          <strong>{totalCapacity}</strong>
        </div>
        <div className="management-stat">
          <span>Occupied Students</span>
          <strong>{totalOccupied}</strong>
        </div>
        <div className="management-stat">
          <span>Available Seats</span>
          <strong>{totalCapacity - totalOccupied}</strong>
        </div>
      </div>

      {showForm && (
        <form className="management-form" onSubmit={handleSubmit}>
          <div className="form-heading">
            <h3>{editingId ? "Edit Classroom" : "Add New Classroom"}</h3>
            <button type="button" className="icon-button" onClick={() => setShowForm(false)}>
              <X size={20} />
            </button>
          </div>

          <div className="form-grid">
            <label>
              Classroom Name
              <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Room 301" required />
            </label>

            <label>
              Building
              <input name="building" value={form.building} onChange={handleChange} placeholder="e.g. Block A" required />
            </label>

            <label>
              Capacity
              <input name="capacity" type="number" min="1" value={form.capacity} onChange={handleChange} required />
            </label>

            <label>
              Occupied Students
              <input name="occupied" type="number" min="0" value={form.occupied} onChange={handleChange} required />
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              <Save size={17} /> {saving ? "Saving..." : "Save Classroom"}
            </button>
          </div>
        </form>
      )}

      <section className="management-table-panel">
        <div className="management-table-heading library-table-toolbar">
          <div>
            <h3>All Classrooms</h3>
            <p>Classroom records from the database</p>
          </div>
          <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search classroom or building" aria-label="Search classrooms by name, building, or status" /></label>
          <span>{filteredClassrooms.length} of {classrooms.length} records</span>
        </div>

        {loading ? (
          <p className="management-message">Loading classrooms...</p>
        ) : filteredClassrooms.length === 0 ? (
          <p className="management-message">{search ? "No classrooms match your search." : "No classrooms found. Add your first classroom."}</p>
        ) : (
          <div className="table-scroll">
            <table className="management-table">
              <thead>
                <tr>
                  <th>Classroom</th>
                  <th>Building</th>
                  <th>Capacity</th>
                  <th>Occupied</th>
                  <th>Available Seats</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClassrooms.map((room) => (
                  <tr key={room.id}>
                    <td><strong>{room.name}</strong></td>
                    <td>{room.building}</td>
                    <td>{room.capacity}</td>
                    <td>{room.occupied}</td>
                    <td>{room.capacity - room.occupied}</td>
                    <td>
                      <span className={`status-badge ${room.status}`}>
                        {room.status}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="icon-button edit-button" onClick={() => openEditForm(room)} title="Edit">
                          <Pencil size={17} />
                        </button>
                        <button className="icon-button delete-button" onClick={() => handleDelete(room.id)} title="Delete">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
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
