import { SystemDiagram } from "./SystemDiagram.js";
import { HistoryChart } from "./Charts.js";
import "../styles/main.css";

const $ = id => document.getElementById(id);
const f1 = (v,d=1) => (v==null||v===""||v==="unknown"||v==="unavailable"||isNaN(Number(v)))?"--":Number(v).toFixed(d);
const fi = v => (v==null||v==="unknown"||isNaN(Number(v)))?"--":Math.round(Number(v)).toLocaleString();
const fsv = v => (v==null||v===""||v==="unknown"||v==="unavailable")?"--":String(v);
function set(id,html){const el=$(id);if(el)el.innerHTML=html;}
function st(id,v){const el=$(id);if(el)el.textContent=v;}
const pct = (val,max) => Math.min(100,Math.max(0,(parseFloat(val)||0)/max*100)).toFixed(1)+"%";

const C = (lbl,id,unit,cc) =>
  `<div class="cell ${cc?"c-"+cc:""}"><div class="cell-lbl">${lbl}</div><div class="cell-val" id="${id}">--${unit?`<span class="cu"> ${unit}</span>`:""}</div></div>`;
const SR = (k,id,unit,cc) =>
  `<div class="set-row"><span class="set-k">${k}</span><span class="set-v ${cc||""}" id="${id}">--${unit?`<span class="su"> ${unit}</span>`:""}</span></div>`;
const ER = (k,id,unit,color,copId) =>
  `<div class="energy-row" style="--er-color:${color}"><span class="er-k">${k}</span><span class="er-v" id="${id}">--${unit?`<span class="su"> ${unit}</span>`:""}</span>${copId?`<span class="er-cop" id="${copId}"></span>`:""}</div>`;
const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICO = {
  flame:'<path d="M12 2c-4 4-5 8-5 11a7 7 0 1 0 14 0c0-4-3-8-5-10-1 2-2 4-4 4z"/>',
  therm:'<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
  wind:'<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
  drop:'<path d="M12 2C6 8 4 12 4 15a8 8 0 0 0 16 0c0-3-2-7-8-13z"/>',
  bolt:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  ctrl:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6M9 12h6M9 15h4"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>',
  signal:'<path d="M2 20h.01M7 20v-4M12 20V10M17 20V4M22 4v16"/>',
  power:'<path d="M18.36 6.64A9 9 0 1 1 5.64 6.64"/><line x1="12" y1="2" x2="12" y2="12"/>',
};
const ICON = k => SVG(ICO[k]||ICO.ctrl);

const STATES = {
  standby:{label:"Standby",cls:"standby",icon:"\u25CF",color:"#445566"},
  ready:{label:"Ready",cls:"ready",icon:"\u2726",color:"#22c55e"},
  off:{label:"Off",cls:"standby",icon:"\u25CB",color:"#445566"},
  heating:{label:"Heating",cls:"heating",icon:"\uD83D\uDD25",color:"#f97316"},
  heat_compressor_active:{label:"Heating",cls:"heating",icon:"\uD83D\uDD25",color:"#f97316"},
  heat_prerun:{label:"Pre-Heat",cls:"heating",icon:"\uD83D\uDD25",color:"#f97316"},
  active:{label:"Active",cls:"heating",icon:"\uD83D\uDD25",color:"#f97316"},
  hwc_compressor_active:{label:"DHW Heat",cls:"hwc",icon:"\uD83D\uDCA7",color:"#38bdf8"},
  hwc_prerun:{label:"DHW Prep",cls:"hwc",icon:"\uD83D\uDCA7",color:"#38bdf8"},
  heating_water:{label:"DHW Heat",cls:"hwc",icon:"\uD83D\uDCA7",color:"#38bdf8"},
  cooling:{label:"Cooling",cls:"cooling",icon:"\u2744",color:"#06b6d4"},
  cool_compressor_active:{label:"Cooling",cls:"cooling",icon:"\u2744",color:"#06b6d4"},
  deicing:{label:"De-icing",cls:"deicing",icon:"\u2744",color:"#a86ef5"},
  deicing_active:{label:"De-icing",cls:"deicing",icon:"\u2744",color:"#a86ef5"},
  error:{label:"Error",cls:"error",icon:"\u26A0",color:"#ef4444"},
};
function mapState(raw){
  if(!raw) return STATES.standby;
  const k=String(raw).toLowerCase().replace(/[\s\-]+/g,"_");
  if(STATES[k]) return STATES[k];
  if(k.includes("tuv")||k.includes("water")||k.includes("hwc")||k.includes("ohrev")) return STATES.hwc_compressor_active;
  if(k.includes("topi")||k.includes("heat")||k.includes("activ")) return STATES.heat_compressor_active;
  if(k.includes("cool")) return STATES.cooling;
  if(k.includes("deic")||k.includes("defrost")||k.includes("frost")) return STATES.deicing;
  if(k.includes("error")||k.includes("fault")) return STATES.error;
  return STATES.standby;
}
const HIST_SENSORS = [
  {id:"sensor.ebusd_ha_daemon_hmu_status01_temp",label:"Flow Temp",color:"#f97316",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_status01_temp_1",label:"Return Temp",color:"#4f7cf8",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_broadcast_outsidetemp",label:"Outside Temp",color:"#06b6d4",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_ctls2_roomtemp",label:"Room Temp",color:"#22c55e",unit:"°C"},
  {id:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",label:"DHW Storage",color:"#38bdf8",unit:"°C"},
  {id:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_utilization",label:"Comp Util",color:"#a86ef5",unit:"%"},
  {id:"sensor.ebusd_ha_daemon_hmu_yieldhcday",label:"HC Yield/day",color:"#f97316",unit:"kWh"},
  {id:"sensor.ebusd_ha_daemon_hmu_yieldhwcday",label:"DHW Yield/day",color:"#38bdf8",unit:"kWh"},
  {id:"sensor.ebusd_ha_daemon_hmu_currentconsumedpower",label:"Power Draw",color:"#ef4444",unit:"kW"},
  {id:"sensor.ebusd_ha_daemon_hmu_currentyieldpower",label:"Yield Power",color:"#22c55e",unit:"kW"},
  {id:"sensor.ebusd_ha_daemon_ctls2_roomhumidity",label:"Room Humidity",color:"#38bdf8",unit:"%"},
  {id:"sensor.protherm_water_pressure",label:"Water Pressure",color:"#14b8a6",unit:"bar"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundataairinlettemp",label:"Air Inlet Temp",color:"#06b6d4",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp",label:"Comp Inlet",color:"#f59e0b",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp",label:"Comp Outlet",color:"#ef4444",unit:"°C"},
  {id:"sensor.heating_ebusd_ha_daemon_hmu_vwziosetpoints_setpoint_flow",label:"Setpoint Flow",color:"#f97316",unit:"°C"},
];

export class App {
  constructor(root, ws) {
    this.root = root;
    this.ws = ws;
    this.sensors = {};
    this.mode = "standby";
    this.histSensor = HIST_SENSORS[0];
    this.histHours = 24;
    this.chart = null;
    this.diagram = null;
    this._render();
    this._bind();
  }

  _render() {
    const topbar = `
<header class="topbar">
  <div class="tb-brand">
    <div class="tb-logo">${SVG('<path d="M12 2C6 8 4 12 4 15a8 8 0 0 0 16 0c0-3-2-7-8-13z"/><path d="M12 15v-5"/>')}</div>
    <div>
      <div class="tb-title">Heat Pump</div>
      <div class="tb-sub">Genia Air Split HA&nbsp;7-5 &middot; MiPro Sense SRC 720</div>
    </div>
  </div>
  <nav class="tb-nav">
    <button class="nav-tab active" data-tab="overview">Overview</button>
    <button class="nav-tab" data-tab="history">History</button>
    <button class="nav-tab" data-tab="stats">Statistics</button>
  </nav>
  <div class="tb-right">
    <div id="state-pill" class="state-pill sp-standby"><span class="pdot"></span><span id="state-label">Standby</span></div>
    <div id="conn-dot" class="conn-dot offline" title="WebSocket"></div>
    <div id="ts-clock" class="ts-clock">--:--:--</div>
  </div>
</header>
<div class="prog-bar"><div class="prog-bar-inner"></div></div>`;

    const hero = `
<div id="hero-strip" class="hero-strip">
  <div class="hs-state">
    <div id="hs-icon" class="hs-icon">&#x25CF;</div>
    <div>
      <div id="hs-label" class="hs-label" style="color:var(--txt2)">Standby</div>
      <div id="hs-sub" class="hs-sub">System State</div>
      <div id="hs-czech" class="hs-czech">--</div>
    </div>
  </div>
  <div class="hs-temps">
    <div class="hs-temp"><div id="ht-flow" class="ht-val col-orange">--</div><div class="ht-unit col-orange">&#176;C</div><div class="ht-lbl">Flow</div></div>
    <div class="hs-temp"><div id="ht-return" class="ht-val col-sky">--</div><div class="ht-unit col-sky">&#176;C</div><div class="ht-lbl">Return</div></div>
    <div class="hs-temp"><div id="ht-delta" class="ht-val col-muted">--</div><div class="ht-unit col-muted">K</div><div class="ht-lbl">&#916;T</div></div>
    <div class="hs-temp"><div id="ht-outside" class="ht-val col-cyan">--</div><div class="ht-unit col-cyan">&#176;C</div><div class="ht-lbl">Outside</div></div>
    <div class="hs-temp"><div id="ht-room" class="ht-val col-green">--</div><div class="ht-unit col-green">&#176;C</div><div class="ht-lbl">Room</div></div>
    <div class="hs-temp"><div id="ht-dhw" class="ht-val col-sky">--</div><div class="ht-unit col-sky">&#176;C</div><div class="ht-lbl">DHW</div></div>
  </div>
  <div class="hs-cop-block">
    <div id="hs-cop" class="hs-cop-val">--</div>
    <div class="hs-cop-lbl">COP Live</div>
    <div id="hs-powers" class="hs-cop-sub">-- / -- kW</div>
  </div>
</div>`;

    const errBanner = `<div id="err-banner" class="err-banner hidden">&#9888; <span id="err-msg"></span></div>`;

    const diagram = `
<div class="diagram-section">
  <div class="diagram-wrap"><div id="diagram-root"></div></div>
</div>`;
    const cardHydro = `<div class="card card-orange">
  <div class="card-title">${ICON("therm")} Hydraulic Circuit</div>
  <div class="temp-pair">
    <div class="tp-block tp-orange" data-tip="Flow temperature"><div id="v-flow" class="tp-val">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Flow</div></div>
    <div class="tp-delta"><div id="v-delta" style="font-size:1.1rem;font-weight:700;color:var(--txt2)">--</div><div class="tp-delta-lbl">&#916;T K</div></div>
    <div class="tp-block tp-sky" data-tip="Return temperature"><div id="v-return" class="tp-val">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Return</div></div>
  </div>
  <div class="cell-grid cg-3">
    ${C("Target Flow","v-target-flow","&#176;C","hot")}${C("Setpoint Flow","v-setpt-flow","&#176;C","warm")}${C("HC1 Flow","v-hc1-flow","&#176;C","")}
    ${C("HC1 Desired","v-hc1-desired","&#176;C","warm")}${C("Weighted","v-weighted","&#176;C","")}${C("Flow Live","v-flow-live","&#176;C","hot")}
    ${C("Pump %","v-pump-pct","%","")}${C("Flow Rate","v-flow-rate","l/h","")}${C("Pressure","v-sys-press","bar","")}
    ${C("HC Pump","v-hc1-pump","","on")}${C("Circ Pump","v-circ-pump","","on")}${C("Pump State","v-pump-state","","on")}
  </div>
</div>`;

    const cardOutdoor = `<div class="card card-cyan">
  <div class="card-title">${ICON("wind")} Outdoor &amp; Refrigerant</div>
  <div class="temp-pair">
    <div class="tp-block tp-cyan" data-tip="Outside ambient"><div id="v-outside" class="tp-val">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Outside</div></div>
    <div class="tp-block" data-tip="Air inlet temp"><div id="v-airinlet" class="tp-val" style="color:var(--sky)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Air Inlet</div></div>
  </div>
  <div class="cell-grid cg-3">
    ${C("Avg Outside","v-outside-avg","&#176;C","cold")}${C("VWZIO Ext","v-vwzio-ext","&#176;C","cold")}${C("Source Out","v-src-out","&#176;C","")}
    ${C("Comp Inlet","v-comp-inlet","&#176;C","warm")}${C("Comp Outlet","v-comp-outlet","&#176;C","hot")}${C("EEV Outlet","v-eev","&#176;C","")}
    ${C("High Press","v-hi-press","bar","")}${C("Status02 T","v-s02-t","&#176;C","")}${C("Status02 T1","v-s02-t1","&#176;C","")}
  </div>
</div>`;

    const cardComp = `<div class="card card-purple">
  <div class="card-title">${ICON("power")} Compressor</div>
  <div class="util-heading">
    <div class="util-pct"><span id="v-util">--</span><span style="font-size:1.1rem;font-weight:600;color:var(--txt2)">%</span></div>
    <div class="util-step col-muted">Step <span id="v-speed">--</span></div>
  </div>
  <div class="util-bar-wrap"><div id="bar-util" class="util-bar" style="width:0%"></div></div>
  <canvas id="spark-util" class="spark" style="margin-top:0.3rem"></canvas>
  <div class="cell-grid cg-2" style="margin-top:0.3rem">
    ${C("Running","v-comp-running","","on")}${C("Op Mode","v-op-mode","","")}
    ${C("Status Code","v-status-code","","")}${C("HC Mode","v-hc-mode","","")}
    ${C("Status Flags","v-status-flags","","")}${C("Status16","v-status16","","")}
  </div>
  <div class="divider"></div>
  <div class="cell-grid cg-2" style="margin-top:0.1rem">
    ${C("Comp Hours","v-comp-h","h","")}${C("Starts","v-comp-starts","","")}
    ${C("Fan1 Hours","v-fan1-h","h","")}${C("HMU Hours","v-hmu-h","h","")}
  </div>
</div>`;

    const cardDHW = `<div class="card card-sky">
  <div class="card-title">${ICON("drop")} DHW / Water Tank</div>
  <div class="temp-pair">
    <div class="tp-block tp-sky" data-tip="DHW storage temp"><div id="v-dhw-stor" class="tp-val">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Storage</div></div>
    <div class="tp-block" data-tip="DHW target temp"><div id="v-dhw-tgt" class="tp-val" style="color:var(--blue)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Target</div></div>
  </div>
  <div class="cell-grid cg-3">
    ${C("CTLS2 Storage","v-ctls2-dhw","&#176;C","sky")}${C("DHW Flow","v-dhw-flow","&#176;C","")}${C("Flow Max","v-dhw-flow-max","&#176;C","")}
    ${C("HWC Mode","v-hwc-mode","","")}${C("SF Mode","v-hwc-sf","","")}${C("HWC Status","v-hwc-status","","")}
    ${C("Circ Pump","v-dhw-circ","","on")}${C("Reheating","v-dhw-reheat","","")}${C("HWC Enabled","v-hwc-enabled","","")}
  </div>
</div>`;

    const cardPower = `<div class="card card-green">
  <div class="card-title">${ICON("bolt")} Power &amp; COP</div>
  <div class="cop-row">
    <div style="display:flex;justify-content:center">
      <svg viewBox="0 0 140 95" width="140" height="95" style="overflow:visible">
        <defs><linearGradient id="cop-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ef4444"/><stop offset="0.33" stop-color="#f97316"/><stop offset="0.66" stop-color="#eab308"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs>
        <path d="M 15 83 A 55 55 0 0 1 125 83" fill="none" stroke="#111c30" stroke-width="13" stroke-linecap="round"/>
        <path id="cop-arc" d="M 15 83 A 55 55 0 0 1 125 83" fill="none" stroke="url(#cop-grad)" stroke-width="13" stroke-linecap="round" stroke-dasharray="0 173"/>
        <text x="70" y="72" text-anchor="middle" font-size="30" font-weight="800" fill="#f0f4fa" font-family="Inter,sans-serif" id="v-cop">--</text>
        <text x="70" y="84" text-anchor="middle" font-size="7" fill="#445566" letter-spacing="0.1em" font-family="Inter,sans-serif">COP LIVE</text>
        <text x="12" y="96" text-anchor="middle" font-size="7" fill="#2a3a4e">1</text>
        <text x="128" y="96" text-anchor="middle" font-size="7" fill="#2a3a4e">6</text>
      </svg>
    </div>
    <div>
      <div class="pw-row"><span class="pw-lbl">Yield</span><div class="pw-track"><div id="bar-yield" class="pw-fill" style="width:0%;background:#22c55e"></div></div><span class="pw-val col-green" id="v-yield-pwr">-- kW</span></div>
      <div class="pw-row"><span class="pw-lbl">Draw</span><div class="pw-track"><div id="bar-draw" class="pw-fill" style="width:0%;background:#ef4444"></div></div><span class="pw-val col-red" id="v-draw-pwr">-- kW</span></div>
      <div class="pw-row"><span class="pw-lbl">HMU Self</span><div class="pw-track"><div id="bar-hmu-p" class="pw-fill" style="width:0%;background:#a86ef5"></div></div><span class="pw-val col-purple" id="v-hmu-pwr">-- W</span></div>
      <canvas id="spark-power" class="spark" style="margin-top:0.25rem"></canvas>
    </div>
  </div>
  <div class="divider"></div>
  <div class="cell-grid cg-4">
    ${C("HC Today","v-hc-day","kWh","green")}${C("DHW Today","v-dhw-day","kWh","sky")}
    ${C("HC Month","v-hc-mon","kWh","green")}${C("DHW Month","v-dhw-mon","kWh","sky")}
  </div>
</div>`;

    const cardEbus = `<div class="card card-rose">
  <div class="card-title">${ICON("signal")} ebusd &amp; Bus Status</div>
  <div class="cell-grid cg-2">
    ${C("ebus Uptime","e-uptime","s","")}${C("Bus Scan","e-scan","","")}
    ${C("Signal","e-signal","","on")}${C("Running","e-running","","on")}
    ${C("DHW Req (TUV)","e-ohrev-tuv","","on")}${C("Heat Req","e-heat-req","","on")}
    ${C("HC This Month","e-hc-tm","kWh","green")}${C("DHW This Month","e-hwc-tm","kWh","sky")}
    ${C("HC Curve Adapt","e-curve-adapt","K","")}${C("Z1 Desired","e-z1-desired","&#176;C","")}
    ${C("Z1 Room","e-z1-room","&#176;C","green")}${C("Z1 Humidity","e-z1-hum","%","cold")}
    ${C("Total Energy","e-total-usage","kWh","yellow")}${C("Cool Yield","e-cool-total","kWh","")}
    ${C("VWZIO Counter","e-vw-cnt","","")}${C("SP Param","e-sp-param","","")}
  </div>
  <div class="divider"></div>
  <div style="display:flex;flex-direction:column;gap:0">
    ${SR("DHW Timer Mon","e-dhw-timer-s","","")}${SR("DHW Timer Mon End","e-dhw-timer-e","","")}
    ${SR("Setmode HC","e-setmode-hc","","")}${SR("Setmode Flow","e-setmode-flow","&#176;C","")}
    ${SR("Disable HC","e-disable-hc","","")}${SR("Status02 T2","e-s02t2","&#176;C","")}
  </div>
</div>`;
    const cardMiPro = `<div class="card card-yellow">
  <div class="card-title">${ICON("ctrl")} MiPro Sense SRC 720</div>
  <div class="cell-grid cg-2">
    ${C("Room Temp","v-room-temp","&#176;C","green")}${C("Humidity","v-humidity","%","cold")}
    ${C("Z1 Op Mode","v-z1-opmode","","")}${C("Z1 SF Mode","v-z1-sf","","")}
    ${C("Z1 Status","v-z1-status","","")}${C("Z1 Valve","v-z1-valve","","")}
    ${C("Z1 Manual","v-z1-manual","&#176;C","")}${C("Z1 Setback","v-z1-setback","&#176;C","")}
    ${C("HC1 Flow","v-ctls-flow","&#176;C","hot")}${C("HC1 Desired","v-ctls-desired","&#176;C","warm")}
    ${C("Heat Curve","v-heat-curve","","")}${C("Adapt Curve","v-adapt-curve","","")}
  </div>
</div>`;

    const cardEnv = `<div class="card card-teal">
  <div class="card-title">${ICON("home")} Environment &amp; System</div>
  <div class="temp-pair" style="margin-bottom:0.1rem">
    <div class="tp-block" style="border-color:rgba(20,184,166,0.2)"><div id="v-room2" class="tp-val" style="color:var(--green)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Room</div></div>
    <div class="tp-block" style="border-color:rgba(6,182,212,0.2)"><div id="v-outside2" class="tp-val" style="color:var(--cyan)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Outside</div></div>
    <div class="tp-block" style="border-color:rgba(20,184,166,0.2)"><div id="v-pressure" class="tp-val" style="color:var(--teal)">--</div><div class="tp-unit">bar</div><div class="tp-lbl">Pressure</div></div>
  </div>
  <div class="divider"></div>
  <div style="display:flex;flex-direction:column;gap:0;margin-top:0.15rem">
    ${SR("System State","si-stav","","")}
    ${SR("Heating (CZ)","si-topeni","","")}
    ${SR("Op Mode","si-op-mode","","")}
    ${SR("ebus Signal","si-signal","","col-green")}
    ${SR("ebus Running","si-running","","col-green")}
    ${SR("Z1 Op Mode","si-z1-op","","")}
    ${SR("HWC Mode","si-hwc-mode","","")}
  </div>
</div>`;
    const cardVWZIO = `<div class="card card-blue">
  <div class="card-title">${ICON("signal")} VWZIO Module</div>
  <div class="temp-pair">
    <div class="tp-block" style="border-color:rgba(249,115,22,0.2)"><div id="v-vwzio-flow" class="tp-val" style="color:var(--orange)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Flow</div></div>
    <div class="tp-block" style="border-color:rgba(79,124,248,0.2)"><div id="v-vwzio-return" class="tp-val" style="color:var(--blue)">--</div><div class="tp-unit">&#176;C</div><div class="tp-lbl">Return</div></div>
  </div>
  <div class="cell-grid cg-2">
    ${C("Ext Temp","v-vwzio-ext2","&#176;C","cold")}${C("DHW Temp","v-vwzio-dhw","&#176;C","sky")}
    ${C("Pump State","v-vwzio-pump","","on")}${C("CTLS Mode","v-ctls-mode","","")}
    ${C("CTLS Value","v-ctls-val","","")}${C("CTLS Count","v-ctls-cnt","","")}
    ${C("Setpt Flow","v-sp-flow","&#176;C","hot")}${C("Setpt Ret","v-sp-ret","&#176;C","sky")}
    ${C("Setpt 2","v-sp-2","&#176;C","")}${C("Setpt 3","v-sp-3","&#176;C","")}
    ${C("SP Param","v-sp-param","","")}${C("Energy Int","v-en-int","&#176;min","")}
  </div>
</div>`;

    const cardEnergy = `<div class="card card-green">
  <div class="card-title">${ICON("bolt")} Lifetime Energy</div>
  <div class="big-stat-row">
    <div class="big-stat"><div id="e-grand" class="big-stat-val col-green">--</div><div class="big-stat-unit">kWh</div><div class="big-stat-lbl">Total Yield</div></div>
    <div class="big-stat"><div id="e-elec" class="big-stat-val col-yellow">--</div><div class="big-stat-unit">kWh</div><div class="big-stat-lbl">Electricity</div></div>
    <div class="big-stat"><div id="e-cop-all" class="big-stat-val col-green">--</div><div class="big-stat-unit"></div><div class="big-stat-lbl">System COP</div></div>
  </div>
  <div class="divider"></div>
  ${ER("Heating (HC)","e-hc-t","kWh","#f97316","e-cop-hc")}
  ${ER("DHW (HWC)","e-hwc-t","kWh","#38bdf8","e-cop-hwc")}
  ${ER("Electric HC","e-el-hc","kWh","#f97316",null)}
  ${ER("Electric DHW","e-el-hwc","kWh","#38bdf8",null)}
  ${ER("HC Last Month","e-hc-lm","kWh","#f97316",null)}
  ${ER("DHW Last Month","e-hwc-lm","kWh","#38bdf8",null)}
  ${ER("Month State","e-mon-st","kWh","#4f7cf8",null)}
</div>`;

    const cardSettings = `<div class="card card-indigo">
  <div class="card-title">${ICON("gear")} HC1 / System Settings</div>
  ${SR("Max Flow Temp","s-max-flow","&#176;C","")}
  ${SR("Min Flow Temp","s-min-flow","&#176;C","")}
  ${SR("Summer Limit","s-summer","&#176;C","")}
  ${SR("Heat Curve","s-heat-curve","","")}
  ${SR("Curve Adapt","s-adapt","","")}
  ${SR("Room Modulation","s-room-mod","","")}
  ${SR("Setback Mode","s-setback","","")}
  ${SR("HC1 Status","s-hc1-status","","")}
  ${SR("Excess Temp","s-excess","K","")}
  ${SR("Outside Offset","s-outside-ofs","K","")}
  ${SR("DHW Desired","s-dhw-desired","&#176;C","")}
  ${SR("DHW Flow Max","s-dhw-flow-max","&#176;C","")}
</div>`;

    const cardRuntime = `<div class="card card-rose">
  <div class="card-title">${ICON("clock")} Runtime Statistics</div>
  <div class="big-stat-row" style="margin-bottom:0.3rem">
    <div class="big-stat"><div id="r-hmu-h" class="big-stat-val col-orange">--</div><div class="big-stat-unit">h</div><div class="big-stat-lbl">HMU Total</div></div>
    <div class="big-stat"><div id="r-comp-h" class="big-stat-val col-purple">--</div><div class="big-stat-unit">h</div><div class="big-stat-lbl">Compressor</div></div>
  </div>
  <div class="divider"></div>
  ${SR("HC Hours","r-hc-h","h","")}
  ${SR("DHW Hours","r-hwc-h","h","")}
  ${SR("Pump Hours","r-pump-h","h","")}
  ${SR("Fan1 Hours","r-fan1-h","h","")}
  ${SR("4-Port Valve","r-4port-h","h","")}
  ${SR("Comp Starts","r-starts","","")}
  ${SR("Starts/Day","r-starts-day","","")}
  ${SR("Fan1 Starts","r-fan1-starts","","")}
  ${SR("Pump Starts","r-pump-starts","","")}
</div>`;

    const histSidebar = HIST_SENSORS.map((s,i)=>`<button class="hist-sensor-btn${i===0?" active":""}" data-idx="${i}" style="color:${s.color}">${s.label}</button>`).join("");
    const histTimes = [[24,"24h"],[48,"48h"],[168,"7d"],[720,"30d"],[2160,"90d"],[8760,"1yr"]].map(([h,l])=>`<button class="hist-time-btn${h===24?" active":""}" data-h="${h}">${l}</button>`).join("");
    const histPanel = `
<div class="hist-layout">
  <div class="card hist-sidebar">${histSidebar}</div>
  <div class="card hist-chart-wrap">
    <div class="hist-time-row">${histTimes}</div>
    <canvas id="hist-canvas" class="hist-canvas"></canvas>
    <div class="hist-info" id="hist-status">Select a sensor above</div>
  </div>
</div>`;

    const statsPanel = `
<div class="stats-wrap">
  <div class="stats-grid">
    <div class="card card-orange">
      <div class="card-title">${ICON("therm")} Temperatures</div>
      ${SR("Flow Temp","st-flow","&#176;C","col-orange")}${SR("Return Temp","st-return","&#176;C","col-sky")}
      ${SR("Outside","st-outside","&#176;C","col-cyan")}${SR("Room","st-room","&#176;C","col-green")}
      ${SR("DHW Storage","st-dhw","&#176;C","col-sky")}${SR("Air Inlet","st-airinlet","&#176;C","col-cyan")}
      ${SR("Comp Inlet","st-comp-in","&#176;C","")}${SR("Comp Outlet","st-comp-out","&#176;C","")}
    </div>
    <div class="card card-purple">
      <div class="card-title">${ICON("power")} Compressor Detail</div>
      ${SR("Utilization","st-util","%","col-purple")}${SR("Speed Step","st-speed","","")}
      ${SR("Running","st-running","","col-green")}${SR("Op Mode","st-opmode","","")}
      ${SR("HC Mode","st-hcmode","","")}${SR("Comp Starts","st-starts","","")}
      ${SR("Comp Hours","st-comp-h","h","")}${SR("HMU Hours","st-hmu-h","h","")}
    </div>
    <div class="card card-green">
      <div class="card-title">${ICON("bolt")} Power &amp; Energy</div>
      ${SR("Yield Power","st-yield-p","kW","col-green")}${SR("Draw Power","st-draw-p","kW","col-red")}
      ${SR("COP Live","st-cop","","col-green")}${SR("HC Yield Total","st-hc-t","kWh","")}
      ${SR("DHW Yield Total","st-hwc-t","kWh","")}${SR("Electric Total","st-el-t","kWh","")}
      ${SR("HC Today","st-hc-day","kWh","")}${SR("DHW Today","st-dhw-day","kWh","")}
    </div>
    <div class="card card-sky">
      <div class="card-title">${ICON("drop")} DHW &amp; Water</div>
      ${SR("Storage Temp","st-dhw-stor","&#176;C","col-sky")}${SR("Target","st-dhw-tgt","&#176;C","col-blue")}
      ${SR("HWC Mode","st-hwc-mode","","")}${SR("HWC Status","st-hwc-status","","")}
      ${SR("Circ Pump","st-dhw-circ","","")}${SR("Reheating","st-dhw-reheat","","")}
      ${SR("DHW Enabled","st-dhw-en","","")}${SR("Water Pressure","st-pressure","bar","col-teal")}
    </div>
    <div class="card card-blue">
      <div class="card-title">${ICON("signal")} VWZIO &amp; Setpoints</div>
      ${SR("VWZIO Flow","st-vw-flow","&#176;C","col-orange")}${SR("VWZIO Return","st-vw-ret","&#176;C","col-sky")}
      ${SR("VWZIO DHW","st-vw-dhw","&#176;C","col-sky")}${SR("VWZIO Ext","st-vw-ext","&#176;C","col-cyan")}
      ${SR("Setpt Flow","st-sp-flow","&#176;C","")}${SR("Setpt Return","st-sp-ret","&#176;C","")}
      ${SR("CTLS Mode","st-ctls-mode","","")}${SR("CTLS Value","st-ctls-val","","")}
    </div>
    <div class="card card-teal">
      <div class="card-title">${ICON("home")} MiPro Sense</div>
      ${SR("Room Temp","st-room2","&#176;C","col-green")}${SR("Humidity","st-humid","%","")}
      ${SR("Z1 Op Mode","st-z1-op","","")}${SR("Z1 Status","st-z1-st","","")}
      ${SR("Z1 Valve","st-z1-valve","","")}${SR("HC1 Pump","st-hc1-pump","","")}
      ${SR("Heat Curve","st-heat-curve","","")}${SR("Adapt Curve","st-adapt","","")}
    </div>
  </div>
</div>`;

    this.root.innerHTML =
      topbar + hero + errBanner +
      `<div id="tab-overview" class="tab-panel active">` +
        diagram +
        `<div class="content-wrap">` +
          `<div class="grid-row row-4">${cardHydro}${cardOutdoor}${cardComp}${cardDHW}</div>` +
          `<div class="grid-row row-4">${cardPower}${cardEbus}${cardMiPro}${cardEnv}</div>` +
          `<div class="grid-row row-4">${cardVWZIO}${cardEnergy}${cardSettings}${cardRuntime}</div>` +
        `</div>` +
      `</div>` +
      `<div id="tab-history" class="tab-panel">${histPanel}</div>` +
      `<div id="tab-stats" class="tab-panel">${statsPanel}</div>` +
      `<footer class="footer"><span>Genia Air Split HA&nbsp;7-5 STB &middot; ebusd live &middot; eBUS C6 at&nbsp;192.168.82.65</span><span id="footer-ts">--</span></footer>`;
  }
  _bind() {
    this.root.querySelectorAll(".nav-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".nav-tab").forEach(b => b.classList.remove("active"));
        this.root.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
        if (btn.dataset.tab === "history") this._loadHistory();
      });
    });
    this.root.querySelectorAll(".hist-sensor-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".hist-sensor-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.histSensor = HIST_SENSORS[parseInt(btn.dataset.idx)];
        this._loadHistory();
      });
    });
    this.root.querySelectorAll(".hist-time-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        this.root.querySelectorAll(".hist-time-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        this.histHours = parseInt(btn.dataset.h);
        this._loadHistory();
      });
    });
    this.ws.on("sensors", data => {
      this.sensors = data.sensors || {};
      this._update(this.sensors, data.sparklines);
      const cd = $("conn-dot"); if (cd) cd.classList.remove("offline");
    });
    this.ws.on("connection", data => {
      const cd = $("conn-dot");
      if (cd) cd.classList.toggle("offline", !data.connected);
    });
    const dr = $("diagram-root");
    if (dr) this.diagram = new SystemDiagram(dr);
    const hc = $("hist-canvas");
    if (hc) this.chart = new HistoryChart(hc);
  }

  _update(s, sp) {
    const now = new Date();
    st("ts-clock", now.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"}));
    st("footer-ts", "Updated " + now.toLocaleString());

    const rawState = s.op_mode?.value || s.stav_systemu?.value || s.status_code?.value || "";
    const sm = mapState(rawState);
    this.mode = sm.cls;
    const pill = $("state-pill"); if (pill) pill.className = "state-pill sp-" + sm.cls;
    st("state-label", sm.icon + " " + sm.label);
    const hs = $("hero-strip"); if (hs) hs.className = "hero-strip hs-" + sm.cls;
    st("hs-icon", sm.icon);
    const lbl = $("hs-label"); if (lbl) { lbl.textContent = sm.label; lbl.style.color = sm.color; }
    st("hs-sub", fsv(s.stav_topeni?.value) !== "--" ? fsv(s.stav_topeni?.value) : "System State");
    st("hs-czech", fsv(s.stav_systemu?.value) !== "--" ? fsv(s.stav_systemu?.value) : "");

    // Hero temps
    st("ht-flow",    f1(s.flow_temp?.value));
    st("ht-return",  f1(s.return_temp?.value));
    const ft = parseFloat(s.flow_temp?.value), rt = parseFloat(s.return_temp?.value);
    if (!isNaN(ft) && !isNaN(rt)) {
      const dt = ft - rt;
      const dte = $("ht-delta");
      if (dte) { dte.textContent = (dt > 0 ? "+" : "") + dt.toFixed(1); dte.style.color = Math.abs(dt) > 5 ? "var(--orange)" : Math.abs(dt) > 2 ? "#f59e0b" : "var(--txt2)"; }
    }
    st("ht-outside", f1(s.outside_temp?.value));
    st("ht-room",    f1(s.room_temp?.value));
    st("ht-dhw",     f1(s.hwc_storage_temp?.value));

    // COP hero
    const yv = parseFloat(s.yield_power?.value), cv = parseFloat(s.consumed_power?.value);
    const copVal = (yv > 0 && cv > 0.05) ? (yv / cv) : null;
    st("hs-cop", copVal ? copVal.toFixed(2) : "--");
    st("hs-powers", f1(yv) + " / " + f1(cv) + " kW");

    // Error banner
    const err = s.current_error?.value;
    const eb = $("err-banner");
    if (eb) {
      if (err && err !== "0" && err !== "unknown" && err !== "--") {
        $("err-msg").textContent = "Active error code: " + err;
        eb.classList.remove("hidden");
      } else eb.classList.add("hidden");
    }

    // Hydraulic
    set("v-flow",     f1(s.flow_temp?.value)        + '<span class="cu"> &#176;C</span>');
    set("v-return",   f1(s.return_temp?.value)       + '<span class="cu"> &#176;C</span>');
    if (!isNaN(ft) && !isNaN(rt)) {
      const dt = ft - rt;
      const dv = $("v-delta");
      if (dv) { dv.textContent = (dt > 0 ? "+" : "") + dt.toFixed(1); dv.style.color = Math.abs(dt) > 5 ? "var(--orange)" : Math.abs(dt) > 2 ? "#f59e0b" : "var(--txt3)"; }
    }
    set("v-target-flow",  f1(s.flow_temp_target?.value)    + '<span class="cu"> &#176;C</span>');
    set("v-setpt-flow",   f1(s.setpoint_flow?.value)       + '<span class="cu"> &#176;C</span>');
    set("v-hc1-flow",     f1(s.hc1_flow_temp?.value)       + '<span class="cu"> &#176;C</span>');
    set("v-hc1-desired",  f1(s.hc1_flow_desired?.value,2)  + '<span class="cu"> &#176;C</span>');
    set("v-weighted",     f1(s.weighted_supply?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-flow-live",    f1(s.flow_temp_live?.value)       + '<span class="cu"> &#176;C</span>');
    set("v-pump-pct",     f1(s.building_pump_pct?.value,0)  + '<span class="cu"> %</span>');
    set("v-flow-rate",    f1(s.building_flow_rate?.value,0) + '<span class="cu"> l/h</span>');
    set("v-sys-press",    f1(s.water_pressure?.value)       + '<span class="cu"> bar</span>');
    st("v-hc1-pump",   fsv(s.hc1_pump_status?.value));
    st("v-circ-pump",  fsv(s.circ_pump?.value));
    st("v-pump-state", fsv(s.pump_state?.value));

    // Outdoor
    set("v-outside",     f1(s.outside_temp?.value)       + '<span class="cu"> &#176;C</span>');
    set("v-airinlet",    f1(s.air_inlet_temp?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-outside-avg", f1(s.outside_temp_avg?.value)    + '<span class="cu"> &#176;C</span>');
    set("v-vwzio-ext",   f1(s.vwzio_outside?.value)       + '<span class="cu"> &#176;C</span>');
    set("v-src-out",     f1(s.source_temp_out?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-comp-inlet",  f1(s.compressor_inlet?.value,2)   + '<span class="cu"> &#176;C</span>');
    set("v-comp-outlet", f1(s.compressor_outlet?.value,2)  + '<span class="cu"> &#176;C</span>');
    set("v-eev",         f1(s.eev_outlet?.value,2)         + '<span class="cu"> &#176;C</span>');
    set("v-hi-press",    f1(s.high_pressure?.value,2)      + '<span class="cu"> bar</span>');
    set("v-s02-t",       f1(s.hmu_s02_temp?.value)         + '<span class="cu"> &#176;C</span>');
    set("v-s02-t1",      f1(s.hmu_s02_temp1?.value)        + '<span class="cu"> &#176;C</span>');

    // Compressor
    const util = parseFloat(s.compressor_util?.value);
    st("v-util",   isNaN(util) ? "--" : Math.round(util));
    st("v-speed",  fsv(s.compressor_speed?.value));
    const bu = $("bar-util"); if (bu) bu.style.width = isNaN(util) ? "0%" : util + "%";
    st("v-comp-running", fsv(s.compressor_running?.value));
    st("v-op-mode",      fsv(s.op_mode?.value));
    st("v-status-code",  fsv(s.status_code?.value));
    st("v-hc-mode",      fsv(s.hc_mode?.value));
    st("v-status-flags", fsv(s.status_flags?.value));
    st("v-status16",     fsv(s.status16?.value));
    set("v-comp-h",      fi(s.compressor_hours?.value)  + '<span class="cu"> h</span>');
    set("v-comp-starts", fi(s.compressor_starts?.value) + "");
    set("v-fan1-h",      fi(s.fan1_hours?.value)        + '<span class="cu"> h</span>');
    set("v-hmu-h",       fi(s.hmu_total_hours?.value)   + '<span class="cu"> h</span>');

    // DHW
    set("v-dhw-stor",     f1(s.hwc_storage_temp?.value)  + '<span class="cu"> &#176;C</span>');
    set("v-dhw-tgt",      f1(s.hwc_desired?.value,0)     + '<span class="cu"> &#176;C</span>');
    set("v-ctls2-dhw",    f1(s.hwc_storage_ctls2?.value) + '<span class="cu"> &#176;C</span>');
    set("v-dhw-flow",     f1(s.hwc_flow_temp?.value)     + '<span class="cu"> &#176;C</span>');
    set("v-dhw-flow-max", f1(s.hwc_flow_max?.value,0)    + '<span class="cu"> &#176;C</span>');
    st("v-hwc-mode",    fsv(s.hwc_mode?.value));
    st("v-hwc-sf",      fsv(s.hwc_sf_mode?.value));
    st("v-hwc-status",  fsv(s.hwc_status?.value));
    st("v-dhw-circ",    fsv(s.hwc_circ_pump?.value));
    st("v-dhw-reheat",  fsv(s.hwc_reheating?.value));
    st("v-hwc-enabled", fsv(s.hwc_enabled?.value));

    // Power & COP
    const yp = parseFloat(s.yield_power?.value), dp = parseFloat(s.consumed_power?.value);
    const hmuP = parseFloat(s.hmu_self_power?.value);
    const cop = (yp > 0 && dp > 0.05) ? yp / dp : null;
    st("v-cop", cop ? cop.toFixed(2) : "--");
    const arc = $("cop-arc");
    if (arc && cop) { const c = Math.min(6, Math.max(1, cop)); arc.setAttribute("stroke-dasharray", (((c-1)/5)*173).toFixed(1) + " 173"); }
    st("v-yield-pwr", (isNaN(yp) ? "--" : yp.toFixed(2)) + " kW");
    const by = $("bar-yield"); if (by) by.style.width = isNaN(yp) ? "0%" : pct(yp, 10);
    st("v-draw-pwr",  (isNaN(dp) ? "--" : dp.toFixed(2)) + " kW");
    const bd = $("bar-draw"); if (bd) bd.style.width = isNaN(dp) ? "0%" : pct(dp, 10);
    const hmuW = isNaN(hmuP) ? null : hmuP * 1000;
    st("v-hmu-pwr", hmuW ? hmuW.toFixed(0) + " W" : "--");
    const bh = $("bar-hmu-p"); if (bh) bh.style.width = hmuW ? pct(hmuW, 500) : "0%";
    set("v-hc-day",  fi(s.yield_hc_today?.value)  + '<span class="cu"> kWh</span>');
    set("v-dhw-day", fi(s.yield_hwc_today?.value) + '<span class="cu"> kWh</span>');
    set("v-hc-mon",  fi(s.yield_hc_month?.value)  + '<span class="cu"> kWh</span>');
    set("v-dhw-mon", fi(s.yield_hwc_month?.value) + '<span class="cu"> kWh</span>');

    // MiPro
    set("v-room-temp",   f1(s.room_temp?.value,1)        + '<span class="cu"> &#176;C</span>');
    set("v-humidity",    fi(s.room_humidity?.value)       + '<span class="cu"> %</span>');
    st("v-z1-opmode",  fsv(s.z1_op_mode?.value));
    st("v-z1-sf",      fsv(s.z1_sf_mode?.value));
    st("v-z1-status",  fsv(s.z1_status?.value));
    st("v-z1-valve",   fsv(s.z1_valve_status?.value));
    set("v-z1-manual",   f1(s.z1_temp_desired?.value,0) + '<span class="cu"> &#176;C</span>');
    set("v-z1-setback",  f1(s.hc1_min_flow?.value,0)    + '<span class="cu"> &#176;C</span>');
    set("v-ctls-flow",   f1(s.hc1_flow_temp?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-ctls-desired",f1(s.hc1_flow_desired?.value,2) + '<span class="cu"> &#176;C</span>');
    st("v-heat-curve",  fsv(s.heat_curve?.value));
    st("v-adapt-curve", fsv(s.adapt_heat_curve?.value));

    // Env/System
    set("v-room2",    f1(s.room_temp?.value,1)   + '<span class="cu"> &#176;C</span>');
    set("v-outside2", f1(s.outside_temp?.value)  + '<span class="cu"> &#176;C</span>');
    set("v-pressure", f1(s.water_pressure?.value)+ '<span class="cu"> bar</span>');
    st("si-stav",     fsv(s.stav_systemu?.value));
    st("si-topeni",   fsv(s.stav_topeni?.value));
    st("si-op-mode",  fsv(s.op_mode?.value));
    st("si-signal",   fsv(s.signal?.value));
    st("si-running",  fsv(s.running?.value));
    st("si-z1-op",    fsv(s.z1_op_mode?.value));
    st("si-hwc-mode", fsv(s.hwc_mode?.value));

    // VWZIO
    set("v-vwzio-flow",   f1(s.vwzio_flow?.value)   + '<span class="cu"> &#176;C</span>');
    set("v-vwzio-return", f1(s.vwzio_return?.value) + '<span class="cu"> &#176;C</span>');
    set("v-vwzio-ext2",   f1(s.vwzio_outside?.value)+ '<span class="cu"> &#176;C</span>');
    set("v-vwzio-dhw",    f1(s.vwzio_dhw?.value)    + '<span class="cu"> &#176;C</span>');
    st("v-vwzio-pump", fsv(s.vwzio_pump?.value));
    st("v-ctls-mode",  fsv(s.ctls_status_mode?.value));
    st("v-ctls-val",   fsv(s.ctls_status_value?.value));
    st("v-ctls-cnt",   "");
    set("v-sp-flow",   f1(s.setpoint_flow?.value)   + '<span class="cu"> &#176;C</span>');
    set("v-sp-ret",    f1(s.setpoint_return?.value) + '<span class="cu"> &#176;C</span>');
    set("v-sp-2",      f1(s.setpoint_2?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-sp-3",      f1(s.setpoint_3?.value)      + '<span class="cu"> &#176;C</span>');
    set("v-en-int",    fi(s.energy_integral?.value) + '<span class="cu"> &#176;min</span>');

    // Lifetime energy
    const hcTot  = parseFloat(s.yield_hc_total?.value)  || 0;
    const hwcTot = parseFloat(s.yield_hwc_total?.value) || 0;
    const grand  = hcTot + hwcTot;
    const elTot  = parseFloat(s.electric_total?.value)  || 0;
    const elHC   = parseFloat(s.electric_hc?.value)     || 0;
    const elHWC  = parseFloat(s.electric_hwc?.value)    || 0;
    set("e-grand",  fi(grand)  + '<span class="su"> kWh</span>');
    set("e-elec",   fi(elTot)  + '<span class="su"> kWh</span>');
    st("e-cop-all", (grand > 100 && elTot > 10) ? (grand/elTot).toFixed(2) : "--");
    set("e-hc-t",   fi(hcTot)  + '<span class="su"> kWh</span>');
    set("e-hwc-t",  fi(hwcTot) + '<span class="su"> kWh</span>');
    set("e-el-hc",  fi(elHC)   + '<span class="su"> kWh</span>');
    set("e-el-hwc", fi(elHWC)  + '<span class="su"> kWh</span>');
    set("e-hc-lm",  fi(s.yield_hc_lastmonth?.value)  + '<span class="su"> kWh</span>');
    set("e-hwc-lm", fi(s.yield_hwc_lastmonth?.value) + '<span class="su"> kWh</span>');
    set("e-mon-st", fi(s.month_energy_state?.value)  + '<span class="su"> kWh</span>');
    st("e-cop-hc",  (hcTot > 100 && elHC > 10)   ? " COP " + (hcTot/elHC).toFixed(2)   : "");
    st("e-cop-hwc", (hwcTot > 100 && elHWC > 10)  ? " COP " + (hwcTot/elHWC).toFixed(2) : "");

    // HC1 Settings
    set("s-max-flow",    fi(s.hc1_max_flow?.value)     + '<span class="su"> &#176;C</span>');
    set("s-min-flow",    fi(s.hc1_min_flow?.value)     + '<span class="su"> &#176;C</span>');
    set("s-summer",      fi(s.hc1_summer_limit?.value) + '<span class="su"> &#176;C</span>');
    st("s-heat-curve",   fsv(s.heat_curve?.value));
    st("s-adapt",        fsv(s.adapt_heat_curve?.value));
    st("s-room-mod",     fsv(s.hc1_room_modulation?.value));
    st("s-setback",      fsv(s.hc1_setback_mode?.value));
    st("s-hc1-status",   fsv(s.hc1_status?.value));
    set("s-excess",      f1(s.hc1_excess_temp?.value)      + '<span class="su"> K</span>');
    set("s-outside-ofs", f1(s.offset_outside_temp?.value)  + '<span class="su"> K</span>');
    set("s-dhw-desired", fi(s.hwc_desired?.value)          + '<span class="su"> &#176;C</span>');
    set("s-dhw-flow-max",fi(s.hwc_flow_max?.value)         + '<span class="su"> &#176;C</span>');

    // Runtime
    const hmuH   = parseFloat(s.hmu_total_hours?.value)    || 0;
    const compH  = parseFloat(s.compressor_hours?.value)   || 0;
    const starts = parseFloat(s.compressor_starts?.value)  || 0;
    set("r-hmu-h",  fi(hmuH)  + '<span class="big-stat-unit"> h</span>');
    set("r-comp-h", fi(compH) + '<span class="big-stat-unit"> h</span>');
    set("r-hc-h",    fi(s.hc_hours?.value)      + '<span class="su"> h</span>');
    set("r-hwc-h",   fi(s.hwc_hours?.value)     + '<span class="su"> h</span>');
    set("r-pump-h",  fi(s.pump_hours?.value)    + '<span class="su"> h</span>');
    set("r-fan1-h",  fi(s.fan1_hours?.value)    + '<span class="su"> h</span>');
    set("r-4port-h", fi(s.valve4port_hours?.value) + '<span class="su"> h</span>');
    st("r-starts",    fi(starts));
    st("r-starts-day",(hmuH > 24 && starts > 0) ? (starts/(hmuH/24)).toFixed(1) : "--");
    set("r-fan1-starts",  fi(s.fan1_starts?.value)         + "");
    set("r-pump-starts",  fi(s.pump_circuit_starts?.value) + "");

    // ebusd & Bus card
    const up = parseFloat(s.ebusd_uptime?.value);
    set("e-uptime", isNaN(up) ? "--" : (up > 86400 ? (up/86400).toFixed(1)+"d" : up > 3600 ? (up/3600).toFixed(1)+"h" : Math.round(up)+"s") + '<span class="cu"> </span>');
    st("e-scan",       fsv(s.ebusd_scan?.value));
    st("e-signal",     fsv(s.signal?.value));
    st("e-running",     fsv(s.running?.value));
    st("e-ohrev-tuv",   fsv(s.ohrev_tuv?.value));
    st("e-heat-req",    fsv(s.pozadavek_topeni?.value));
    set("e-hc-tm",     fi(s.yield_hc_thismonth?.value)  + '<span class="cu"> kWh</span>');
    set("e-hwc-tm",    fi(s.yield_hwc_thismonth?.value) + '<span class="cu"> kWh</span>');
    set("e-curve-adapt", f1(s.hc1_heatcurve_adapt?.value,1) + '<span class="cu"> K</span>');
    set("e-z1-desired",  f1(s.z1_temp_desired_actual?.value,0) + '<span class="cu"> &#176;C</span>');
    set("e-z1-room",     f1(s.z1_room_temp?.value,1)      + '<span class="cu"> &#176;C</span>');
    set("e-z1-hum",      fi(s.z1_room_humidity?.value)     + '<span class="cu"> %</span>');
    set("e-total-usage", fi(s.total_energy_usage?.value)    + '<span class="cu"> kWh</span>');
    set("e-cool-total",  fi(s.yield_cool_total?.value)     + '<span class="cu"> kWh</span>');
    st("e-vw-cnt",     fi(s.vwzio_ctls_counter?.value));
    st("e-sp-param",   fsv(s.vwzio_sp_param?.value));
    st("e-dhw-timer-s", fsv(s.hwc_timer_mon_start?.value));
    st("e-dhw-timer-e", fsv(s.hwc_timer_mon_end?.value));
    st("e-setmode-hc",  fsv(s.setmode_hcmode?.value));
    set("e-setmode-flow", f1(s.setmode_flowtmp?.value,1) + '<span class="su"> &#176;C</span>');
    st("e-disable-hc",  fsv(s.setmode_disable_hc?.value));
    set("e-s02t2",     f1(s.status02_temp2?.value,1) + '<span class="su"> &#176;C</span>');
    // Stats tab mirror
    st("st-flow",       f1(s.flow_temp?.value)         + " &#176;C");
    st("st-return",     f1(s.return_temp?.value)        + " &#176;C");
    st("st-outside",    f1(s.outside_temp?.value)       + " &#176;C");
    st("st-room",       f1(s.room_temp?.value,1)         + " &#176;C");
    st("st-dhw",        f1(s.hwc_storage_temp?.value)   + " &#176;C");
    st("st-airinlet",   f1(s.air_inlet_temp?.value)      + " &#176;C");
    st("st-comp-in",    f1(s.compressor_inlet?.value,2)  + " &#176;C");
    st("st-comp-out",   f1(s.compressor_outlet?.value,2) + " &#176;C");
    st("st-util",       isNaN(util) ? "--" : util + " %");
    st("st-speed",      fsv(s.compressor_speed?.value));
    st("st-running",    fsv(s.compressor_running?.value));
    st("st-opmode",     fsv(s.op_mode?.value));
    st("st-hcmode",     fsv(s.hc_mode?.value));
    st("st-starts",     fi(starts));
    st("st-comp-h",     fi(compH) + " h");
    st("st-hmu-h",      fi(hmuH)  + " h");
    st("st-yield-p",    (isNaN(yp) ? "--" : yp.toFixed(2)) + " kW");
    st("st-draw-p",     (isNaN(dp) ? "--" : dp.toFixed(2)) + " kW");
    st("st-cop",        cop ? cop.toFixed(2) : "--");
    st("st-hc-t",       fi(hcTot)  + " kWh");
    st("st-hwc-t",      fi(hwcTot) + " kWh");
    st("st-el-t",       fi(elTot)  + " kWh");
    st("st-hc-day",     fi(s.yield_hc_today?.value)  + " kWh");
    st("st-dhw-day",    fi(s.yield_hwc_today?.value) + " kWh");
    st("st-dhw-stor",   f1(s.hwc_storage_temp?.value) + " &#176;C");
    st("st-dhw-tgt",    fi(s.hwc_desired?.value)      + " &#176;C");
    st("st-hwc-mode",   fsv(s.hwc_mode?.value));
    st("st-hwc-status", fsv(s.hwc_status?.value));
    st("st-dhw-circ",   fsv(s.hwc_circ_pump?.value));
    st("st-dhw-reheat", fsv(s.hwc_reheating?.value));
    st("st-dhw-en",     fsv(s.hwc_enabled?.value));
    st("st-pressure",   f1(s.water_pressure?.value) + " bar");
    st("st-vw-flow",    f1(s.vwzio_flow?.value)   + " &#176;C");
    st("st-vw-ret",     f1(s.vwzio_return?.value) + " &#176;C");
    st("st-vw-dhw",     f1(s.vwzio_dhw?.value)    + " &#176;C");
    st("st-vw-ext",     f1(s.vwzio_outside?.value) + " &#176;C");
    st("st-sp-flow",    f1(s.setpoint_flow?.value)   + " &#176;C");
    st("st-sp-ret",     f1(s.setpoint_return?.value) + " &#176;C");
    st("st-ctls-mode",  fsv(s.ctls_status_mode?.value));
    st("st-ctls-val",   fsv(s.ctls_status_value?.value));
    st("st-room2",      f1(s.room_temp?.value,1) + " &#176;C");
    st("st-humid",      fi(s.room_humidity?.value) + " %");
    st("st-z1-op",      fsv(s.z1_op_mode?.value));
    st("st-z1-st",      fsv(s.z1_status?.value));
    st("st-z1-valve",   fsv(s.z1_valve_status?.value));
    st("st-hc1-pump",   fsv(s.hc1_pump_status?.value));
    st("st-heat-curve", fsv(s.heat_curve?.value));
    st("st-adapt",      fsv(s.adapt_heat_curve?.value));

    // Sparklines
    if (sp) {
      this._spark("spark-util",  sp.compressor_util, "#a86ef5");
      this._spark("spark-power", sp.yield_power,     "#22c55e");
    }
    if (this.diagram) this.diagram.update(s, this.mode);
  }

  _spark(id, data, color) {
    const c = $(id);
    if (!c || !data || data.length < 3) return;
    const dpr = window.devicePixelRatio || 1;
    const W = c.offsetWidth || 220, H = 28;
    c.width = W * dpr; c.height = H * dpr;
    c.style.width = W + "px"; c.style.height = H + "px";
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);
    const vals = data.map(d => d.v);
    const mn = Math.min(...vals), mx = Math.max(...vals), rng = mx - mn || 1;
    const pts = vals.map((v,i) => [i/(vals.length-1)*W, H - ((v-mn)/rng)*(H-4) - 2]);
    const r=parseInt(color.slice(1,3),16),g=parseInt(color.slice(3,5),16),b=parseInt(color.slice(5,7),16);
    const gr = ctx.createLinearGradient(0,0,0,H);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.35)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath();
    ctx.fillStyle = gr; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.lineJoin = "round"; ctx.stroke();
  }

  async _loadHistory() {
    const hs = this.histSensor;
    const statusEl = $("hist-status");
    if (statusEl) statusEl.textContent = "Loading " + hs.label + "...";
    try {
      const r = await fetch("/api/history/" + encodeURIComponent(hs.id) + "?hours=" + this.histHours);
      const d = await r.json();
      const pts = Array.isArray(d) ? d.filter(p => p.state !== "unavailable" && p.state !== "unknown" && !isNaN(parseFloat(p.state))) : [];
      if (this.chart) this.chart.draw(pts, {label:hs.label, color:hs.color, unit:hs.unit});
      if (statusEl) statusEl.textContent = pts.length.toLocaleString() + " points \u00B7 " + hs.label + " \u00B7 last " + this.histHours + "h";
    } catch(e) {
      if (statusEl) statusEl.textContent = "Error: " + e.message;
    }
  }

  start() {}
}