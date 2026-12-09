import { SystemDiagram } from "./SystemDiagram.js";
import { HistoryChart } from "./Charts.js";
import "../styles/main.css";

const STATE_MAP = {
  standby: { label:"Standby", cls:"standby", icon:"●" },
  ready:   { label:"Ready",   cls:"standby", icon:"●" },
  heating: { label:"Heating", cls:"heating", icon:"🔥" },
  heat_compressor_active: { label:"Heating", cls:"heating", icon:"🔥" },
  heat_prerun: { label:"Pre-run", cls:"heating", icon:"🔥" },
  hwc_compressor_active:  { label:"DHW",    cls:"hwc",     icon:"💧" },
  hwc_prerun:             { label:"DHW Prep", cls:"hwc",   icon:"💧" },
  hwc_immersion_heater_active: { label:"Immersion", cls:"hwc", icon:"💧" },
  heating_water: { label:"DHW", cls:"hwc", icon:"💧" },
  cooling: { label:"Cooling", cls:"cooling", icon:"❄️" },
  cool_compressor_active: { label:"Cooling", cls:"cooling", icon:"❄️" },
  deicing: { label:"De-icing", cls:"deicing", icon:"🌨" },
  deicing_active: { label:"De-icing", cls:"deicing", icon:"🌨" },
  error:   { label:"Error",   cls:"error",   icon:"⚠" },
};

function mapState(raw) {
  if (!raw) return STATE_MAP.standby;
  const key = String(raw).toLowerCase().replace(/[\s-]+/g,"_");
  if (STATE_MAP[key]) return STATE_MAP[key];
  if (key.includes("water") || key.includes("hwc")) return STATE_MAP.hwc_compressor_active;
  if (key.includes("heat")) return STATE_MAP.heating;
  if (key.includes("cool")) return STATE_MAP.cooling;
  if (key.includes("deic") || key.includes("defrost") || key.includes("frost")) return STATE_MAP.deicing;
  if (key.includes("error") || key.includes("fault")) return STATE_MAP.error;
  return STATE_MAP.standby;
}

function fmt(v, d=1) { return (v==null||isNaN(v)) ? "--" : Number(v).toFixed(d); }
function fmtInt(v)   { return (v==null||isNaN(v)) ? "--" : Math.round(Number(v)).toLocaleString(); }

const HISTORY_SENSORS = [
  { key:"flow_temp",       id:"sensor.ebusd_ha_daemon_hmu_status01_temp",          label:"Flow Temp",       color:"#f97316", unit:"°C" },
  { key:"return_temp",     id:"sensor.ebusd_ha_daemon_hmu_status01_temp_1",         label:"Return Temp",     color:"#60a5fa", unit:"°C" },
  { key:"outside_temp",    id:"sensor.ebusd_ha_daemon_broadcast_outsidetemp",        label:"Outside",         color:"#06b6d4", unit:"°C" },
  { key:"hwc_storage",     id:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",label:"DHW Storage",    color:"#34d399", unit:"°C" },
  { key:"compressor_util", id:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_utilization", label:"Comp. Util %", color:"#a855f7", unit:"%" },
  { key:"yield_hc_today",  id:"sensor.ebusd_ha_daemon_hmu_yieldhcday",              label:"Heat Yield",      color:"#fbbf24", unit:"kWh" },
  { key:"consumed_power",  id:"sensor.ebusd_ha_daemon_hmu_currentconsumedpower",    label:"Power Use",       color:"#ef4444", unit:"kW"  },
];

export class App {
  constructor(root, ws) {
    this.root = root;
    this.ws = ws;
    this.sensors = {};
    this.mode = "standby";
    this.chart = null;
    this.diagram = null;
    this.histSensor = HISTORY_SENSORS[0];
    this.histHours = 24;
    this._build();
    this._bind();
  }

  _build() {
    this.root.innerHTML = `
<header class="header">
  <div class="header-brand">
    <svg class="brand-icon" viewBox="0 0 44 44" fill="none">
      <rect width="44" height="44" rx="10" fill="#0d1f35"/>
      <path d="M22 8 C14 8 8 14 8 22 C8 30 14 36 22 36 C30 36 36 30 36 22" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/>
      <path d="M22 8 L22 20 M16 14 L28 14" stroke="#f97316" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="22" cy="22" r="3" fill="#3b82f6"/>
    </svg>
    <div>
      <div class="brand-title">Genia Air Split — Heat Pump</div>
      <div class="brand-sub">HA 7-5 STB · MiPro Sense SRC 720 · ebusd live</div>
    </div>
  </div>
  <div class="header-right">
    <span id="state-pill" class="state-pill standby"><span class="state-dot"></span><span id="state-label">Standby</span></span>
    <div class="conn-pill">
      <span class="conn-dot" id="conn-dot"></span>
      <span id="conn-label">connecting</span>
    </div>
    <span class="last-upd" id="last-upd">—</span>
  </div>
</header>

<div class="refresh-bar" id="refresh-bar"></div>

<nav class="nav">
  <button class="nav-btn active" data-tab="overview">Overview</button>
  <button class="nav-btn" data-tab="history">History</button>
  <button class="nav-btn" data-tab="stats">Statistics</button>
</nav>

<!-- OVERVIEW -->
<section class="section active" id="tab-overview">
  <div class="alert hidden" id="error-alert">⚠ <span id="error-msg"></span></div>
  <div class="overview-grid">

    <!-- Left column -->
    <div style="display:flex;flex-direction:column;gap:1rem">
      <!-- Temperatures -->
      <div class="card">
        <div class="card-title">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>
          Temperatures
        </div>
        <div style="display:flex;align-items:flex-end;gap:0.5rem;margin-bottom:0.75rem">
          <span class="big-num flow" id="v-flow">--<span class="unit">°</span></span>
          <span style="font-size:0.75rem;color:var(--text3);padding-bottom:0.5rem">flow</span>
          <span style="font-size:1.5rem;font-weight:600;color:#60a5fa;padding-bottom:0.3rem" id="v-return">--</span>
          <span style="font-size:0.75rem;color:var(--text3);padding-bottom:0.5rem">return °C</span>
        </div>
        <div class="temp-grid">
          <div class="temp-cell outside"><div class="label">Outside</div><div class="val" id="v-outside">--<small> °C</small></div></div>
          <div class="temp-cell storage"><div class="label">DHW Storage</div><div class="val" id="v-dhw">--<small> °C</small></div></div>
          <div class="temp-cell target"><div class="label">Target Flow</div><div class="val" id="v-target">--<small> °C</small></div></div>
          <div class="temp-cell comp"><div class="label">Comp. Outlet</div><div class="val" id="v-comp-out">--<small> °C</small></div></div>
          <div class="temp-cell flow"><div class="label">Air Inlet</div><div class="val" id="v-air-in">--<small> °C</small></div></div>
          <div class="temp-cell ret"><div class="label">Supply Wtd</div><div class="val" id="v-supply">--<small> °C</small></div></div>
        </div>
      </div>

      <!-- Compressor state -->
      <div class="card">
        <div class="card-title">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          Compressor &amp; Pump
        </div>
        <div style="margin-bottom:0.5rem">
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text2);margin-bottom:0.3rem">
            <span>Utilization</span><span><b id="v-util">--</b> %</span>
          </div>
          <div class="util-bar"><div class="util-bar-fill" id="bar-util" style="width:0%"></div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0.4rem;margin-top:0.5rem">
          <div class="temp-cell"><div class="label">Speed Step</div><div class="val" id="v-speed">--</div></div>
          <div class="temp-cell"><div class="label">Pump</div><div class="val" id="v-pump">--</div></div>
          <div class="temp-cell"><div class="label">Setpoint</div><div class="val" id="v-setpt">--<small> °C</small></div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;margin-top:0.4rem">
          <div class="temp-cell"><div class="label">Pressure (flow)</div><div class="val" id="v-press">--<small> bar</small></div></div>
          <div class="temp-cell"><div class="label">Flow Rate</div><div class="val" id="v-flow-rate">--<small> l/h</small></div></div>
        </div>
      </div>
    </div>

    <!-- Center — diagram -->
    <div class="card diagram-card" style="padding:1rem">
      <div class="card-title" style="justify-content:center;margin-bottom:0.5rem">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        System Diagram — Live View
      </div>
      <div class="diagram-inner" id="diagram-root"></div>
    </div>

    <!-- Right column -->
    <div style="display:flex;flex-direction:column;gap:1rem">
      <!-- COP -->
      <div class="card">
        <div class="card-title">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          Efficiency (COP)
        </div>
        <div class="cop-wrap">
          <div class="cop-gauge">
            <svg viewBox="0 0 120 120" width="120" height="120">
              <defs>
                <linearGradient id="cop-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stop-color="#f97316"/><stop offset="0.5" stop-color="#eab308"/><stop offset="1" stop-color="#22c55e"/>
                </linearGradient>
              </defs>
              <circle class="cop-gauge-track" cx="60" cy="60" r="42"/>
              <circle class="cop-gauge-arc" cx="60" cy="60" r="42" id="cop-arc"/>
            </svg>
            <div class="cop-center">
              <span class="cop-val" id="v-cop">--</span>
              <span class="cop-label">COP</span>
            </div>
          </div>
          <div style="font-size:0.7rem;color:var(--text2);text-align:center" id="cop-desc">waiting for data</div>
        </div>
      </div>

      <!-- Power -->
      <div class="card">
        <div class="card-title">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          Power
        </div>
        <div class="power-row">
          <span class="power-label">Yield</span>
          <div class="power-bar-bg"><div class="power-bar-fill yield" id="bar-yield" style="width:0%"></div></div>
          <span class="power-val" id="v-yield">-- kW</span>
        </div>
        <div class="power-row">
          <span class="power-label">Consumed</span>
          <div class="power-bar-bg"><div class="power-bar-fill consumed" id="bar-consumed" style="width:0%"></div></div>
          <span class="power-val" id="v-consumed">-- kW</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem;margin-top:0.75rem">
          <div class="temp-cell"><div class="label">Today HC</div><div class="val" id="v-yield-hc-d">--<small> kWh</small></div></div>
          <div class="temp-cell"><div class="label">Today DHW</div><div class="val" id="v-yield-hwc-d">--<small> kWh</small></div></div>
          <div class="temp-cell"><div class="label">Month HC</div><div class="val" id="v-yield-hc-m">--<small> kWh</small></div></div>
          <div class="temp-cell"><div class="label">Month DHW</div><div class="val" id="v-yield-hwc-m">--<small> kWh</small></div></div>
        </div>
      </div>

      <!-- Controller -->
      <div class="card">
        <div class="card-title">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
          Controller
        </div>
        <div class="stat-row"><span class="k">HC Mode</span><span class="v" id="v-hc-mode">--</span></div>
        <div class="stat-row"><span class="k">DHW Mode</span><span class="v" id="v-hwc-mode">--</span></div>
        <div class="stat-row"><span class="k">Zone Mode</span><span class="v" id="v-z1-mode">--</span></div>
        <div class="stat-row"><span class="k">Heat Curve</span><span class="v" id="v-hc-curve">--</span></div>
        <div class="stat-row"><span class="k">DHW Target</span><span class="v" id="v-hwc-target">--<span class="u"> °C</span></span></div>
        <div class="stat-row"><span class="k">Max Flow</span><span class="v" id="v-max-flow">--<span class="u"> °C</span></span></div>
      </div>
    </div>

  </div><!-- /overview-grid -->
</section>

<!-- HISTORY -->
<section class="section" id="tab-history">
  <div class="history-layout">
    <div class="history-sidebar">
      <div style="font-size:0.7rem;color:var(--text3);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:0.5rem">Select sensor</div>
      ${HISTORY_SENSORS.map((s,i)=>`
        <button class="hist-sensor-btn${i===0?" active":""}" data-idx="${i}" style="border-left:3px solid ${s.color}">
          <span class="hist-dot" style="background:${s.color}"></span>${s.label}
        </button>`).join("")}
    </div>
    <div>
      <div class="hist-time-tabs">
        <button class="hist-time-btn active" data-hours="24">24h</button>
        <button class="hist-time-btn" data-hours="168">7d</button>
        <button class="hist-time-btn" data-hours="720">30d</button>
        <button class="hist-time-btn" data-hours="2160">3mo</button>
        <button class="hist-time-btn" data-hours="8760">1yr</button>
      </div>
      <div class="card" style="padding:0.75rem">
        <canvas id="hist-canvas" height="340"></canvas>
      </div>
      <div style="font-size:0.7rem;color:var(--text3);margin-top:0.5rem;text-align:right" id="hist-status">—</div>
    </div>
  </div>
</section>

<!-- STATS -->
<section class="section" id="tab-stats">
  <div class="stats-grid">
    <div class="card">
      <div class="card-title">Runtime Hours</div>
      <div class="stat-row"><span class="k">HMU Total</span><span class="v" id="st-hmu-h">--<span class="u"> h</span></span></div>
      <div class="stat-row"><span class="k">Heating</span><span class="v" id="st-hc-h">--<span class="u"> h</span></span></div>
      <div class="stat-row"><span class="k">DHW</span><span class="v" id="st-hwc-h">--<span class="u"> h</span></span></div>
      <div class="stat-row"><span class="k">Compressor</span><span class="v" id="st-comp-h">--<span class="u"> h</span></span></div>
      <div class="stat-row"><span class="k">Pump</span><span class="v" id="st-pump-h">--<span class="u"> h</span></span></div>
    </div>
    <div class="card">
      <div class="card-title">Start Counts</div>
      <div class="stat-row"><span class="k">Compressor Starts</span><span class="v" id="st-comp-s">--</span></div>
    </div>
    <div class="card">
      <div class="card-title">Total Energy Yield</div>
      <div class="stat-row"><span class="k">Heating (HC)</span><span class="v" id="st-hc-y">--<span class="u"> kWh</span></span></div>
      <div class="stat-row"><span class="k">DHW (HWC)</span><span class="v" id="st-hwc-y">--<span class="u"> kWh</span></span></div>
      <div class="stat-row"><span class="k">Total</span><span class="v" id="st-total-y">--<span class="u"> kWh</span></span></div>
    </div>
    <div class="card">
      <div class="card-title">Total Electricity Used</div>
      <div class="stat-row"><span class="k">Heating</span><span class="v" id="st-el-hc">--<span class="u"> kWh</span></span></div>
      <div class="stat-row"><span class="k">DHW</span><span class="v" id="st-el-hwc">--<span class="u"> kWh</span></span></div>
      <div class="stat-row"><span class="k">Total</span><span class="v" id="st-el-tot">--<span class="u"> kWh</span></span></div>
    </div>
    <div class="card">
      <div class="card-title">Refrigerant Circuit</div>
      <div class="stat-row"><span class="k">Comp Inlet</span><span class="v" id="st-ci">--<span class="u"> °C</span></span></div>
      <div class="stat-row"><span class="k">Comp Outlet</span><span class="v" id="st-co">--<span class="u"> °C</span></span></div>
      <div class="stat-row"><span class="k">EEV Outlet</span><span class="v" id="st-eev">--<span class="u"> °C</span></span></div>
      <div class="stat-row"><span class="k">High Pressure</span><span class="v" id="st-hp">--<span class="u"> bar</span></span></div>
      <div class="stat-row"><span class="k">Source Out</span><span class="v" id="st-src">--<span class="u"> °C</span></span></div>
    </div>
    <div class="card">
      <div class="card-title">System Info</div>
      <div class="stat-row"><span class="k">Error Code</span><span class="v" id="st-err">--</span></div>
      <div class="stat-row"><span class="k">Energy Integral</span><span class="v" id="st-ei">--<span class="u"> °min</span></span></div>
      <div class="stat-row"><span class="k">Month Yield (state)</span><span class="v" id="st-mo-y">--<span class="u"> kWh</span></span></div>
    </div>
  </div>
</section>

<footer class="footer">
  <span>Genia Air Split HA · ebusd-ha-daemon</span>
  <span id="footer-ts">—</span>
</footer>
`;

    // init diagram
    this.diagram = new SystemDiagram(document.getElementById("diagram-root"));

    // init history chart
    this.chart = new HistoryChart(document.getElementById("hist-canvas"));
    this._loadHistory();
  }

  _bind() {
    // tabs
    this.root.querySelectorAll(".nav-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
        this.root.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
        if (btn.dataset.tab === "history") this._loadHistory();
      });
    });

    // history sensor select
    this.root.querySelectorAll(".hist-sensor-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".hist-sensor-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.histSensor = HISTORY_SENSORS[+btn.dataset.idx];
        this._loadHistory();
      });
    });

    // history time range
    this.root.querySelectorAll(".hist-time-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".hist-time-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.histHours = +btn.dataset.hours;
        this._loadHistory();
      });
    });

    // WS events
    this.ws.on("connection", ({ connected }) => {
      const dot = document.getElementById("conn-dot");
      const lbl = document.getElementById("conn-label");
      dot.className = "conn-dot " + (connected ? "live" : "offline");
      lbl.textContent = connected ? "live" : "reconnecting";
    });

    this.ws.on("sensors", (msg) => {
      this.sensors = msg.sensors || {};
      this.mode = this.sensors.op_mode?.value ?? this.sensors.status_code?.value ?? "standby";
      this._update();
    });

    // auto-refresh history every 5min
    setInterval(() => {
      if (document.visibilityState === "visible" && document.getElementById("tab-history").classList.contains("active")) {
        this._loadHistory();
      }
    }, 300000);
  }

  _update() {
    const s = this.sensors;
    const st = mapState(this.mode);

    // state pill
    const pill = document.getElementById("state-pill");
    pill.className = "state-pill " + st.cls;
    document.getElementById("state-label").textContent = st.label;

    // temps
    document.getElementById("v-flow").innerHTML    = fmt(s.flow_temp?.value) + '<span class="unit">°</span>';
    document.getElementById("v-return").textContent = fmt(s.return_temp?.value);
    document.getElementById("v-outside").innerHTML  = fmt(s.outside_temp?.value) + "<small> °C</small>";
    document.getElementById("v-dhw").innerHTML      = fmt(s.hwc_storage_temp?.value || s.hwc_storage_ctls2?.value) + "<small> °C</small>";
    document.getElementById("v-target").innerHTML   = fmt(s.flow_temp_target?.value) + "<small> °C</small>";
    document.getElementById("v-comp-out").innerHTML = fmt(s.compressor_outlet?.value,2) + "<small> °C</small>";
    document.getElementById("v-air-in").innerHTML   = fmt(s.air_inlet_temp?.value,2) + "<small> °C</small>";
    document.getElementById("v-supply").innerHTML   = fmt(s.weighted_supply?.value) + "<small> °C</small>";

    // compressor
    const util = s.compressor_util?.value ?? 0;
    document.getElementById("v-util").textContent = fmtInt(util);
    document.getElementById("bar-util").style.width = Math.min(+util,100) + "%";
    document.getElementById("v-speed").textContent = s.compressor_speed?.value ?? "--";
    document.getElementById("v-pump").textContent  = s.pump_state?.value ?? s.circ_pump?.value ?? "--";
    document.getElementById("v-setpt").innerHTML   = fmt(s.setpoint_flow?.value) + "<small> °C</small>";
    document.getElementById("v-press").innerHTML   = fmt(s.building_pressure?.value,2) + "<small> bar</small>";
    document.getElementById("v-flow-rate").innerHTML = fmtInt(s.building_flow_rate?.value) + "<small> l/h</small>";

    // COP
    const y = s.yield_power?.value ?? 0;
    const c = s.consumed_power?.value ?? 0;
    const cop = s.cop_live?.value;
    const copEl = document.getElementById("v-cop");
    const arc   = document.getElementById("cop-arc");
    if (cop != null) {
      copEl.textContent = cop.toFixed(1);
      const pct = Math.min(cop / 6, 1);
      arc.style.strokeDashoffset = String(264 - pct * 264 * 0.75);
      document.getElementById("cop-desc").textContent = cop >= 4 ? "Excellent efficiency" : cop >= 3 ? "Good" : cop >= 2 ? "Fair" : "Low";
    } else {
      copEl.textContent = "--";
      document.getElementById("cop-desc").textContent = c < 0.05 ? "Compressor idle" : "Measuring…";
    }

    // power
    const maxP = Math.max(y, c, 0.1);
    document.getElementById("bar-yield").style.width    = ((y/maxP)*100) + "%";
    document.getElementById("bar-consumed").style.width = ((c/maxP)*100) + "%";
    document.getElementById("v-yield").textContent    = fmt(y,2) + " kW";
    document.getElementById("v-consumed").textContent = fmt(c,2) + " kW";
    document.getElementById("v-yield-hc-d").innerHTML  = fmt(s.yield_hc_today?.value,1) + "<small> kWh</small>";
    document.getElementById("v-yield-hwc-d").innerHTML = fmt(s.yield_hwc_today?.value,1) + "<small> kWh</small>";
    document.getElementById("v-yield-hc-m").innerHTML  = fmt(s.yield_hc_month?.value,0) + "<small> kWh</small>";
    document.getElementById("v-yield-hwc-m").innerHTML = fmt(s.yield_hwc_month?.value,0) + "<small> kWh</small>";

    // controller
    document.getElementById("v-hc-mode").textContent   = s.hc_status?.value ?? "--";
    document.getElementById("v-hwc-mode").textContent  = s.hwc_mode?.value ?? "--";
    document.getElementById("v-z1-mode").textContent   = s.z1_op_mode?.value ?? "--";
    document.getElementById("v-hc-curve").textContent  = s.heat_curve?.value ?? "--";
    document.getElementById("v-hwc-target").innerHTML  = fmtInt(s.hwc_desired?.value) + '<span class="u"> °C</span>';
    document.getElementById("v-max-flow").innerHTML    = fmtInt(s.hc1_max_flow?.value) + '<span class="u"> °C</span>';

    // stats
    document.getElementById("st-hmu-h").innerHTML  = fmtInt(s.hmu_total_hours?.value) + '<span class="u"> h</span>';
    document.getElementById("st-hc-h").innerHTML   = fmtInt(s.hc_hours?.value) + '<span class="u"> h</span>';
    document.getElementById("st-hwc-h").innerHTML  = fmtInt(s.hwc_hours?.value) + '<span class="u"> h</span>';
    document.getElementById("st-comp-h").innerHTML = fmtInt(s.compressor_hours?.value) + '<span class="u"> h</span>';
    document.getElementById("st-pump-h").innerHTML = fmtInt(s.pump_hours?.value) + '<span class="u"> h</span>';
    document.getElementById("st-comp-s").textContent = fmtInt(s.compressor_starts?.value);
    document.getElementById("st-hc-y").innerHTML   = fmtInt(s.yield_hc_total?.value) + '<span class="u"> kWh</span>';
    document.getElementById("st-hwc-y").innerHTML  = fmtInt(s.yield_hwc_total?.value) + '<span class="u"> kWh</span>';
    document.getElementById("st-total-y").innerHTML= fmtInt((s.yield_hc_total?.value||0)+(s.yield_hwc_total?.value||0)) + '<span class="u"> kWh</span>';
    document.getElementById("st-el-hc").innerHTML  = fmt(s.electric_hc?.value,0) + '<span class="u"> kWh</span>';
    document.getElementById("st-el-hwc").innerHTML = fmt(s.electric_hwc?.value,0) + '<span class="u"> kWh</span>';
    document.getElementById("st-el-tot").innerHTML = fmt(s.electric_total?.value,0) + '<span class="u"> kWh</span>';
    document.getElementById("st-ci").innerHTML  = fmt(s.compressor_inlet?.value,2)+'<span class="u"> °C</span>';
    document.getElementById("st-co").innerHTML  = fmt(s.compressor_outlet?.value,2)+'<span class="u"> °C</span>';
    document.getElementById("st-eev").innerHTML = fmt(s.eev_outlet?.value,2)+'<span class="u"> °C</span>';
    document.getElementById("st-hp").innerHTML  = fmt(s.high_pressure?.value,2)+'<span class="u"> bar</span>';
    document.getElementById("st-src").innerHTML = fmt(s.source_temp_out?.value,2)+'<span class="u"> °C</span>';
    document.getElementById("st-err").textContent = s.current_error?.value ?? "--";
    document.getElementById("st-ei").innerHTML  = fmtInt(s.energy_integral?.value)+'<span class="u"> °min</span>';
    document.getElementById("st-mo-y").innerHTML= fmt(s.yield_month_state?.value,0)+'<span class="u"> kWh</span>';

    // alert banner
    const errCode = s.current_error?.value;
    const alertEl = document.getElementById("error-alert");
    if (errCode && errCode !== "0" && errCode !== "820" && errCode !== "--") {
      document.getElementById("error-msg").textContent = "Active error code: " + errCode;
      alertEl.classList.remove("hidden");
    } else {
      alertEl.classList.add("hidden");
    }

    // diagram
    this.diagram.update(s, String(this.mode).toLowerCase().replace(/[\s-]+/g, "_"));

    // footer
    document.getElementById("last-upd").textContent = new Date().toLocaleTimeString();
    document.getElementById("footer-ts").textContent = new Date().toLocaleString();
  }

  async _loadHistory() {
    const hs = this.histSensor;
    document.getElementById("hist-status").textContent = "Loading " + hs.label + " (" + this.histHours + "h)…";
    try {
      const res = await fetch("/api/history/" + encodeURIComponent(hs.id) + "?hours=" + this.histHours);
      const data = await res.json();
      const pts = data.filter(p => p.state !== "unavailable" && p.state !== "unknown" && !isNaN(parseFloat(p.state)));
      this.chart.draw(pts, { label: hs.label, color: hs.color, unit: hs.unit });
      document.getElementById("hist-status").textContent = pts.length + " data points · " + hs.label + " · last " + this.histHours + "h";
    } catch(e) {
      document.getElementById("hist-status").textContent = "Error loading history: " + e.message;
    }
  }

  start() {}
}