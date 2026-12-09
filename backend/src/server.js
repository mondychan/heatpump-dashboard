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

app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 60000, max: 300 }));
app.use(express.static(path.join(__dirname, "../../dist")));

async function haGet(apiPath) {
  const url = HA_URL + "/api/" + apiPath;
  const res = await fetch(url, {
    headers: { Authorization: "Bearer " + HA_TOKEN, "Content-Type": "application/json" },
    timeout: 8000,
  });
  if (!res.ok) throw new Error("HA API " + res.status + ": " + apiPath);
  return res.json();
}

const SENSOR_KEYS = {
  status_code:              "sensor.ebusd_ha_daemon_hmu_rundatastatuscode",
  op_mode:                  "sensor.heating_ebusd_ha_daemon_hmu_state_mode",
  flow_temp:                "sensor.ebusd_ha_daemon_hmu_status01_temp",
  return_temp:              "sensor.ebusd_ha_daemon_hmu_status01_temp_1",
  flow_temp_target:         "sensor.heating_ebusd_ha_daemon_hmu_state_targettemp",
  weighted_supply:          "sensor.ebusd_ha_daemon_hmu_supplytempweighted",
  flow_temp_live:           "sensor.ebusd_ha_daemon_hmu_rundataflowtemp",
  return_temp_live:         "sensor.ebusd_ha_daemon_hmu_rundatareturntemp",
  hc1_flow_desired:         "sensor.ebusd_ha_daemon_ctls2_hc1flowtempdesired",
  hc1_flow_actual:          "sensor.ebusd_ha_daemon_ctls2_hc1flowtemp",
  outside_temp:             "sensor.ebusd_ha_daemon_broadcast_outsidetemp",
  air_inlet_temp:           "sensor.ebusd_ha_daemon_hmu_rundataairinlettemp",
  fan1_hours:               "sensor.ebusd_ha_daemon_hmu_runstatsfan1hours",
  compressor_inlet:         "sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp",
  compressor_outlet:        "sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp",
  eev_outlet:               "sensor.ebusd_ha_daemon_hmu_rundataeevoutlettemp",
  high_pressure:            "sensor.ebusd_ha_daemon_hmu_rundatahighpressure",
  source_temp_out:          "sensor.ebusd_ha_daemon_hmu_rundatasourcetempoutput",
  compressor_speed:         "sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_speed",
  compressor_util:          "sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_utilization",
  compressor_running:       "sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_running",
  setpoint_flow:            "sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_flow",
  setpoint_return:          "sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_return",
  hwc_storage_temp:         "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",
  hwc_storage_ctls2:        "sensor.ebusd_ha_daemon_ctls2_hwcstoragetemp",
  hwc_desired:              "number.ebusd_ha_daemon_ctls2_hwctempdesired",
  circ_pump:                "sensor.ebusd_ha_daemon_hmu_statuscirpump",
  pump_state:               "sensor.heating_ebusd_ha_daemon_vwzio_status01_pumpstate",
  building_pump_pct:        "sensor.ebusd_ha_daemon_hmu_rundatabuildingcpumppower",
  building_flow_rate:       "sensor.ebusd_ha_daemon_hmu_buildingcircuitflow",
  building_pressure:        "sensor.ebusd_ha_daemon_hmu_flowpressure",
  source_pressure:          "sensor.ebusd_ha_daemon_hmu_sourcepressure",
  vwzio_flow:               "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp",
  vwzio_return:             "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_1",
  vwzio_outside:            "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_2",
  hwc_mode:                 "select.ebusd_ha_daemon_ctls2_hwcopmode",
  hc_status:                "select.ebusd_ha_daemon_ctls2_hc1status",
  hc1_pump_status:          "sensor.ebusd_ha_daemon_ctls2_hc1pumpstatus",
  yield_power:              "sensor.ebusd_ha_daemon_hmu_currentyieldpower",
  consumed_power:           "sensor.ebusd_ha_daemon_hmu_currentconsumedpower",
  power_hmu:                "sensor.ebusd_ha_daemon_hmu_powerconsumptionhmu",
  energy_integral:          "sensor.ebusd_ha_daemon_hmu_energyintegral",
  total_energy:             "sensor.ebusd_ha_daemon_hmu_totalenergyusage",
  yield_hc_today:           "sensor.ebusd_ha_daemon_hmu_yieldhcday",
  yield_hwc_today:          "sensor.ebusd_ha_daemon_hmu_yieldhwcday",
  yield_hc_month:           "sensor.ebusd_ha_daemon_hmu_yieldhcmonth",
  yield_hwc_month:          "sensor.ebusd_ha_daemon_hmu_yieldhwcmonth",
  yield_hc_total:           "sensor.ebusd_ha_daemon_hmu_yieldhc",
  yield_hwc_total:          "sensor.ebusd_ha_daemon_hmu_yieldhwc",
  yield_month_state:        "sensor.heating_ebusd_ha_daemon_hmu_state_energy_month",
  electric_total:           "sensor.ebusd_ha_daemon_vwzio_statelectricenergysum",
  electric_hc:              "sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhc",
  electric_hwc:             "sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhwc",
  compressor_hours:         "sensor.ebusd_ha_daemon_hmu_runstatscompressorhours",
  compressor_starts:        "sensor.ebusd_ha_daemon_hmu_runstatscompressorstarts",
  hmu_total_hours:          "sensor.ebusd_ha_daemon_hmu_runstatshmuhours",
  hc_hours:                 "sensor.ebusd_ha_daemon_hmu_runstatshchours",
  hwc_hours:                "sensor.ebusd_ha_daemon_hmu_runstatshwchours",
  pump_hours:               "sensor.ebusd_ha_daemon_hmu_runstatsbuildingpumphours",
  heat_curve:               "number.ebusd_ha_daemon_ctls2_hc1heatcurve",
  z1_op_mode:               "select.ebusd_ha_daemon_ctls2_z1opmode",
  hc1_max_flow:             "number.ebusd_ha_daemon_ctls2_hc1heatingflowtempmax",
  current_error:            "sensor.ebusd_ha_daemon_hmu_currenterror_error",
};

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
      unit: s.attributes ? (s.attributes.unit_of_measurement || "") : "",
      last_changed: s.last_changed,
    };
  }

  const yielded = data.sensors.yield_power ? data.sensors.yield_power.value : null;
  const consumed = data.sensors.consumed_power ? data.sensors.consumed_power.value : null;
  if (yielded != null && consumed != null && consumed > 0.05) {
    data.sensors.cop_live = { value: Math.round((yielded / consumed) * 10) / 10, unit: "" };
  }

  cachedData = data;
  lastFetch = now;
  return data;
}

app.get("/api/sensors", async (req, res) => {
  try { res.json(await fetchSensorData()); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

app.get("/api/history/:entity", async (req, res) => {
  try {
    const entity = req.params.entity;
    const hours = Math.min(parseInt(req.query.hours || "24"), 8760);
    const start = new Date(Date.now() - hours * 3600000).toISOString();
    const p = "history/period/" + start + "?filter_entity_id=" + encodeURIComponent(entity) + "&minimal_response=true&no_attributes=true";
    const histData = await haGet(p);
    res.json((histData && histData[0]) ? histData[0] : []);
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get("/api/health", function(_req, res) { res.json({ ok: true, ts: Date.now() }); });

const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: "/ws" });

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(function(c) { if (c.readyState === WebSocket.OPEN) c.send(msg); });
}

setInterval(async () => {
  try {
    const data = await fetchSensorData();
    if (wss.clients.size > 0) broadcast({ type: "sensors", ...data });
  } catch (e) {}
}, POLL_INTERVAL);

wss.on("connection", async function(ws) {
  try { ws.send(JSON.stringify({ type: "sensors", ...await fetchSensorData() })); } catch (e) {}
});

app.get("*", function(_req, res) { res.sendFile(path.join(__dirname, "../../dist/index.html")); });

server.listen(PORT, function() { console.log("HeatPump Dashboard on :" + PORT); });
module.exports = { app, server };