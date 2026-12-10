

import { NavLink } from "react-router-dom";
import {
  Menu,
  LayoutDashboard,
  Building2,
  BookOpen,
  Car,
  Coffee,
  Package,
  BarChart3,
  Bell,
  GraduationCap
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Classrooms", path: "/classrooms", icon: Building2 },
  { name: "Library", path: "/library", icon: BookOpen },
  { name: "Parking", path: "/parking", icon: Car },
  { name: "Canteen", path: "/canteen", icon: Coffee },
  { name: "Resources", path: "/resources", icon: Package },
  { name: "Analytics", path: "/analytics", icon: BarChart3 },
  { name: "Alerts", path: "/alerts", icon: Bell }
];

function Sidebar({ isOpen, onToggle }) {
  return (
    <aside className={`sidebar ${isOpen ? "expanded" : "collapsed"}`}>
      <div className="sidebar-top">
        <button
          className="sidebar-toggle"
          onClick={onToggle}
          title="Open or close sidebar"
        >
          <Menu size={24} />
        </button>

        {isOpen && (
          <div className="brand-text">
            <h2>SmartCampus</h2>
            <span>360 Management</span>
          </div>
        )}
      </div>

      {isOpen && <div className="sidebar-section-title">MAIN MENU</div>}

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              title={item.name}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={20} />
              {isOpen && <span>{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
