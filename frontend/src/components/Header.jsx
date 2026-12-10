


import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LoaderCircle, LogOut, Search, UserCircle, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { listRecords, searchCampus } from "../services/api";

function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [newAlert, setNewAlert] = useState(null);
  const latestAlertRef = useRef(null);
  const accountMenuRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let initialized = false;
    let dismissTimer;

    async function refreshAlerts() {
      try {
        const alerts = await listRecords("alerts");
        if (cancelled || !Array.isArray(alerts)) return;
        setUnreadAlerts(alerts.filter((alert) => !alert.read).length);
        const latest = alerts[0];
        const marker = latest ? `${latest.id}:${latest.createdAt}` : null;
        if (initialized && latest && marker !== latestAlertRef.current) {
          setNewAlert(latest);
          window.clearTimeout(dismissTimer);
          dismissTimer = window.setTimeout(() => setNewAlert(null), 8000);
        }
        latestAlertRef.current = marker;
        initialized = true;
      } catch {
        // The rest of the header remains usable if alert polling is temporarily unavailable.
      }
    }

    refreshAlerts();
    const interval = window.setInterval(refreshAlerts, 12000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(dismissTimer);
    };
  }, []);

  const pageTitles = {
    "/": "Dashboard",
    "/classrooms": "Classroom Management",
    "/library": "Library Management",
    "/parking": "Parking Management",
    "/canteen": "Canteen Management",
    "/resources": "Campus Resources",
    "/analytics": "Analytics",
    "/alerts": "Alerts & Notifications"
  };

  const title = pageTitles[location.pathname] || "SmartCampus360";
  const collegeName = user?.collegeName && user.collegeName !== "Campus Admin"
    ? user.collegeName
    : "SmartCampus360";

  useEffect(() => {
    function handleOutsideClick(event) {
      if (!accountMenuRef.current?.contains(event.target)) setAccountOpen(false);
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false);
    }
    function handleEscape(event) {
      if (event.key === "Escape") setAccountOpen(false);
      if (event.key === "Escape") setSearchOpen(false);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!searchOpen || query.length < 2) {
      setSearchResults([]);
      setSearchError("");
      setIsSearching(false);
      return undefined;
    }

    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError("");
      try {
        const response = await searchCampus(query);
        if (!cancelled) setSearchResults(response.results || []);
      } catch (error) {
        if (!cancelled) setSearchError(error.message || "Search is unavailable.");
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [searchQuery, searchOpen]);

  function handleLogout() {
    logout();
    setAccountOpen(false);
    navigate("/login", { replace: true });
  }

  function openSearchResult(result) {
    navigate(result.path, { state: { search: result.title } });
    setSearchOpen(false);
    setSearchQuery("");
  }

  return (
    <header className="top-header">
      <div className="header-left">
        <div>
          <h1>{title}</h1>
          <p>Welcome to SmartCampus360</p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-search-wrap" ref={searchRef}>
          <label className="header-search">
            <Search size={19} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }}
              placeholder="Search classrooms, books, alerts..."
              aria-label="Search campus records"
              aria-expanded={searchOpen}
              aria-controls="campus-search-results"
              autoComplete="off"
            />
            {isSearching && <LoaderCircle className="header-search-spinner" size={17} aria-label="Searching" />}
            {searchQuery && <button className="header-search-clear" type="button" onClick={() => { setSearchQuery(""); setSearchOpen(true); }} aria-label="Clear search"><X size={16} /></button>}
            <kbd>⌘ K</kbd>
          </label>
          {searchOpen && <div className="header-search-results" id="campus-search-results" role="listbox" aria-label="Campus search results">
            {searchError ? <p className="header-search-message error">{searchError}</p>
              : searchQuery.trim().length < 2 ? <p className="header-search-message">Type at least 2 characters to search campus records.</p>
                : isSearching ? <p className="header-search-message">Searching campus records...</p>
                  : searchResults.length ? searchResults.map((result) => <button className="header-search-result" type="button" role="option" key={`${result.section}-${result.id}`} onClick={() => openSearchResult(result)}>
                    <span className="search-result-icon"><Search size={16} /></span>
                    <span className="search-result-copy"><strong>{result.title}</strong><small>{result.detail}</small></span>
                    <span className="search-result-section">{result.section}</span>
                  </button>)
                    : <p className="header-search-message">No matching campus records found.</p>}
          </div>}
        </div>

        <button className="notification-bell" type="button" onClick={() => { setNewAlert(null); navigate("/alerts"); }} aria-label={`Open alerts${unreadAlerts ? `, ${unreadAlerts} unread` : ""}`} title="Open alerts">
          <Bell size={20} />
          {unreadAlerts > 0 && <span className="notification-count">{unreadAlerts > 99 ? "99+" : unreadAlerts}</span>}
        </button>

        <div className="account-menu" ref={accountMenuRef}>
          <button className="header-profile account-trigger" type="button" onClick={() => setAccountOpen((open) => !open)} aria-expanded={accountOpen} aria-haspopup="menu">
            <UserCircle size={29} />
            <div className="profile-info">
              <strong>{collegeName}</strong>
              <span>Administrator</span>
            </div>
            <ChevronDown className={accountOpen ? "account-chevron is-open" : "account-chevron"} size={15} />
          </button>
          {accountOpen && (
            <div className="account-popover" role="menu">
              <div className="account-details">
                <div className="account-avatar">{collegeName.trim().charAt(0).toUpperCase()}</div>
                <div><strong>{collegeName}</strong><span>{user?.email || "Administrator account"}</span></div>
              </div>
              <div className="account-role"><span className="account-status-dot"></span> Campus administrator</div>
              <button className="account-logout" type="button" role="menuitem" onClick={handleLogout}><LogOut size={17} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
      {newAlert && <div className="alert-toast" role="status">
        <button className="alert-toast-main" type="button" onClick={() => { setNewAlert(null); navigate("/alerts"); }}>
          <span className={`alert-toast-icon ${newAlert.type}`}><Bell size={17} /></span>
          <span className="alert-toast-copy"><strong>New campus alert</strong><span>{newAlert.title}</span><small>Click to view alerts</small></span>
        </button>
        <button className="alert-toast-close" type="button" aria-label="Dismiss alert notification" onClick={() => setNewAlert(null)}><X size={16} /></button>
      </div>}
    </header>
  );
}

export default Header;
