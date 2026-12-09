const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const http = require("http");
const path = require("path");
const WebSocket = require("ws");
const fetch = require("node-fetch");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 7842;
const HA_URL = process.env.HA_URL || "http://homeassistant.local:8123";
const HA_TOKEN = process.env.HA_TOKEN || "";
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || "5000");

// --- Middleware ---
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 60000, max: 300 }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, "../../dist")));

// --- HA API proxy helpers ---
async function haGet(path) {
  const res = await fetch(`${HA_URL}/api/${path}`, {
    headers: { Authorization: `Bearer ${HA_TOKEN}`, "Content-Type": "application/json" },
    timeout: 8000,
  });
  if (!res.ok) throw new Error(`HA API ${res.status}: ${path}`);
  return res.json();
}

// Sensor groups relevant to heat pump monitoring
const SENSOR_KEYS = {
  // Operational state
  status_code:        "sensor.ebusd_ha_daemon_hmu_rundatastatuscode",
  op_mode:            "sensor.heating_ebusd_ha_daemon_hmu_state_mode",
  // Flow temperatures
  flow_temp:          "sensor.ebusd_ha_daemon_hmu_status01_temp",
  return_temp:        "sensor.ebusd_ha_daemon_hmu_status01_temp_1",
  flow_temp_target:   "sensor.heating_ebusd_ha_daemon_hmu_state_targettemp",
  weighted_supply:    "sensor.ebusd_ha_daemon_hmu_supplytempweighted",
  flow_temp_live:     "sensor.ebusd_ha_daemon_hmu_flowtemp",
  // Outdoor unit
  outside_temp:       "sensor.ebusd_ha_daemon_broadcast_outsidetemp",
  air_inlet_temp:     "sensor.ebusd_ha_daemon_hmu_rundataairinlettemp",
  fan1_hours:         "sensor.ebusd_ha_daemon_hmu_runstatsfan1hours",
  fan2_hours:         "sensor.ebusd_ha_daemon_hmu_runstatsfan2hours",
  compressor_inlet:   "sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp",
  compressor_outlet:  "sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp",
  eev_outlet:         "sensor.ebusd_ha_daemon_hmu_rundataeevoutlettemp",
  high_pressure:      "sensor.ebusd_ha_daemon_hmu_rundatahighpressure",
  // Indoor unit
  hwc_storage_temp:   "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",
  hwc_desired:        "number.ebusd_ha_daemon_ctls2_hwctempdesired",
  circ_pump:          "sensor.ebusd_ha_daemon_hmu_statuscirpump",
  pump_state:         "sensor.ebusd_ha_daemon_hmu_status01_pumpstate",
  building_pump_pct:  "sensor.ebusd_ha_daemon_hmu_rundatabuildingcpumppower",
  // Power & energy
  yield_power:        "sensor.ebusd_ha_daemon_hmu_currentyieldpower",
  consumed_power:     "sensor.ebusd_ha_daemon_hmu_currentconsumedpower",
  power_hmu:          "sensor.ebusd_ha_daemon_hmu_powerconsumptionhmu",
  energy_integral:    "sensor.ebusd_ha_daemon_hmu_energyintegral",
  total_energy:       "sensor.ebusd_ha_daemon_hmu_totalenergyusage",
  yield_hc_today:     "sensor.ebusd_ha_daemon_hmu_yieldhcday",
  yield_hwc_today:    "sensor.ebusd_ha_daemon_hmu_yieldhwcday",
  yield_hc_month:     "sensor.ebusd_ha_daemon_hmu_yieldhcmonth",
  yield_hwc_month:    "sensor.ebusd_ha_daemon_hmu_yieldhwcmonth",
  yield_hc_total:     "sensor.ebusd_ha_daemon_hmu_yieldhc",
  yield_hwc_total:    "sensor.ebusd_ha_daemon_hmu_yieldhwc",
  electric_total:     "sensor.ebusd_ha_daemon_vwzio_statelectricenergysum",
  electric_hc:        "sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhc",
  electric_hwc:       "sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhwc",
  // Runtime stats
  compressor_hours:   "sensor.ebusd_ha_daemon_hmu_runstatscompressorhours",
  compressor_starts:  "sensor.ebusd_ha_daemon_hmu_runstatscompressorstarts",
  hmu_total_hours:    "sensor.ebusd_ha_daemon_hmu_runstatshmuhours",
  hc_hours:           "sensor.ebusd_ha_daemon_hmu_runstatshchours",
  hwc_hours:          "sensor.ebusd_ha_daemon_hmu_runstatshwchours",
  pump_hours:         "sensor.ebusd_ha_daemon_hmu_runstatsbuildingpumphours",
  // Controller
  hc_mode:            "select.ebusd_ha_daemon_ctls2_hc1status",
  hwc_mode:           "select.ebusd_ha_daemon_ctls2_hwcopmode",
  op_mode_ctrl:       "select.ebusd_ha_daemon_ctls2_z1opmode",
  heat_curve:         "number.ebusd_ha_daemon_ctls2_hc1heatcurve",
  // COP estimate (computed server-side)
  vwzio_flow:         "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp",
  vwzio_return:       "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_1",
};

// Cache
let cachedData = null;
let lastFetch = 0;
const CACHE_TTL = 4000;

async function fetchSensorData() {
  const now = Date.now();
  if (cachedData && now - lastFetch < CACHE_TTL) return cachedData;

  const allStates = await haGet("states");
  const stateMap = {};
  for (const s of allStates) stateMap[s.entity_id] = s;

  const data = { ts: now, sensors: {} };
  for (const [key, entityId] of Object.entries(SENSOR_KEYS)) {
    const s = stateMap[entityId];
    if (!s) continue;
    const v = parseFloat(s.state);
    data.sensors[key] = {
      value: isNaN(v) ? s.state : v,
      unit: s.attributes?.unit_of_measurement || "",
      last_changed: s.last_changed,
    };
  }

  // Compute COP if power data available
  const yielded = data.sensors.yield_power?.value;
  const consumed = data.sensors.consumed_power?.value;
  if (yielded != null && consumed != null && consumed > 0.001) {
    data.sensors.cop_live = { value: Math.round((yielded / consumed) * 10) / 10, unit: "" };
  }

  cachedData = data;
  lastFetch = now;
  return data;
}

// --- REST API ---
app.get("/api/sensors", async (req, res) => {
  try {
    res.json(await fetchSensorData());
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

app.get("/api/history/:entity", async (req, res) => {
  try {
    const { entity } = req.params;
    const hours = Math.min(parseInt(req.query.hours || "24"), 720);
    const start = new Date(Date.now() - hours * 3600000).toISOString();
    const path = `history/period/${start}?filter_entity_id=${encodeURIComponent(entity)}&minimal_response=true&no_attributes=true`;
    const data = await haGet(path);
    res.json(data?.[0] || []);
  } catch (e) {
    res.status(502).json({ error: e.message });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

// --- WebSocket live push ---
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: "/ws" });

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(msg); });
}

setInterval(async () => {
  try {
    const data = await fetchSensorData();
    if (wss.clients.size > 0) broadcast({ type: "sensors", ...data });
  } catch (e) {
    // ignore transient HA errors
  }
}, POLL_INTERVAL);

wss.on("connection", async (ws) => {
  try {
    ws.send(JSON.stringify({ type: "sensors", ...await fetchSensorData() }));
  } catch {}
});

// SPA fallback
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "../../dist/index.html")));

server.listen(PORT, () => console.log(`HeatPump Dashboard on :${PORT}`));
module.exports = { app, server };

