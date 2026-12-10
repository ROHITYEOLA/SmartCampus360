
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  BookPlus,
  Check,
  Coffee,
  Gauge,
  Plus,
  Users,
  Car,
  Activity,
  DoorOpen,
  BellPlus,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import StatCard from "../components/StatCard";
import { getDashboard, updateRecord } from "../services/api";

const COLORS = ["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B"];

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [apiError, setApiError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedResource, setSelectedResource] = useState(null);
  const [utilizationCategory, setUtilizationCategory] = useState("all");
  const [alertsView, setAlertsView] = useState("all");
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [markingAlertId, setMarkingAlertId] = useState(null);
  const navigate = useNavigate();

  const refreshDashboard = useCallback(async () => {
    setIsRefreshing(true);
    setApiError("");
    try {
      const result = await getDashboard();
      setDashboard(result);
      setLastUpdated(new Date());
    } catch (error) {
      setApiError(error.message);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  async function markAlertRead(alert) {
    if (alert.read || markingAlertId) return;
    setMarkingAlertId(alert.id);
    setApiError("");
    try {
      const updated = await updateRecord("alerts", alert.id, { read: true });
      setDashboard((current) => current ? {
        ...current,
        totals: { ...current.totals, unreadAlerts: Math.max(0, current.totals.unreadAlerts - 1) },
        recentAlerts: current.recentAlerts.map((item) => item.id === alert.id ? updated : item),
      } : current);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setMarkingAlertId(null);
    }
  }

  const totals = dashboard?.totals;
  const utilizationData = dashboard?.utilization || [];
  const resourceData = dashboard?.distribution?.filter((item) => item.value > 0) || [];
  const alerts = dashboard?.recentAlerts || [];
  const utilizationCategories = [...new Set(utilizationData.map((item) => item.category).filter(Boolean))];
  const filteredUtilization = utilizationCategory === "all"
    ? utilizationData
    : utilizationData.filter((item) => item.category === utilizationCategory);
  const visibleAlerts = alertsView === "unread" ? alerts.filter((alert) => !alert.read) : alerts;

  function openCreatePage(path) {
    navigate(path, { state: { openCreate: true } });
  }

  async function markAllAlertsRead() {
    const unread = alerts.filter((alert) => !alert.read);
    if (!unread.length || isMarkingAllRead) return;
    setIsMarkingAllRead(true);
    setApiError("");
    try {
      await Promise.all(unread.map((alert) => updateRecord("alerts", alert.id, { read: true })));
      setAlertsView("all");
      await refreshDashboard();
    } catch (error) {
      setApiError(error.message);
    } finally {
      setIsMarkingAllRead(false);
    }
  }

  return (
    <div className="dashboard">
      <div className="welcome-section dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">CAMPUS OPERATIONS</span>
          <h2>Campus Overview</h2>
          <p>Monitor your campus resources and activities.</p>
        </div>

        <div className="dashboard-actions">
          {lastUpdated && <span className="dashboard-updated">Updated {lastUpdated.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
          <button className="dashboard-refresh" type="button" onClick={refreshDashboard} disabled={isRefreshing}>
            <RefreshCw size={16} className={isRefreshing ? "is-spinning" : ""} /> {isRefreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Classrooms"
          value={totals ? String(totals.classrooms) : "Loading..."}
          icon={Building2}
          color="purple"
          onClick={() => navigate("/classrooms")}
          hint={totals ? `${totals.totalSeats.toLocaleString()} total classroom seats` : "Loading live data"}
        />

        <StatCard
          title="Active Students"
          value={totals ? totals.students.toLocaleString() : "Loading..."}
          icon={Users}
          color="blue"
          onClick={() => navigate("/classrooms")}
          hint={totals ? `${totals.classroomUtilization}% of classroom capacity occupied` : "Loading live data"}
        />

        <StatCard
          title="Parking Availability"
          value={totals ? `${totals.parkingAvailability}%` : "Loading..."}
          icon={Car}
          color="green"
          onClick={() => navigate("/parking")}
          hint={totals ? `${totals.availableParkingSpaces.toLocaleString()} of ${totals.totalParkingSpaces.toLocaleString()} spaces free` : "Loading live data"}
        />

        <StatCard
          title="Resource Utilization"
          value={totals ? `${totals.resourceUtilization}%` : "Loading..."}
          icon={Activity}
          color="orange"
          onClick={() => navigate("/resources")}
          hint={totals ? `${totals.totalResources} tracked | ${totals.highUsageResources} at high usage` : "Loading live data"}
        />
      </div>

      <section className="quick-actions-panel" aria-label="Quick actions">
        <div className="quick-actions-heading"><div><h3>Quick Actions</h3><p>Jump straight into common campus tasks.</p></div></div>
        <div className="quick-actions-grid">
          <button type="button" className="quick-action" onClick={() => openCreatePage("/classrooms")}><span className="quick-action-icon violet"><DoorOpen size={18} /></span><span><strong>Add classroom</strong><small>Set up a new learning space</small></span><Plus size={16} className="quick-action-plus" /></button>
          <button type="button" className="quick-action" onClick={() => openCreatePage("/library")}><span className="quick-action-icon blue"><BookPlus size={18} /></span><span><strong>Add book</strong><small>Update the library catalog</small></span><Plus size={16} className="quick-action-plus" /></button>
          <button type="button" className="quick-action" onClick={() => openCreatePage("/canteen")}><span className="quick-action-icon orange"><Coffee size={18} /></span><span><strong>Add menu item</strong><small>Publish a canteen option</small></span><Plus size={16} className="quick-action-plus" /></button>
          <button type="button" className="quick-action" onClick={() => openCreatePage("/resources")}><span className="quick-action-icon green"><Gauge size={18} /></span><span><strong>Add resource</strong><small>Track a campus utility</small></span><Plus size={16} className="quick-action-plus" /></button>
          <button type="button" className="quick-action" onClick={() => openCreatePage("/parking")}><span className="quick-action-icon cyan"><Car size={18} /></span><span><strong>Add parking area</strong><small>Register a parking zone</small></span><Plus size={16} className="quick-action-plus" /></button>
          <button type="button" className="quick-action" onClick={() => openCreatePage("/alerts")}><span className="quick-action-icon rose"><BellPlus size={18} /></span><span><strong>Create alert</strong><small>Notify the campus</small></span><Plus size={16} className="quick-action-plus" /></button>
        </div>
      </section>

      <div className="charts-grid">
        <section className="panel utilization-panel">
          <div className="panel-heading">
            <div>
              <h3>Resource Utilization</h3>
              <p>Current utilization from tracked campus resources</p>
            </div>
            <label className="dashboard-chart-filter"><span>Category</span><select value={utilizationCategory} onChange={(event) => setUtilizationCategory(event.target.value)}><option value="all">All categories</option>{utilizationCategories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          </div>

          <div className="chart-container">
            {filteredUtilization.length ? <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredUtilization} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                <Tooltip formatter={(value) => [`${value}%`, "Utilization"]} />
                <Bar dataKey="usage" name="Utilization" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer> : <div className="dashboard-chart-empty">No resources match this category.</div>}
          </div>
        </section>

        <section className="panel resource-panel">
          <div className="panel-heading">
            <div>
              <h3>Resource Distribution</h3>
              <p>Records across campus service areas</p>
            </div>
          </div>

          <div className="pie-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={resourceData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {resourceData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                      fillOpacity={!selectedResource || selectedResource === entry.name ? 1 : 0.28}
                      onClick={() => setSelectedResource((current) => current === entry.name ? null : entry.name)}
                      cursor="pointer"
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="legend-list">
            {resourceData.map((item, index) => (
              <button className={`legend-item${selectedResource === item.name ? " selected" : ""}`} key={item.name} type="button" aria-pressed={selectedResource === item.name} onClick={() => setSelectedResource((current) => current === item.name ? null : item.name)}>
                <span className="legend-name">
                  <i style={{ background: COLORS[index % COLORS.length] }}></i>
                  {item.name}
                </span>
                <strong>{item.value.toLocaleString()} · {item.percent}%</strong>
              </button>
            ))}
          </div>
          {selectedResource && <p className="distribution-selection">Selected <strong>{selectedResource}</strong>: {resourceData.find((item) => item.name === selectedResource)?.value.toLocaleString()} records <button type="button" onClick={() => setSelectedResource(null)}>Clear</button></p>}
        </section>
      </div>

      <section className="panel alerts-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Campus Alerts</h3>
            <p>Latest notifications from campus resources</p>
          </div>
          <div className="alert-panel-actions">
            <span className="alert-count">{totals?.unreadAlerts ?? 0} unread</span>
            {alerts.some((alert) => !alert.read) && <button className="text-action" type="button" onClick={markAllAlertsRead} disabled={isMarkingAllRead}>{isMarkingAllRead ? "Marking..." : "Mark recent read"}</button>}
            <button className="text-action" type="button" onClick={() => navigate("/alerts")}>View all <ArrowRight size={15} /></button>
          </div>
        </div>

        <div className="dashboard-alert-filters" role="group" aria-label="Filter recent alerts">
          <button type="button" className={alertsView === "all" ? "active" : ""} onClick={() => setAlertsView("all")}>All recent</button>
          <button type="button" className={alertsView === "unread" ? "active" : ""} onClick={() => setAlertsView("unread")}>Unread</button>
        </div>

        <div className="alerts-list">
          {visibleAlerts.map((alert, index) => (
            <div className={`alert-item${alert.read ? " alert-item-read" : ""}`} key={alert.id || `${alert.title}-${index}`}>
              <div className={`alert-indicator ${alert.type}`}></div>

              <div className="alert-details">
                <strong>{alert.title}</strong>
                <p>{alert.description}</p>
              </div>

              <span className="alert-time">{new Date(alert.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
              {!alert.read && <button className="mark-read-button" type="button" onClick={() => markAlertRead(alert)} disabled={markingAlertId === alert.id} aria-label={`Mark ${alert.title} as read`} title="Mark as read"><Check size={16} /></button>}
            </div>
          ))}
          {!visibleAlerts.length && <div className="dashboard-alert-empty">{alertsView === "unread" ? "You're all caught up." : "No campus alerts yet."}</div>}
        </div>
      </section>

      {apiError && <p className="demo-note">Could not load live dashboard data: {apiError}</p>}
    </div>
  );
}

export default Dashboard;
