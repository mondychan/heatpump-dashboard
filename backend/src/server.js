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
app.use(rateLimit({ windowMs: 60000, max: 600 }));
app.use(express.static(path.join(__dirname, "../../dist")));

async function haGet(apiPath) {
  const url = HA_URL + "/api/" + apiPath;
  const res = await fetch(url, {
    headers: { Authorization: "Bearer " + HA_TOKEN, "Content-Type": "application/json" },
    timeout: 10000,
  });
  if (!res.ok) throw new Error("HA API " + res.status + ": " + apiPath);
  return res.json();
}

// All sensor entity IDs — keyed by logical name used in the frontend
const SENSOR_MAP = {
  op_mode:"sensor.heating_ebusd_ha_daemon_hmu_state_mode",
  status_code:"sensor.ebusd_ha_daemon_hmu_rundatastatuscode",
  status_flags:"sensor.heating_ebusd_ha_daemon_hmu_state_flags",
  signal:"binary_sensor.ebusd_ha_daemon_global_signal",
  running:"binary_sensor.ebusd_ha_daemon_global_running",
  stav_systemu:"sensor.protherm_stav_systemu",
  stav_topeni:"sensor.protherm_stav_topeni_text",
  outside_temp:"sensor.ebusd_ha_daemon_broadcast_outsidetemp",
  outside_temp_avg:"sensor.ebusd_ha_daemon_ctls2_outsidetempavg",
  air_inlet_temp:"sensor.ebusd_ha_daemon_hmu_rundataairinlettemp",
  compressor_inlet:"sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp",
  compressor_outlet:"sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp",
  eev_outlet:"sensor.ebusd_ha_daemon_hmu_rundataeevoutlettemp",
  high_pressure:"sensor.ebusd_ha_daemon_hmu_rundatahighpressure",
  source_temp_out:"sensor.ebusd_ha_daemon_hmu_rundatasourcetempoutput",
  compressor_speed:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_speed",
  compressor_util:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_utilization",
  compressor_running:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_running",
  fan1_hours:"sensor.ebusd_ha_daemon_hmu_runstatsfan1hours",
  fan1_starts:"sensor.ebusd_ha_daemon_hmu_runstatsfan1starts",
  valve4port_hours:"sensor.ebusd_ha_daemon_hmu_runstats4portvalvehours",
  pump_circuit_starts:"sensor.ebusd_ha_daemon_hmu_runstatsbuildingcpumpstarts",
  flow_temp:"sensor.ebusd_ha_daemon_hmu_status01_temp",
  return_temp:"sensor.ebusd_ha_daemon_hmu_status01_temp_1",
  flow_temp_live:"sensor.ebusd_ha_daemon_hmu_flowtemp",
  return_temp_live:"sensor.ebusd_ha_daemon_hmu_flowtemp",
  weighted_supply:"sensor.ebusd_ha_daemon_hmu_supplytempweighted",
  flow_temp_target:"sensor.heating_ebusd_ha_daemon_hmu_state_targettemp",
  building_pump_pct:"sensor.ebusd_ha_daemon_hmu_rundatabuildingcpumppower",
  building_flow_rate:"sensor.ebusd_ha_daemon_hmu_buildingcircuitflow",
  building_pressure:"sensor.ebusd_ha_daemon_hmu_flowpressure",
  source_pressure:"sensor.ebusd_ha_daemon_hmu_sourcepressure",
  circ_pump:"sensor.ebusd_ha_daemon_hmu_statuscirpump",
  pump_state:"sensor.ebusd_ha_daemon_hmu_status01_pumpstate",
  hmu_s02_temp:"sensor.ebusd_ha_daemon_hmu_status02_temp",
  hmu_s02_temp1:"sensor.ebusd_ha_daemon_hmu_status02_temp_1",
  status16:"sensor.ebusd_ha_daemon_hmu_status16",
  hc_mode:"sensor.ebusd_ha_daemon_hmu_setmode_hcmode",
  setpoint_flow:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_flow",
  setpoint_return:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_return",
  setpoint_2:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_2",
  setpoint_3:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_3",
  energy_integral:"sensor.ebusd_ha_daemon_hmu_energyintegral",
  hmu_self_power:"sensor.ebusd_ha_daemon_hmu_powerconsumptionhmu",
  vwzio_flow:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp",
  vwzio_return:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_1",
  vwzio_outside:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_2",
  vwzio_dhw:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",
  vwzio_pump:"sensor.heating_ebusd_ha_daemon_vwzio_status01_pumpstate",
  ctls_status_mode:"sensor.heating_ebusd_ha_daemon_vwzio_ctlsstatus_mode",
  ctls_status_value:"sensor.heating_ebusd_ha_daemon_vwzio_ctlsstatus_value",
  yield_power:"sensor.ebusd_ha_daemon_hmu_currentyieldpower",
  consumed_power:"sensor.ebusd_ha_daemon_hmu_currentconsumedpower",
  yield_hc_today:"sensor.ebusd_ha_daemon_hmu_yieldhcday",
  yield_hwc_today:"sensor.ebusd_ha_daemon_hmu_yieldhwcday",
  yield_hc_month:"sensor.ebusd_ha_daemon_hmu_yieldhcmonth",
  yield_hwc_month:"sensor.ebusd_ha_daemon_hmu_yieldhwcmonth",
  yield_hc_total:"sensor.ebusd_ha_daemon_hmu_yieldhc",
  yield_hwc_total:"sensor.ebusd_ha_daemon_hmu_yieldhwc",
  yield_cool_today:"sensor.ebusd_ha_daemon_hmu_yieldcoolday",
  yield_cool_month:"sensor.ebusd_ha_daemon_hmu_yieldcoolingmonth",
  electric_total:"sensor.ebusd_ha_daemon_vwzio_statelectricenergysum",
  electric_hc:"sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhc",
  electric_hwc:"sensor.ebusd_ha_daemon_vwzio_statelectricenergysumhwc",
  electric_cool:"sensor.ebusd_ha_daemon_vwzio_statelectricenergysumcool",
  month_energy_state:"sensor.heating_ebusd_ha_daemon_hmu_state_energy_month",
  compressor_hours:"sensor.ebusd_ha_daemon_hmu_runstatscompressorhours",
  compressor_starts:"sensor.ebusd_ha_daemon_hmu_runstatscompressorstarts",
  hmu_total_hours:"sensor.ebusd_ha_daemon_hmu_runstatshmuhours",
  hc_hours:"sensor.ebusd_ha_daemon_hmu_runstatshchours",
  hwc_hours:"sensor.ebusd_ha_daemon_hmu_runstatshwchours",
  pump_hours:"sensor.ebusd_ha_daemon_hmu_runstatsbuildingpumphours",
  hwc_storage_temp:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",
  hwc_storage_ctls2:"sensor.ebusd_ha_daemon_ctls2_hwcstoragetemp",
  hwc_desired:"number.ebusd_ha_daemon_ctls2_hwctempdesired",
  hwc_flow_temp:"sensor.ebusd_ha_daemon_ctls2_hwcflowtemp",
  hwc_flow_max:"number.ebusd_ha_daemon_ctls2_hwcflowtempmax",
  hwc_mode:"select.ebusd_ha_daemon_ctls2_hwcopmode",
  hwc_sf_mode:"select.ebusd_ha_daemon_ctls2_hwcsfmode",
  hwc_status:"sensor.ebusd_ha_daemon_ctls2_hwcstatus",
  hwc_circ_pump:"sensor.ebusd_ha_daemon_ctls2_hwccircpumpstatus",
  hwc_reheating:"sensor.protherm_hwc_reheating_active",
  hwc_enabled:"sensor.protherm_hwc_enabled",
  room_temp:"sensor.ebusd_ha_daemon_ctls2_roomtemp",
  room_humidity:"sensor.ebusd_ha_daemon_ctls2_roomhumidity",
  z1_temp_desired:"number.ebusd_ha_daemon_ctls2_z1manualtemp",
  z1_op_mode:"select.ebusd_ha_daemon_ctls2_z1opmode",
  z1_status:"sensor.ebusd_ha_daemon_ctls2_z1status",
  z1_valve_status:"sensor.ebusd_ha_daemon_ctls2_z1valvestatus",
  z1_sf_mode:"select.ebusd_ha_daemon_ctls2_z1sfmode",
  hc1_flow_temp:"sensor.ebusd_ha_daemon_ctls2_hc1flowtemp",
  hc1_flow_desired:"sensor.ebusd_ha_daemon_ctls2_hc1flowtempdesired",
  hc1_pump_status:"sensor.ebusd_ha_daemon_ctls2_hc1pumpstatus",
  hc1_max_flow:"number.ebusd_ha_daemon_ctls2_hc1heatingflowtempmax",
  hc1_min_flow:"number.ebusd_ha_daemon_ctls2_hc1heatingflowtempmin",
  hc1_summer_limit:"number.ebusd_ha_daemon_ctls2_hc1summertemplimit",
  hc1_cool_min:"number.ebusd_ha_daemon_ctls2_hc1coolingflowtempmin",
  hc1_excess_temp:"number.ebusd_ha_daemon_ctls2_hc1excesstemp",
  hc1_room_modulation:"select.ebusd_ha_daemon_ctls2_hc1roomtempmodulation",
  hc1_setback_mode:"select.ebusd_ha_daemon_ctls2_hc1setbackmode",
  hc1_adapt:"sensor.ebusd_ha_daemon_ctls2_hc1heatcurveadaption",
  adapt_heat_curve:"select.ebusd_ha_daemon_ctls2_adaptheatcurve",
  offset_outside_temp:"number.ebusd_ha_daemon_ctls2_offsetoutsidetemp",
  heat_curve:"number.ebusd_ha_daemon_ctls2_hc1heatcurve",
  yield_hc_lastmonth:"sensor.ebusd_ha_daemon_ctls2_prenergysumhclastmonth",
  yield_hwc_lastmonth:"sensor.ebusd_ha_daemon_ctls2_prenergysumhwclastmonth",
  ctls2_hc_total:"sensor.ebusd_ha_daemon_ctls2_prenergysumhc",
  ctls2_hwc_total:"sensor.ebusd_ha_daemon_ctls2_prenergysumhwc",
  ctls2_yield_total:"sensor.ebusd_ha_daemon_ctls2_yieldtotal",
  current_error:"sensor.ebusd_ha_daemon_hmu_currenterror_error",
  total_energy_usage:"sensor.ebusd_ha_daemon_hmu_totalenergyusage",
  yield_cool_total:"sensor.ebusd_ha_daemon_hmu_yieldcooling",
  yield_hc_thismonth:"sensor.ebusd_ha_daemon_ctls2_prenergysumhcthismonth",
  yield_hwc_thismonth:"sensor.ebusd_ha_daemon_ctls2_prenergysumhwcthismonth",
  ctls2_elec_total:"sensor.ebusd_ha_daemon_ctls2_statelectricenergysum",
  ctls2_elec_hc:"sensor.ebusd_ha_daemon_ctls2_statelectricenergysumhc",
  ebusd_uptime:"sensor.ebusd_ha_daemon_global_uptime",
  ebusd_scan:"sensor.ebusd_ha_daemon_global_scan",
  hmu_state_counter:"sensor.heating_ebusd_ha_daemon_hmu_state_counter",
  hmu_runstate_counter:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_counter",
  ohrev_tuv:"binary_sensor.protherm_ohrev_tuv",
  pozadavek_topeni:"binary_sensor.protherm_pozadavek_na_topeni",
  hmu_disable_hwc_load:"sensor.protherm_hmu_disable_hwc_load",
  hmu_hwc_flow_desired:"sensor.protherm_hmu_hwc_flow_temp_desired",
  status02_temp2:"sensor.ebusd_ha_daemon_hmu_status02_temp_2",
  status02_temp3:"sensor.ebusd_ha_daemon_hmu_status02_temp_3",
  setmode_hcmode:"sensor.ebusd_ha_daemon_hmu_setmode_hcmode",
  setmode_flowtmp:"sensor.ebusd_ha_daemon_hmu_setmode_flowtempdesired",
  setmode_disable_hc:"sensor.ebusd_ha_daemon_hmu_setmode_disablehc",
  buildingcircuitflow:"sensor.ebusd_ha_daemon_hmu_buildingcircuitflow",
  flowpressure:"sensor.ebusd_ha_daemon_hmu_flowpressure",
  sourcepressure:"sensor.ebusd_ha_daemon_hmu_sourcepressure",
  z1_room_temp:"sensor.ebusd_ha_daemon_ctls2_z1roomtemp",
  z1_room_humidity:"sensor.ebusd_ha_daemon_ctls2_z1roomhumidity",
  z1_temp_desired_actual:"sensor.ebusd_ha_daemon_ctls2_z1tempdesired",
  outside_temp_ctls:"sensor.ebusd_ha_daemon_ctls2_outsidetemp",
  hc1_heatcurve_adapt:"sensor.ebusd_ha_daemon_ctls2_hc1heatcurveadaption",
  vwzio_ctls_counter:"sensor.heating_ebusd_ha_daemon_vwzio_ctlsstatus_counter",
  vwzio_sp_param:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_param",
  hwc_timer_mon_start:"sensor.ebusd_ha_daemon_ctls2_hwctimer_monday0_htm",
  hwc_timer_mon_end:"sensor.ebusd_ha_daemon_ctls2_hwctimer_monday0_htm_1",  water_pressure:"sensor.protherm_water_pressure",
};

// Track sensor history (last 500 readings) for sparklines
const SPARKLINE_KEYS = ["flow_temp","return_temp","outside_temp","compressor_util","hwc_storage_temp","yield_power","consumed_power","air_inlet_temp","compressor_inlet","compressor_outlet"];
const sparklines = {};
for (const k of SPARKLINE_KEYS) sparklines[k] = [];
const MAX_SPARK = 500;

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
  for (const [key, entityId] of Object.entries(SENSOR_MAP)) {
    const s = stateMap[entityId];
    if (!s) continue;
    const raw = s.state;
    const v = parseFloat(raw);
    data.sensors[key] = {
      value: isNaN(v) ? raw : v,
      unit: (s.attributes && s.attributes.unit_of_measurement) || "",
      last_changed: s.last_changed,
      entity_id: entityId,
    };
  }

  // Computed COP
  const y = data.sensors.yield_power?.value;
  const c = data.sensors.consumed_power?.value;
  if (y != null && c != null && c > 0.05) {
    data.sensors.cop_live = { value: Math.round((y / c) * 10) / 10, unit: "" };
  }

  // Delta T across heat exchanger
  const ft = data.sensors.flow_temp?.value;
  const rt = data.sensors.return_temp?.value;
  if (ft != null && rt != null) {
    data.sensors.delta_t = { value: Math.round((ft - rt) * 10) / 10, unit: "K" };
  }

  // Update sparklines
  for (const k of SPARKLINE_KEYS) {
    if (data.sensors[k]?.value != null && !isNaN(data.sensors[k].value)) {
      sparklines[k].push({ t: now, v: data.sensors[k].value });
      if (sparklines[k].length > MAX_SPARK) sparklines[k].shift();
    }
  }
  data.sparklines = sparklines;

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

app.get("/api/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: "/ws" });

function broadcast(data) {
  const msg = JSON.stringify({ type: "sensors", ...data });
  wss.clients.forEach(c => { if (c.readyState === WebSocket.OPEN) c.send(msg); });
}

setInterval(async () => {
  try {
    const data = await fetchSensorData();
    if (wss.clients.size > 0) broadcast(data);
  } catch {}
}, POLL_INTERVAL);

wss.on("connection", async (ws) => {
  try { ws.send(JSON.stringify({ type: "sensors", ...await fetchSensorData() })); } catch {}
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "../../dist/index.html")));

server.listen(PORT, () => console.log("HeatPump Dashboard on :" + PORT));
module.exports = { app, server };
