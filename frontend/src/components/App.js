import { SystemDiagram } from "./SystemDiagram.js";
import { HistoryChart } from "./Charts.js";

const STATE_MAP = {
  standby: { label: "Standby", cls: "standby", desc: "System idle" },
  ready:   { label: "Ready", cls: "standby", desc: "Waiting for demand" },
  heating: { label: "Heating", cls: "heating", desc: "Compressor active" },
  heat_compressor_active: { label: "Heating", cls: "heating", desc: "Compressor running" },
  heat_prerun: { label: "Pre-run", cls: "heating", desc: "Preparing to heat" },
  hwc_compressor_active: { label: "Water Heating", cls: "hwc", desc: "DHW charging" },
  hwc_prerun: { label: "Water Pre-run", cls: "hwc", desc: "Preparing DHW" },
  hwc_immersion_heater_active: { label: "Immersion", cls: "hwc", desc: "Backup heater" },
  cooling: { label: "Cooling", cls: "cooling", desc: "Compressor active" },
  cool_compressor_active: { label: "Cooling", cls: "cooling", desc: "Compressor running" },
  deicing: { label: "De-icing", cls: "deicing", desc: "Defrost cycle" },
  deicing_active: { label: "De-icing", cls: "deicing", desc: "Defrost cycle" },
  error:   { label: "ERROR", cls: "error", desc: "Fault detected" },
};

function mapState(raw) {
  if (!raw) return STATE_MAP.standby;
  const key = String(raw).toLowerCase().replace(/\s+/g, "_");
  if (STATE_MAP[key]) return STATE_MAP[key];
  if (key.includes("heat") && key.includes("water")) return STATE_MAP.hwc_compressor_active;
  if (key.includes("heat")) return STATE_MAP.heating;
  if (key.includes("cool")) return STATE_MAP.cooling;
  if (key.includes("deic") || key.includes("defrost")) return STATE_MAP.deicing;
  if (key.includes("error") || key.includes("fault")) return STATE_MAP.error;
  if (key.includes("hwc") || key.includes("water")) return STATE_MAP.hwc_compressor_active;
  return STATE_MAP.standby;
}

export class App {
  constructor(root, ws) {
    this.root = root;
    this.ws = ws;
    this.sensors = {};
    this.opMode = "standby";
    this._build();
    this._bind();
  }

  _build() {
    this.root.innerHTML = `
    <header class="header">
      <div class="header-title">
        <svg class="logo" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/><path d="M12 2v20M2 12h20"/><path d="M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/>
        </svg>
        Genia Air Split — Heat Pump Monitor
      </div>
      <div class="header-status">
        <span><span class="status-dot" id="ws-dot"></span> <span id="ws-label">connecting</span></span>
        <span class="last-updated" id="last-updated">—</span>
      </div>
    </header>

    <nav class="nav-tabs">
      <button class="nav-tab active" data-section="overview">Overview</button>
      <button class="nav-tab" data-section="history">History</button>
      <button class="nav-tab" data-section="stats">Statistics</button>
    </nav>

    <section class="section section-overview active" id="sec-overview">
      <div class="panel" style="grid-column:1;grid-row:1;">
        <div class="panel-title"><span class="icon">🔥</span> Operating State</div>
        <div id="state-badge-wrap" style="margin-bottom:1rem;"><span class="status-badge standby" id="state-badge">STANDBY</span></div>
        <div class="big-num" id="flow-big">--<span>°C flow</span></div>
        <div style="font-size:0.7rem;color:var(--text3);margin-top:0.2rem" id="state-desc">System idle</div>
        <div class="temp-row" style="margin-top:1rem;">
          <div class="temp-card flow"><div class="label">Flow</div><div class="value" id="v-flow">--</div></div>
          <div class="temp-card return"><div class="label">Return</div><div class="value" id="v-return">--</div></div>
        </div>
        <div class="temp-row" style="margin-top:0.5rem;">
          <div class="temp-card outside"><div class="label">Outside</div><div class="value" id="v-outside">--</div></div>
          <div class="temp-card hwctemp"><div class="label">DHW</div><div class="value" id="v-hwc">--</div></div>
        </div>
      </div>

      <div class="panel panel-center">
        <div class="panel-title" style="justify-content:center;"><span class="icon">❄️</span> System Diagram</div>
        <div class="system-diagram-wrap" id="diagram-wrap"></div>
      </div>

      <div class="panel" style="grid-column:3;grid-row:1;">
        <div class="panel-title"><span class="icon">⚡</span> Power & COP</div>
        <div class="power-section">
          <div class="power-row"><span class="power-label">Yield</span><div class="power-bar-wrap"><div class="power-bar-fill yield" id="bar-yield" style="width:0%"></div></div><span class="power-val" id="v-yield">--</span></div>
          <div class="power-row"><span class="power-label">Consumed</span><div class="power-bar-wrap"><div class="power-bar-fill consumed" id="bar-consumed" style="width:0%"></div></div><span class="power-val" id="v-consumed">--</span></div>
        </div>
        <div class="cop-wrap" style="margin-top:1.2rem;">
          <div class="cop-ring">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="8"/>
              <circle id="cop-arc" cx="50" cy="50" r="42" fill="none" stroke="#22c55e" stroke-width="8"
                stroke-linecap="round" stroke-dasharray="264" stroke-dashoffset="264"
                transform="rotate(-90 50 50)" style="transition:stroke-dashoffset 1s ease;filter:drop-shadow(0 0 6px rgba(34,197,94,0.5))"/>
            </svg>
            <div class="cop-center"><div class="num" id="v-cop">--</div><div class="sub">COP</div></div>
          </div>
          <div class="cop-label">Live coefficient of performance</div>
        </div>
      </div>

      <div class="panel" style="grid-column:1;grid-row:2;">
        <div class="panel-title"><span class="icon">🌡️</span> Refrigerant Circuit</div>
        <div class="stats-grid" id="ref-circuit"></div>
      </div>

      <div class="panel" style="grid-column:3;grid-row:2;">
        <div class="panel-title"><span class="icon">📊</span> Today</div>
        <div class="stats-grid" id="today-stats"></div>
      </div>

      <div class="panel" style="grid-column:1/4;grid-row:3;">
        <div class="panel-title"><span class="icon">⏱️</span> Runtime Statistics</div>
        <div class="stats-grid" id="runtime-stats" style="grid-template-columns:repeat(6,1fr)"></div>
      </div>
    </section>

    <section class="section section-history" id="sec-history">
      <div class="panel"><div id="chart-flow"></div></div>
      <div class="panel"><div id="chart-outside"></div></div>
      <div class="panel"><div id="chart-dhw"></div></div>
      <div class="panel"><div id="chart-power"></div></div>
    </section>

    <section class="section section-history" id="sec-stats">
      <div class="panel"><div id="chart-yield-hc"></div></div>
      <div class="panel"><div id="chart-yield-hwc"></div></div>
      <div class="panel"><div id="chart-comp-inlet"></div></div>
      <div class="panel"><div id="chart-comp-outlet"></div></div>
    </section>

    <footer class="footer">Heat Pump Dashboard v1.0 — ebusd / Home Assistant — data via WebSocket</footer>
    `;

    // Init diagram
    this.diagram = new SystemDiagram(document.getElementById("diagram-wrap"));

    // Init charts
    this.charts = {
      flow:     new HistoryChart(document.getElementById("chart-flow"), "sensor.ebusd_ha_daemon_hmu_status01_temp", "Flow Temperature", "#ef4444", "°C"),
      outside:  new HistoryChart(document.getElementById("chart-outside"), "sensor.ebusd_ha_daemon_broadcast_outsidetemp", "Outside Temperature", "#a5b4fc", "°C"),
      dhw:      new HistoryChart(document.getElementById("chart-dhw"), "sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4", "DHW Storage", "#22d3ee", "°C"),
      power:    new HistoryChart(document.getElementById("chart-power"), "sensor.ebusd_ha_daemon_hmu_currentconsumedpower", "Power Consumption", "#f59e0b", "kW"),
      yieldHc:  new HistoryChart(document.getElementById("chart-yield-hc"), "sensor.ebusd_ha_daemon_hmu_yieldhcday", "Heating Yield (day)", "#22c55e", "kWh"),
      yieldHwc: new HistoryChart(document.getElementById("chart-yield-hwc"), "sensor.ebusd_ha_daemon_hmu_yieldhwcday", "DHW Yield (day)", "#22d3ee", "kWh"),
      compIn:   new HistoryChart(document.getElementById("chart-comp-inlet"), "sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp", "Compressor Inlet", "#93c5fd", "°C"),
      compOut:  new HistoryChart(document.getElementById("chart-comp-outlet"), "sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp", "Compressor Outlet", "#fdba74", "°C"),
    };
  }

  _bind() {
    // Tabs
    this.root.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        this.root.querySelectorAll(".nav-tab").forEach(t => t.classList.remove("active"));
        this.root.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById(`sec-${tab.dataset.section}`).classList.add("active");
        if (tab.dataset.section !== "overview") {
          Object.values(this.charts).forEach(c => c.refresh());
        }
      });
    });

    // WS events
    this.ws.on("connection", ({ connected }) => {
      document.getElementById("ws-dot").classList.toggle("offline", !connected);
      document.getElementById("ws-label").textContent = connected ? "live" : "reconnecting";
    });

    this.ws.on("sensors", (msg) => {
      this.sensors = msg.sensors;
      this.opMode = msg.sensors?.op_mode?.value ?? msg.sensors?.status_code?.value ?? "standby";
      this._update();
      this._updateLastUpdated();
    });

    // Refresh charts every 60s when visible
    setInterval(() => {
      if (document.visibilityState === "visible") {
        Object.values(this.charts).forEach(c => c.refresh());
      }
    }, 60000);
  }

  _update() {
    const s = this.sensors;
    const st = mapState(this.opMode);

    // Status badge
    const badge = document.getElementById("state-badge");
    badge.textContent = st.label.toUpperCase();
    badge.className = `status-badge ${st.cls}`;
    document.getElementById("state-desc").textContent = st.desc;
    document.getElementById("flow-big").innerHTML = `${s.flow_temp?.value?.toFixed(1) ?? "--"}<span>°C flow</span>`;

    // Temps
    document.getElementById("v-flow").textContent = s.flow_temp?.value?.toFixed(1) ?? "--";
    document.getElementById("v-return").textContent = s.return_temp?.value?.toFixed(1) ?? "--";
    document.getElementById("v-outside").textContent = s.outside_temp?.value?.toFixed(1) ?? "--";
    document.getElementById("v-hwc").textContent = s.hwc_storage_temp?.value?.toFixed(1) ?? "--";

    // Power
    const y = s.yield_power?.value ?? 0;
    const c = s.consumed_power?.value ?? 0;
    const maxP = Math.max(y, c, 1);
    document.getElementById("bar-yield").style.width = `${(y / maxP) * 100}%`;
    document.getElementById("bar-consumed").style.width = `${(c / maxP) * 100}%`;
    document.getElementById("v-yield").textContent = `${y.toFixed(1)} kW`;
    document.getElementById("v-consumed").textContent = `${c.toFixed(2)} kW`;

    // COP
    const cop = s.cop_live?.value;
    const copEl = document.getElementById("v-cop");
    const arc = document.getElementById("cop-arc");
    if (cop != null) {
      copEl.textContent = cop.toFixed(1);
      arc.style.strokeDashoffset = 264 - Math.min(cop / 6, 1) * 264;
    } else if (c > 0.01) {
      const est = (y / c).toFixed(1);
      copEl.textContent = est;
      arc.style.strokeDashoffset = 264 - Math.min(est / 6, 1) * 264;
    }

    // Refrigerant circuit stats
    const refStats = [
      ["Comp Inlet", s.compressor_inlet?.value, "°C"],
      ["Comp Outlet", s.compressor_outlet?.value, "°C"],
      ["EEV Outlet", s.eev_outlet?.value, "°C"],
      ["Air Inlet", s.air_inlet_temp?.value, "°C"],
      ["Supply Wtd", s.weighted_supply?.value, "°C"],
      ["Target Flow", s.flow_temp_target?.value, "°C"],
    ];
    document.getElementById("ref-circuit").innerHTML = refStats.map(([l, v, u]) =>
      `<div class="stat-cell"><div class="label">${l}</div><div class="val">${v?.toFixed(2) ?? "--"}<small style="color:var(--text3)"> ${u}</small></div></div>`
    ).join("");

    // Today stats
    const today = [
      ["Heat Yield", s.yield_hc_today?.value, "kWh"],
      ["DHW Yield", s.yield_hwc_today?.value, "kWh"],
      ["Power Used", s.power_hmu?.value, "kWh"],
      ["Total Energy", s.total_energy?.value, "kWh"],
    ];
    document.getElementById("today-stats").innerHTML = today.map(([l, v, u]) =>
      `<div class="stat-cell"><div class="label">${l}</div><div class="val">${v?.toFixed(1) ?? "--"}<small style="color:var(--text3)"> ${u}</small></div></div>`
    ).join("");

    // Runtime
    const runtime = [
      ["Comp Hours", s.compressor_hours?.value, "h"],
      ["Comp Starts", s.compressor_starts?.value, ""],
      ["HC Hours", s.hc_hours?.value, "h"],
      ["DHW Hours", s.hwc_hours?.value, "h"],
      ["HMU Total", s.hmu_total_hours?.value, "h"],
      ["Pump Hours", s.pump_hours?.value, "h"],
    ];
    document.getElementById("runtime-stats").innerHTML = runtime.map(([l, v, u]) =>
      `<div class="stat-cell"><div class="label">${l}</div><div class="val">${v ?? "--"}<small style="color:var(--text3)"> ${u}</small></div></div>`
    ).join("");

    // Diagram
    this.diagram.update(s, this.opMode);
  }

  _updateLastUpdated() {
    document.getElementById("last-updated").textContent = new Date().toLocaleTimeString();
  }

  start() {}
}
