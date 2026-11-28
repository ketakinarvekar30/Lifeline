
import { useEffect, useMemo, useState } from "react";

import {
  Activity,
  Ambulance,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Gauge,
  LayoutDashboard,
  MapPin,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  Wrench,
  X,
  Zap,
  CircleHelp,
  Radio,
  Battery,
  Thermometer,
} from "lucide-react";

import MumbaiMap from "./MumbaiMap";
import Ambulance3D from "./Ambulance3D";
import "./App.css";

const API_URL = "https://lifeline-backend-9jre.onrender.com/api/ambulances";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Fleet Management", icon: Truck },
  { label: "Live Tracking", icon: MapPin },
  { label: "Predictive Maintenance", icon: Wrench },
];

const DEFAULT_SETTINGS = {
  refreshInterval: 5,
  alertNotifications: true,
  autoCenterMap: true,
};

function readStoredValue(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? { ...fallback, ...JSON.parse(stored) } : fallback;
  } catch (error) {
    console.error(`Could not load dashboard preference "${key}":`, error);
    return fallback;
  }
}

function getOperationalStatus(item) {
  const dispatchStatus = String(
    item.dispatch_status || item.dispatch?.status || ""
  ).toUpperCase();
  if (["ON_EMERGENCY", "EMERGENCY", "DISPATCHED"].includes(dispatchStatus)) {
    return "ON_EMERGENCY";
  }

  const status = String(item.lifeline_status || "UNKNOWN").toUpperCase();
  if (status !== "WARNING") return status;

  const health = Number(item.lifeline_health_score ?? 100);
  const engineTemperature = Number(item.engine?.engine_temp_c ?? 0);
  const brakeWear = Number(item.brakes?.brake_pad_wear_pct ?? 0);
  const alerts = Array.isArray(item.maintenance_alerts)
    ? item.maintenance_alerts.join(" ")
    : "";

  if (
    health <= 40 ||
    engineTemperature >= 100 ||
    brakeWear >= 80 ||
    /OVERHEAT|BRAKE FAILURE|CRITICAL/i.test(alerts)
  ) {
    return "MAINTENANCE";
  }

  return status;
}

function StatusBadge({ status }) {
  const className = String(status || "UNKNOWN")
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(" ", "-");
  const label = {
    HEALTHY: "Healthy",
    WARNING: "Warning",
    MAINTENANCE: "Maintenance",
    ON_EMERGENCY: "On Emergency",
  }[status] || status || "UNKNOWN";

  return (
    <span className={`status-badge ${className}`}>
      <span className="status-dot" />
      {label}
    </span>
  );
}

function StatCard({ title, value, unit, note, icon: Icon, color, trend }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span>{title}</span>
        <div className={`stat-icon ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <div className="stat-value">
        {value}
        <span>{unit}</span>
      </div>

      <div className="stat-card-bottom">
        <span className={`stat-trend ${trend}`}>
          {trend === "positive" ? (
            <CheckCircle2 size={14} />
          ) : (
            <Activity size={14} />
          )}
          {note}
        </span>
      </div>
    </article>
  );
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedAmbulance, setSelectedAmbulance] = useState("AMB-001");
  const [selectedZone, setSelectedZone] = useState("All Zones");
  const [profileOpen, setProfileOpen] = useState(false);
  const [settings, setSettings] = useState(() =>
    readStoredValue("lifeline.dashboard.settings", DEFAULT_SETTINGS)
  );
  const [operator, setOperator] = useState(() =>
    readStoredValue("lifeline.dashboard.operator", {
      name: "Fleet Operator",
      role: "Administrator",
    })
  );

  const [ambulances, setAmbulances] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Connecting");
  const [lastUpdated, setLastUpdated] = useState(null);

  // Fetch processed ambulance telemetry from the backend.
  useEffect(() => {
    let active = true;

    const fetchAmbulances = async () => {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error(`Backend returned ${response.status}`);
        }

        const result = await response.json();

        if (!active) return;

        const records = result.ambulances || [];

        const mappedAmbulances = records
          .map((item) => ({
            id: item.ambulance_id || item.asset_id,
            zone: item.location?.zone || "Unknown zone",

            latitude: item.location?.latitude ?? null,
            longitude: item.location?.longitude ?? null,

            status: getOperationalStatus(item),
            health: Number(item.lifeline_health_score ?? 0),

            engine: item.engine?.engine_temp_c ?? null,
            battery: item.electrical?.battery_voltage ?? null,
            fuel: item.fuel?.fuel_level_pct ?? null,
            oxygen: item.oxygen_system?.cylinder_level_pct ?? null,
            brakes: item.brakes?.brake_pad_wear_pct ?? null,
            tyres: item.tyres?.pressure_psi ?? null,

            maintenanceAlerts: Array.isArray(item.maintenance_alerts)
              ? item.maintenance_alerts
              : [],

            timestamp: item.timestamp,
          }))
          .filter((item) => item.id);

        setAmbulances(mappedAmbulances);
        setConnectionStatus("Connected");
        setLastUpdated(new Date());

        // Generate dashboard alerts from processed telemetry.
        const generatedAlerts = mappedAmbulances.flatMap((ambulance) =>
          ambulance.maintenanceAlerts.map((message, index) => ({
            id: `${ambulance.id}-${index}`,
            type:
              ambulance.status === "MAINTENANCE" ||
              message.includes("OVERHEATING") ||
              message.includes("BRAKE")
                ? "critical"
                : "warning",
            title: message,
            detail: `${ambulance.id} · ${ambulance.zone}`,
            time: ambulance.timestamp
              ? new Date(ambulance.timestamp).toLocaleTimeString()
              : "Recently",
            label:
              ambulance.status === "MAINTENANCE" ||
              message.includes("OVERHEATING") ||
              message.includes("BRAKE")
              ? "Critical"
              : "Warning",
          }))
        );

        setAlerts(generatedAlerts);

        // Select the first available ambulance if the selected one is absent.
        if (
          mappedAmbulances.length > 0 &&
          !mappedAmbulances.some(
            (item) => item.id === selectedAmbulance
          )
        ) {
          setSelectedAmbulance(mappedAmbulances[0].id);
        }
      } catch (error) {
        if (active) {
          setConnectionStatus("Disconnected");
          console.error("Dashboard connection error:", error);
        }
      }
    };

    fetchAmbulances();

    const interval = setInterval(
      fetchAmbulances,
      Math.max(5, Number(settings.refreshInterval) || 5) * 1000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [selectedAmbulance, settings.refreshInterval]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "lifeline.dashboard.settings",
        JSON.stringify(settings)
      );
    } catch (error) {
      console.error("Could not save dashboard settings:", error);
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "lifeline.dashboard.operator",
        JSON.stringify(operator)
      );
    } catch (error) {
      console.error("Could not save operator profile:", error);
    }
  }, [operator]);

  // Search and filter.
  const filteredAmbulances = useMemo(() => {
    return ambulances.filter((ambulance) => {
      const query = search.toLowerCase();

      const matchesSearch =
        ambulance.id.toLowerCase().includes(query) ||
        ambulance.zone.toLowerCase().includes(query);

      const matchesFilter = filter === "All" || ambulance.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [ambulances, search, filter]);

  // Selected ambulance.
  const selectedVehicle =
    ambulances.find((item) => item.id === selectedAmbulance) ||
    ambulances[0] ||
    {
      id: "Waiting for data",
      zone: "Waiting for telemetry",
      status: "CONNECTING",
      health: 0,
      engine: null,
      battery: null,
      fuel: null,
      oxygen: null,
      brakes: null,
      tyres: null,
      maintenanceAlerts: [],
    };

  // Dashboard statistics.
  const readyCount = ambulances.filter(
    (item) => item.status === "HEALTHY"
  ).length;

  const attentionCount = ambulances.filter(
    (item) => item.status !== "HEALTHY"
  ).length;

  const totalAmbulances = ambulances.length;

  const readinessPercentage =
    totalAmbulances > 0
      ? ((readyCount / totalAmbulances) * 100).toFixed(1)
      : "0.0";

  // Dynamic Mumbai zone information.
  const zones = [
    ...new Set(ambulances.map((item) => item.zone)),
  ].map((name) => {
    const vehicles = ambulances.filter(
      (item) => item.zone === name
    );

    return {
      name,
      total: vehicles.length,
      ready: vehicles.filter(
        (item) => item.status === "HEALTHY"
      ).length,
      attention: vehicles.filter(
        (item) => item.status !== "HEALTHY"
      ).length,
    };
  });

  const prioritizedVehicles = useMemo(() => {
    const priority = {
      ON_EMERGENCY: 0,
      MAINTENANCE: 1,
      WARNING: 2,
      HEALTHY: 3,
    };

    return [...ambulances].sort(
      (a, b) =>
        (priority[a.status] ?? 4) - (priority[b.status] ?? 4) ||
        a.health - b.health
    );
  }, [ambulances]);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Ambulance size={25} />
          </div>

          <div className="brand-text">
            <h1>Lifeline</h1>
            <span>EMERGENCY INTELLIGENCE</span>
          </div>

          <button
            className="close-sidebar"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="side-nav">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${
                activePage === label ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(label);
                closeSidebar();
              }}
            >
              <Icon size={19} />
              <span>{label}</span>

              {label === "Predictive Maintenance" && (
                <span className="nav-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-label zone-label">
          MUMBAI ZONES
        </div>

        <div className="zone-nav">
          {zones.map((zone) => (
            <button
              className={`zone-nav-item ${
                selectedZone === zone.name ? "active" : ""
              }`}
              key={zone.name}
              onClick={() => {
                setSelectedZone(zone.name);
                setActivePage("Live Tracking");
                closeSidebar();
              }}
            >
              <span className="zone-dot" />
              <span>{zone.name}</span>
              <span className="zone-count">{zone.total}</span>
            </button>
          ))}

          {zones.length === 0 && (
            <p className="empty-state">Waiting for zone data</p>
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-card-top">
              <span
                className={
                  connectionStatus === "Connected"
                    ? "online-dot"
                    : "zone-dot"
                }
              />
              <span>System environment</span>
            </div>

            <strong>{connectionStatus}</strong>

            <p>
              Receiving simulated ambulance telemetry through Kafka.
            </p>
          </div>

          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              closeSidebar();
            }}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <button
            className="profile"
            type="button"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((open) => !open)}
          >
            <div className="profile-avatar">
              {(operator.name || "Fleet Operator")
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div className="profile-info">
              <strong>{operator.name || "Fleet Operator"}</strong>
              <span>{operator.role}</span>
            </div>
            <ChevronDown size={17} />
          </button>

          {profileOpen && (
            <div className="profile-menu">
              <label>
                Operator name
                <input
                  value={operator.name}
                  onChange={(event) =>
                    setOperator((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Role
                <select
                  value={operator.role}
                  onChange={(event) =>
                    setOperator((current) => ({
                      ...current,
                      role: event.target.value,
                    }))
                  }
                >
                  <option>Administrator</option>
                  <option>Fleet Operator</option>
                  <option>Dispatcher</option>
                  <option>Maintenance Manager</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => {
                  setActivePage("Settings");
                  setProfileOpen(false);
                  closeSidebar();
                }}
              >
                Open settings
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span>{" "}
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="demo-indicator">
              <span />
              KAFKA TELEMETRY
            </div>

            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => setActivePage("Predictive Maintenance")}
            >
              <Bell size={19} />
              {settings.alertNotifications && alerts.length > 0 && <i />}
            </button>

            <div className="topbar-date">
              <CalendarDays size={16} />
              {new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
          </div>
        </header>

        <div className="page-content">
          {/* WELCOME */}
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <span />
                MUMBAI EMERGENCY RESPONSE NETWORK
              </div>

              <h2>{{
                Overview: "Emergency Response Intelligence",
                "Fleet Management": "Ambulance Fleet",
                "Live Tracking": "Live Fleet Tracking",
                "Predictive Maintenance": "Predictive Maintenance",
                Settings: "Dashboard Settings",
              }[activePage] || activePage}</h2>

              <p>{{
                Overview: "Intelligent ambulance tracking, fleet health and predictive emergency response.",
                "Fleet Management": "Search the fleet, filter by condition and inspect any ambulance.",
                "Live Tracking": "Follow ambulance locations across Mumbai and filter by zone or status.",
                "Predictive Maintenance": "Prioritize fleet inspections using current health and diagnostic alerts.",
                Settings: "Configure dashboard refresh, map behavior and alert preferences.",
              }[activePage] || ""}</p>
            </div>

            <div className="welcome-actions">
              <div className="network-status">
                <span
                  className={
                    connectionStatus === "Connected"
                      ? "online-dot"
                      : "zone-dot"
                  }
                />
                {connectionStatus}
              </div>

              <button className="date-button">
                <Radio size={16} />
                {lastUpdated
                  ? `Updated ${lastUpdated.toLocaleTimeString()}`
                  : "Waiting for data"}
                <ChevronDown size={15} />
              </button>
            </div>
          </section>

          {/* STATISTICS */}
          {activePage === "Overview" && <section className="stats-grid">
            <StatCard
              title="Total Ambulances"
              value={totalAmbulances}
              unit="vehicles"
              note="Live Kafka records"
              icon={Ambulance}
              color="blue"
              trend="neutral"
            />

            <StatCard
              title="Healthy Fleet"
              value={readyCount}
              unit="vehicles"
              note={`${readinessPercentage}% of fleet`}
              icon={CheckCircle2}
              color="green"
              trend="positive"
            />

            <StatCard
              title="Under Attention"
              value={attentionCount}
              unit="vehicles"
              note="Requires inspection"
              icon={AlertTriangle}
              color="orange"
              trend="warning"
            />

            <StatCard
              title="Active Alerts"
              value={alerts.length}
              unit="alerts"
              note="From processed telemetry"
              icon={Zap}
              color="purple"
              trend="neutral"
            />
          </section>}

          {/* OPERATIONS */}
          {(activePage === "Overview" || activePage === "Live Tracking") && <section className={`operations-grid ${activePage === "Live Tracking" ? "tracking-grid" : ""}`}>
            <article className="panel map-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">
                    FLEET OPERATIONS
                  </span>
                  <h3>Fleet Map</h3>
                  <p>
                    Mumbai ambulance fleet overview
                  </p>
                </div>

                <span className="map-mode-label">
                  <Radio size={14} />
                  TELEMETRY
                </span>
              </div>

              <MumbaiMap
                ambulances={ambulances}
                selectedZone={selectedZone}
                onZoneChange={setSelectedZone}
                autoCenter={settings.autoCenterMap}
              />

              <div className="map-panel-footer">
                <span>
                  <i className="legend-ready" /> Healthy
                </span>
                <span>
                  <i className="legend-warning" /> Warning
                </span>
                <span>
                  <i className="legend-maintenance" /> Maintenance
                </span>
                <span>
                  <i className="legend-emergency" /> Emergency
                </span>
                <span className="map-footer-count">
                  {totalAmbulances} vehicles received
                </span>
              </div>
            </article>

            {/* ALERTS */}
            {activePage === "Overview" && <>
            <article className="panel alerts-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">
                    SYSTEM NOTIFICATIONS
                  </span>
                  <h3>Priority Alerts</h3>
                  <p>
                    Alerts generated from ambulance telemetry
                  </p>
                </div>

                <span className="alert-count">
                  {String(alerts.length).padStart(2, "0")}
                </span>
              </div>

              <div className="alert-list">
                {alerts.length > 0 ? (
                  alerts.slice(0, 6).map((alert) => (
                    <div className="alert-item" key={alert.id}>
                      <div className={`alert-icon ${alert.type}`}>
                        {alert.type === "critical" ? (
                          <AlertTriangle size={18} />
                        ) : (
                          <Battery size={18} />
                        )}
                      </div>

                      <div className="alert-content">
                        <div className="alert-title-row">
                          <strong>{alert.title}</strong>
                          <span
                            className={`alert-label ${alert.type}`}
                          >
                            {alert.label}
                          </span>
                        </div>

                        <span>{alert.detail}</span>

                        <small>
                          <Clock3 size={12} />
                          {alert.time}
                        </small>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state">
                    No active maintenance alerts.
                  </div>
                )}
              </div>

              <button
                className="view-all-button"
                onClick={() =>
                  setActivePage("Predictive Maintenance")
                }
              >
                View all maintenance alerts
                <ArrowUpRight size={15} />
              </button>
            </article>
            </>}
          </section>}

          {/* 3D VEHICLE */}
          {(activePage === "Overview" || activePage === "Fleet Management") && <section className="panel vehicle-panel">
            <div className="panel-heading vehicle-panel-heading">
              <div>
                <span className="panel-kicker">
                  INTERACTIVE VEHICLE MODEL
                </span>
                <h3>3D Ambulance Digital Twin</h3>
                <p>
                  Vehicle model with live telemetry indicators
                </p>
              </div>

              <div className="vehicle-selector">
                <label htmlFor="vehicle-select">
                  SELECT VEHICLE
                </label>

                <select
                  id="vehicle-select"
                  value={
                    ambulances.some(
                      (item) => item.id === selectedAmbulance
                    )
                      ? selectedAmbulance
                      : ambulances[0]?.id || ""
                  }
                  onChange={(event) =>
                    setSelectedAmbulance(event.target.value)
                  }
                >
                  {ambulances.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="vehicle-content">
              <div className="vehicle-model">
                <div className="model-top-label">
                  <span className="model-live-dot" />
                  INTERACTIVE 3D MODEL
                </div>

                <Ambulance3D />

                <div className="model-instruction">
                  Drag to rotate · Scroll to zoom
                </div>
              </div>

              <div className="vehicle-details">
                <div className="vehicle-name-row">
                  <div>
                    <span className="panel-kicker">
                      VEHICLE IDENTIFICATION
                    </span>

                    <h3>{selectedVehicle.id}</h3>

                    <p>{selectedVehicle.zone}</p>
                  </div>

                  <StatusBadge status={selectedVehicle.status} />
                </div>

                <div className="vehicle-health-score">
                  <div>
                    <span>Overall vehicle health</span>
                    <strong>{selectedVehicle.health}%</strong>
                  </div>

                  <div className="health-track large">
                    <span
                      className={
                        selectedVehicle.health < 70
                          ? "health-low"
                          : ""
                      }
                      style={{
                        width: `${selectedVehicle.health}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="component-grid">
                  <div className="component-card">
                    <Battery size={17} />
                    <span>Battery Voltage</span>
                    <strong>
                      {selectedVehicle.battery ?? "—"} V
                    </strong>
                  </div>

                  <div className="component-card">
                    <Thermometer size={17} />
                    <span>Engine Temperature</span>
                    <strong>
                      {selectedVehicle.engine ?? "—"} °C
                    </strong>
                  </div>

                  <div className="component-card">
                    <Activity size={17} />
                    <span>Fuel Level</span>
                    <strong>
                      {selectedVehicle.fuel ?? "—"}%
                    </strong>
                  </div>

                  <div className="component-card">
                    <Gauge size={17} />
                    <span>Oxygen Level</span>
                    <strong>
                      {selectedVehicle.oxygen ?? "—"}%
                    </strong>
                  </div>

                  <div className="component-card">
                    <Wrench size={17} />
                    <span>Brake Wear</span>
                    <strong>
                      {selectedVehicle.brakes ?? "—"}%
                    </strong>
                  </div>

                  <div className="component-card">
                    <Activity size={17} />
                    <span>Tyre Pressure</span>
                    <strong>
                      {selectedVehicle.tyres ?? "—"} PSI
                    </strong>
                  </div>
                </div>

                <div className="vehicle-note">
                  <CircleHelp size={16} />
                  <span>
                    Telemetry values are generated by synthetic
                    simulation and are not physical sensor readings.
                  </span>
                </div>
              </div>
            </div>
          </section>}

          {/* AMBULANCE FLEET */}
          {(activePage === "Overview" || activePage === "Fleet Management") && <section className="panel fleet-panel">
            <div className="panel-heading fleet-heading">
              <div>
                <span className="panel-kicker">
                  VEHICLE DIRECTORY
                </span>
                <h3>Ambulance Fleet</h3>
                <p>
                  Live processed ambulance records from Kafka
                </p>
              </div>

              <div className="fleet-actions">
                <div className="search-box">
                  <Search size={16} />

                  <input
                    type="text"
                    placeholder="Search vehicle or zone"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                  />

                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <select
                  value={filter}
                  onChange={(event) =>
                    setFilter(event.target.value)
                  }
                  aria-label="Filter by status"
                >
                  <option value="All">All statuses</option>
                  <option value="HEALTHY">Healthy</option>
                  <option value="WARNING">Warning</option>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="ON_EMERGENCY">On Emergency</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>VEHICLE ID</th>
                    <th>ZONE</th>
                    <th>STATUS</th>
                    <th>HEALTH SCORE</th>
                    <th>FUEL</th>
                    <th>ENGINE TEMP</th>
                    <th>DETAILS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAmbulances.map((ambulance) => (
                    <tr key={ambulance.id}>
                      <td>
                        <strong className="ambulance-id">
                          {ambulance.id}
                        </strong>
                      </td>

                      <td>{ambulance.zone}</td>

                      <td>
                        <StatusBadge status={ambulance.status} />
                      </td>

                      <td>
                        <div className="health-cell">
                          <div className="health-track">
                            <span
                              className={
                                ambulance.health < 70
                                  ? "health-low"
                                  : ""
                              }
                              style={{
                                width: `${ambulance.health}%`,
                              }}
                            />
                          </div>

                          <strong>{ambulance.health}%</strong>
                        </div>
                      </td>

                      <td>{ambulance.fuel ?? "—"}%</td>

                      <td>{ambulance.engine ?? "—"} °C</td>

                      <td>
                        <button
                          className="table-action"
                          onClick={() =>
                            setSelectedAmbulance(ambulance.id)
                          }
                        >
                          Inspect
                          <ArrowUpRight size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredAmbulances.length === 0 && (
                    <tr>
                      <td colSpan="7" className="empty-state">
                        {connectionStatus === "Connected"
                          ? "No vehicles match your search."
                          : "Waiting for backend telemetry..."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>
                Showing {filteredAmbulances.length} of{" "}
                {ambulances.length} vehicles
              </span>

              <span>
                {connectionStatus === "Connected"
                  ? "Kafka telemetry connected"
                  : "Waiting for connection"}
              </span>
            </div>
          </section>}

          {activePage === "Predictive Maintenance" && (
            <section className="predictive-grid">
              <article className="panel predictive-panel">
                <div className="panel-heading">
                  <div>
                    <span className="panel-kicker">
                      TELEMETRY-BASED PRIORITY
                    </span>
                    <h3>Fleet health assessment</h3>
                    <p>
                      Vehicles ordered by current condition and health score
                    </p>
                  </div>
                  <Wrench size={21} className="heading-icon" />
                </div>

                <div className="predictive-list">
                  {prioritizedVehicles.map((ambulance) => (
                    <article className="predictive-vehicle" key={ambulance.id}>
                      <div className="predictive-vehicle-main">
                        <div>
                          <strong>{ambulance.id}</strong>
                          <span>{ambulance.zone}</span>
                        </div>
                        <StatusBadge status={ambulance.status} />
                      </div>

                      <div className="predictive-health">
                        <span>Health {ambulance.health}%</span>
                        <div className="health-track">
                          <span
                            className={ambulance.health < 70 ? "health-low" : ""}
                            style={{ width: `${ambulance.health}%` }}
                          />
                        </div>
                      </div>

                      <p>
                        {ambulance.maintenanceAlerts.length > 0
                          ? ambulance.maintenanceAlerts.join(" · ")
                          : "No active maintenance alert from current telemetry."}
                      </p>

                      <button
                        className="table-action"
                        type="button"
                        onClick={() => {
                          setSelectedAmbulance(ambulance.id);
                          setActivePage("Fleet Management");
                        }}
                      >
                        Inspect vehicle
                        <ArrowUpRight size={13} />
                      </button>
                    </article>
                  ))}

                  {prioritizedVehicles.length === 0 && (
                    <div className="empty-state">
                      {connectionStatus === "Connected"
                        ? "No ambulance telemetry is available."
                        : "Waiting for backend telemetry..."}
                    </div>
                  )}
                </div>

                <div className="vehicle-note">
                  <CircleHelp size={16} />
                  <span>
                    Priorities are based on current simulated telemetry, not
                    guaranteed failure predictions.
                  </span>
                </div>
              </article>

              <article className="panel predictive-panel">
                <div className="panel-heading">
                  <div>
                    <span className="panel-kicker">MAINTENANCE QUEUE</span>
                    <h3>All maintenance alerts</h3>
                    <p>{alerts.length} alerts from current fleet telemetry</p>
                  </div>
                  <span className="alert-count">
                    {String(alerts.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="predictive-alert-list">
                  {alerts.length > 0 ? (
                    alerts.map((alert) => (
                      <div className="alert-item" key={alert.id}>
                        <div className={`alert-icon ${alert.type}`}>
                          {alert.type === "critical" ? (
                            <AlertTriangle size={18} />
                          ) : (
                            <Battery size={18} />
                          )}
                        </div>
                        <div className="alert-content">
                          <div className="alert-title-row">
                            <strong>{alert.title}</strong>
                            <span className={`alert-label ${alert.type}`}>
                              {alert.label}
                            </span>
                          </div>
                          <span>{alert.detail}</span>
                          <small>
                            <Clock3 size={12} />
                            {alert.time}
                          </small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state">
                      No active maintenance alerts.
                    </div>
                  )}
                </div>
              </article>
            </section>
          )}

          {activePage === "Settings" && (
            <section className="panel settings-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">PREFERENCES</span>
                  <h3>Dashboard settings</h3>
                  <p>
                    Preferences are saved in this browser on this device.
                  </p>
                </div>
                <Settings size={21} className="heading-icon" />
              </div>

              <div className="settings-list">
                <label className="setting-row" htmlFor="refresh-interval">
                  <span>
                    <strong>Telemetry refresh interval</strong>
                    <small>How often the dashboard requests fleet updates.</small>
                  </span>
                  <select
                    id="refresh-interval"
                    value={settings.refreshInterval}
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        refreshInterval: Number(event.target.value),
                      }))
                    }
                  >
                    <option value={5}>Every 5 seconds</option>
                    <option value={10}>Every 10 seconds</option>
                    <option value={15}>Every 15 seconds</option>
                    <option value={30}>Every 30 seconds</option>
                  </select>
                </label>

                <div className="setting-row">
                  <span>
                    <strong>Alert notifications</strong>
                    <small>Show the notification indicator for active alerts.</small>
                  </span>
                  <button
                    className={`setting-toggle ${
                      settings.alertNotifications ? "enabled" : ""
                    }`}
                    type="button"
                    role="switch"
                    aria-checked={settings.alertNotifications}
                    onClick={() =>
                      setSettings((current) => ({
                        ...current,
                        alertNotifications: !current.alertNotifications,
                      }))
                    }
                  >
                    <span />
                    {settings.alertNotifications ? "On" : "Off"}
                  </button>
                </div>

                <div className="setting-row">
                  <span>
                    <strong>Auto-center map</strong>
                    <small>
                      Reframe the map when a location is selected or telemetry
                      coordinates change.
                    </small>
                  </span>
                  <button
                    className={`setting-toggle ${
                      settings.autoCenterMap ? "enabled" : ""
                    }`}
                    type="button"
                    role="switch"
                    aria-checked={settings.autoCenterMap}
                    onClick={() =>
                      setSettings((current) => ({
                        ...current,
                        autoCenterMap: !current.autoCenterMap,
                      }))
                    }
                  >
                    <span />
                    {settings.autoCenterMap ? "On" : "Off"}
                  </button>
                </div>
              </div>

              <div className="settings-footer">
                <span>Backend connection: {connectionStatus}</span>
                <button
                  type="button"
                  className="table-action"
                  onClick={() => setSettings(DEFAULT_SETTINGS)}
                >
                  Restore defaults
                </button>
              </div>
            </section>
          )}

          {/* ANALYTICS */}
          {activePage === "Overview" && <section className="analytics-grid">
            <article className="panel zone-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">
                    GEOGRAPHICAL COVERAGE
                  </span>
                  <h3>Zone Readiness</h3>
                  <p>
                    Healthy vehicles in each Mumbai zone
                  </p>
                </div>

                <ShieldCheck
                  size={21}
                  className="heading-icon"
                />
              </div>

              <div className="zone-list">
                {zones.map((zone) => (
                  <div className="zone-row" key={zone.name}>
                    <span>{zone.name}</span>

                    <div className="zone-progress">
                      <span
                        style={{
                          width: `${
                            zone.total > 0
                              ? (zone.ready / zone.total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <strong>
                      {zone.ready}/{zone.total}
                    </strong>
                  </div>
                ))}

                {zones.length === 0 && (
                  <div className="empty-state">
                    Waiting for zone telemetry.
                  </div>
                )}
              </div>
            </article>

            <article className="panel intelligence-panel">
              <div className="intelligence-icon">
                <Gauge size={23} />
              </div>

              <div className="intelligence-content">
                <span className="panel-kicker">
                  LIFELINE INTELLIGENCE
                </span>

                <h3>Predict before failure.</h3>

                <p>
                  Ambulance telemetry is processed to calculate
                  vehicle health scores, identify abnormal
                  conditions and generate maintenance alerts.
                </p>

                <button
                  className="intelligence-link"
                  onClick={() =>
                    setActivePage("Predictive Maintenance")
                  }
                >
                  Explore predictive maintenance
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          </section>}

          {/* FOOTER */}
          <footer className="page-footer">
            <span>
              © 2026 Lifeline · Intelligent Ambulance Fleet Management
            </span>

            <span>
              <span
                className={
                  connectionStatus === "Connected"
                    ? "online-dot"
                    : "zone-dot"
                }
              />
              Backend: {connectionStatus}
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
