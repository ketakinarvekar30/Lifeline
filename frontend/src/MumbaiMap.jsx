
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  ZoomControl,
  Tooltip,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./MumbaiMap.css";

const statusConfig = {
  HEALTHY: { label: "Healthy", color: "#20a681", className: "ready" },
  WARNING: { label: "Warning", color: "#e4a044", className: "risky" },
  MAINTENANCE: { label: "Maintenance", color: "#df7770", className: "maintenance" },
  ON_EMERGENCY: { label: "Emergency", color: "#5685e8", className: "emergency" },
};

const filters = [
  { label: "All units", value: "All" },
  { label: "Healthy", value: "HEALTHY" },
  { label: "Warning", value: "WARNING" },
  { label: "Maintenance", value: "MAINTENANCE" },
  { label: "Emergency", value: "ON_EMERGENCY" },
];

function normalizeAmbulances(ambulances) {
  return (Array.isArray(ambulances) ? ambulances : [])
    .map((ambulance) => {
      const latitude = Number(
        ambulance.latitude ?? ambulance.location?.latitude
      );

      const longitude = Number(
        ambulance.longitude ?? ambulance.location?.longitude
      );

      return {
        ...ambulance,
        id: ambulance.id || ambulance.ambulance_id,
        zone:
          ambulance.zone ||
          ambulance.location?.zone ||
          "Mumbai",
        location:
          ambulance.locationName ||
          ambulance.location_name ||
          ambulance.zone ||
          ambulance.location?.zone ||
          "Mumbai",
        latitude,
        longitude,
        health: Number(ambulance.health ?? ambulance.lifeline_health_score ?? 0),
        status: ambulance.status || "UNKNOWN",
      };
    })
    .filter(
      (ambulance) =>
        ambulance.id &&
        Number.isFinite(ambulance.latitude) &&
        Number.isFinite(ambulance.longitude) &&
        ambulance.latitude !== 0 &&
        ambulance.longitude !== 0
    );
}

function getVisibleAmbulances(ambulances, filter) {
  if (filter === "All") return ambulances;

  return ambulances.filter(
    (ambulance) => ambulance.status === filter
  );
}

function MapViewport({ ambulances, selectedZone, autoCenter }) {
  const map = useMap();
  const positions = JSON.stringify(
    ambulances
      .filter(
        (ambulance) =>
          selectedZone === "All Zones" || ambulance.zone === selectedZone
      )
      .map((ambulance) => [ambulance.latitude, ambulance.longitude])
  );

  useEffect(() => {
    if (!autoCenter) return;

    const inZone = JSON.parse(positions);

    if (inZone.length === 0) {
      map.flyTo([19.076, 72.8777], 11, { duration: 0.6 });
      return;
    }

    if (inZone.length === 1) {
      map.flyTo(inZone[0], 13, { duration: 0.6 });
      return;
    }

    map.flyToBounds(inZone, {
      padding: [36, 36],
      maxZoom: selectedZone === "All Zones" ? 12 : 13,
      duration: 0.6,
    });
  }, [autoCenter, map, positions, selectedZone]);

  return null;
}

function AmbulancePopup({ ambulance }) {
  const config = statusConfig[ambulance.status] || statusConfig.WARNING;

  return (
    <div className="ambulance-popup">
      <div className="popup-heading">
        <div className="popup-vehicle-icon">+</div>

        <div>
          <strong>{ambulance.id}</strong>
          <span>{ambulance.location}</span>
        </div>
      </div>

      <div className="popup-zone">{ambulance.zone}</div>

      <div className={`popup-status ${config.className}`}>
        <span />
        {config.label}
      </div>

      <div className="popup-health">
        <div>
          <span>Vehicle health</span>
          <strong>{ambulance.health.toFixed(1)}%</strong>
        </div>

        <div className="popup-health-track">
          <span
            style={{
              width: `${Math.max(0, Math.min(100, ambulance.health))}%`,
              background: config.color,
            }}
          />
        </div>
      </div>

      <div className="popup-zone">
        Engine: {ambulance.engine ?? "N/A"}°C
      </div>

      <div className="popup-zone">
        Fuel: {ambulance.fuel ?? "N/A"}%
      </div>

      <small className="popup-disclaimer">
        Simulated telemetry · Live pipeline
      </small>
    </div>
  );
}

function MumbaiMap({
  ambulances = [],
  selectedZone = "All Zones",
  onZoneChange,
  autoCenter = true,
}) {
  const [activeFilter, setActiveFilter] = useState("All");

  const normalizedAmbulances = useMemo(
    () => normalizeAmbulances(ambulances),
    [ambulances]
  );

  const visibleAmbulances = useMemo(
    () => {
      const zoneAmbulances =
        selectedZone === "All Zones"
          ? normalizedAmbulances
          : normalizedAmbulances.filter(
              (ambulance) => ambulance.zone === selectedZone
            );

      return getVisibleAmbulances(zoneAmbulances, activeFilter);
    },
    [normalizedAmbulances, activeFilter, selectedZone]
  );
  const zones = useMemo(
    () => [...new Set(normalizedAmbulances.map((ambulance) => ambulance.zone))].sort(),
    [normalizedAmbulances]
  );

  return (
    <div className="real-map-container mumbai-map-wrapper">
      <MapContainer
        center={[19.0760, 72.8777]}
        zoom={11}
        minZoom={9}
        maxZoom={17}
        scrollWheelZoom={true}
        zoomControl={false}
        className="mumbai-leaflet-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ZoomControl position="bottomright" />
        <MapViewport
          ambulances={normalizedAmbulances}
          selectedZone={selectedZone}
          autoCenter={autoCenter}
        />

        {visibleAmbulances.map((ambulance) => {
          const config =
            statusConfig[ambulance.status] || statusConfig.WARNING;

          return (
            <CircleMarker
              key={ambulance.id}
              center={[
                ambulance.latitude,
                ambulance.longitude,
              ]}
              radius={ambulance.status === "ON_EMERGENCY" ? 10 : 8}
              pathOptions={{
                color: "#ffffff",
                weight: 3,
                fillColor: config.color,
                fillOpacity: 1,
                className: `ambulance-marker marker-${config.className}`,
              }}
            >
              <Tooltip direction="top" offset={[0, -8]}>
                <strong>{ambulance.id}</strong>
                {" · "}
                {ambulance.zone}
              </Tooltip>

              <Popup>
                <AmbulancePopup ambulance={ambulance} />
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <div className="map-overlay-label">
        <span className="map-live-dot" />
        MUMBAI FLEET LOCATIONS
      </div>

      <div className="map-filter-controls">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={
              activeFilter === filter.value ? "active" : ""
            }
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <label className="map-location-control">
        <span>Location</span>
        <select
          value={selectedZone}
          onChange={(event) => onZoneChange?.(event.target.value)}
          aria-label="Show ambulances by location"
        >
          <option value="All Zones">All Mumbai zones</option>
          {zones.map((zone) => (
            <option key={zone} value={zone}>{zone}</option>
          ))}
        </select>
      </label>

      <div className="map-data-count">
        Showing {visibleAmbulances.length} /{" "}
        {normalizedAmbulances.length} ambulances
      </div>
    </div>
  );
}

export default MumbaiMap;
