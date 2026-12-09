import { SystemDiagram } from "./SystemDiagram.js";
import { HistoryChart } from "./Charts.js";
import "../styles/main.css";

const SM = {
  standby:{label:"Standby",cls:"standby",icon:"&#9675;"},
  ready:{label:"Ready",cls:"ready",icon:"&#9678;"},
  off:{label:"Off",cls:"standby",icon:"&#9675;"},
  heating:{label:"Heating",cls:"heating",icon:"&#128293;"},
  heat_compressor_active:{label:"Heating",cls:"heating",icon:"&#128293;"},
  heat_prerun:{label:"Pre-heat",cls:"heating",icon:"&#128293;"},
  active:{label:"Heating",cls:"heating",icon:"&#128293;"},
  hwc_compressor_active:{label:"DHW Heating",cls:"hwc",icon:"&#128167;"},
  hwc_prerun:{label:"DHW Prep",cls:"hwc",icon:"&#128167;"},
  hwc_immersion_heater_active:{label:"Immersion",cls:"hwc",icon:"&#128167;"},
  heating_water:{label:"DHW",cls:"hwc",icon:"&#128167;"},
  cooling:{label:"Cooling",cls:"cooling",icon:"&#10052;"},
  cool_compressor_active:{label:"Cooling",cls:"cooling",icon:"&#10052;"},
  deicing:{label:"De-icing",cls:"deicing",icon:"&#10052;"},
  deicing_active:{label:"De-icing",cls:"deicing",icon:"&#10052;"},
  error:{label:"Error",cls:"error",icon:"&#9888;"},
};
function mapState(r){
  if(!r) return SM.standby;
  const k=String(r).toLowerCase().replace(/[\s\-]+/g,"_");
  if(SM[k]) return SM[k];
  if(k.includes("tuv")||k.includes("water")||k.includes("hwc")) return SM.hwc_compressor_active;
  if(k.includes("topi")||k.includes("heat")||k.includes("activ")) return SM.heat_compressor_active;
  if(k.includes("cool")) return SM.cool_compressor_active;
  if(k.includes("deic")||k.includes("defrost")||k.includes("frost")) return SM.deicing;
  if(k.includes("error")||k.includes("fault")) return SM.error;
  return SM.standby;
}

const f1=(v,d=1)=>(v==null||v===""||v==="unknown"||isNaN(Number(v)))?"--":Number(v).toFixed(d);
const fi=v=>(v==null||isNaN(Number(v)))?"--":Math.round(Number(v)).toLocaleString();
const fsv=v=>(v==null||v===""||v==="unknown")?"--":String(v);
const $=(id)=>document.getElementById(id);
function set(id,html){const el=$(id);if(el)el.innerHTML=html;}
function st(id,v){const el=$(id);if(el)el.textContent=v;}
function cls(id,c){const el=$(id);if(el)el.classList.add(c);}

// cell generator: label, element id, unit, color-class
const C=(lbl,id,unit,cc)=>`<div class="dc ${cc||""}"><div class="dl">${lbl}</div><div class="dv" id="${id}">--${unit?`<span class="du">${unit}</span>`:""}</div></div>`;
// big value block
const BIG=(lbl,id,cc,unit,sm)=>`<div class="temp-col"><div class="lbl-xs">${lbl}</div><div class="${sm?"bv-sm":"bv"} ${cc}" id="${id}">--<span class="u">${unit}</span></div></div>`;
const IC={
  temp:'<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
  cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
  comp:'<circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>',
  drop:'<path d="M12 2C6 8 4 12 4 15a8 8 0 0 0 16 0c0-3-2-7-8-13z"/>',
  bolt:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  ctrl:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6M9 12h6M9 15h4"/>',
  home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  box:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-4 0v2M12 12v5"/>',
  chart:'<path d="M12 20V10M6 20V16M18 20V4"/>',
  clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>',
};
const SVG=(key)=>`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${IC[key]}</svg>`;
const CARD=(accent,title,icon,inner)=>`<div class="card ${accent}"><div class="card-title">${SVG(icon)}${title}</div>${inner}</div>`;

const HS=[
  {id:"sensor.ebusd_ha_daemon_hmu_status01_temp",label:"Flow Temp",color:"#f97316",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_status01_temp_1",label:"Return Temp",color:"#3b82f6",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_broadcast_outsidetemp",label:"Outside Temp",color:"#06b6d4",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_ctls2_roomtemp",label:"Room Temp",color:"#22c55e",unit:"°C"},
  {id:"sensor.heating_ebusd_ha_daemon_vwzio_status01_temp_4",label:"DHW Storage",color:"#38bdf8",unit:"°C"},
  {id:"sensor.heating_ebusd_ha_daemon_hmu_hmurunstate_utilization",label:"Comp Util",color:"#a855f7",unit:"%"},
  {id:"sensor.ebusd_ha_daemon_hmu_yieldhcday",label:"Heat Yield/day",color:"#f97316",unit:"kWh"},
  {id:"sensor.ebusd_ha_daemon_hmu_yieldhwcday",label:"DHW Yield/day",color:"#38bdf8",unit:"kWh"},
  {id:"sensor.ebusd_ha_daemon_hmu_currentconsumedpower",label:"Power Draw",color:"#ef4444",unit:"kW"},
  {id:"sensor.ebusd_ha_daemon_hmu_currentyieldpower",label:"Yield Power",color:"#22c55e",unit:"kW"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundataairinlettemp",label:"Air Inlet",color:"#0ea5e9",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundatacompressorinlettemp",label:"Comp Inlet",color:"#8b5cf6",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundatacompressoroutlettemp",label:"Comp Outlet",color:"#f43f5e",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_supplytempweighted",label:"Weighted Supply",color:"#fbbf24",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_ctls2_hc1flowtempdesired",label:"Flow Setpoint",color:"#fb923c",unit:"°C"},
  {id:"sensor.ebusd_ha_daemon_hmu_rundatabuildingcpumppower",label:"Pump Power",color:"#4ade80",unit:"%"},
];

export class App {
  constructor(root,ws){
    this.root=root;this.ws=ws;this.sensors={};this.mode="standby";
    this.chart=null;this.diagram=null;this.histSensor=HS[0];this.histHours=24;
    this._build();this._bind();
  }
  _build(){
    const hl=HS.map((s,i)=>`<button class="hist-sensor-btn${i===0?" active":""}" data-idx="${i}" style="color:${s.color};border-left-color:${s.color}">${s.label}</button>`).join("");
    const histButtons=`<button class="hist-time-btn active" data-h="24">24h</button><button class="hist-time-btn" data-h="48">48h</button><button class="hist-time-btn" data-h="168">7d</button><button class="hist-time-btn" data-h="720">30d</button><button class="hist-time-btn" data-h="2160">90d</button><button class="hist-time-btn" data-h="8760">1yr</button>`;
    const hdr=`<header class="header"><div class="header-left"><div class="logo-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><path d="M12 2C8 6 5 9 5 13a7 7 0 0 0 14 0c0-4-3-7-7-11z"/><line x1="12" y1="10" x2="12" y2="16"/></svg></div><div><div class="brand-name">Genia Air Split HA&nbsp;7-5</div><div class="brand-sub">MiPro Sense SRC 720 &middot; ebusd live &middot; eBUS C6</div></div></div><div class="header-center"><button class="nav-btn active" data-tab="overview">Overview</button><button class="nav-btn" data-tab="history">History</button><button class="nav-btn" data-tab="stats">Statistics</button></div><div class="header-right"><span id="state-pill" class="state-pill standby"><span class="dot"></span><span id="state-label">Standby</span></span><span class="conn-dot" id="conn-dot"></span><span class="ts-label" id="ts-label">--:--:--</span></div></header><div class="refresh-bar"></div>`;
    const alert=`<div class="alert hidden" id="err-alert">&#9888; <span id="err-msg"></span></div>`;

    // Row1: 4 big cards
    const r1card1=CARD("ca-orange","Hydraulic Circuit","temp",
      `<div class="temp-pair">${BIG("Flow","v-flow","col-orange","°C")}${BIG("Return","v-return","col-blue","°C")}</div>`+
      `<div class="dg dg-3" style="margin-bottom:0.4rem">`+
        C("Setpoint Flow","v-setpoint-flow","°C","hot")+C("Flow Desired","v-desired-flow","°C","warm")+C("ΔT","v-delta-t","K","")+
        C("Flow Live","v-flow-live","°C","")+C("Return Live","v-return-live","°C","")+C("Weighted Supp","v-weighted","°C","")+
      `</div><div class="dg dg-3">`+
        C("Pump State","v-pump-state","","ok")+C("Circ Pump","v-circ-pump","","")+C("HC1 Pump","v-hc1-pump","","")+
        C("Flow Rate","v-flow-rate","l/h","")+C("System Press","v-sys-press","bar","")+C("Pump %","v-pump-pct","%","")+
      `</div>`);

    const r1card2=CARD("ca-cyan","Outdoor & Refrigerant","cloud",
      `<div class="temp-pair">${BIG("Outside","v-outside","col-cyan","°C")}${BIG("Air Inlet","v-air-inlet","col-sky","°C",true)}</div>`+
      `<div class="dg dg-3">`+
        C("Avg Outside","v-outside-avg","°C","cold")+C("VWZIO Outside","v-vwzio-out","°C","cold")+C("Source Out","v-src-out","°C","")+
        C("Comp Inlet","v-comp-inlet","°C","hot")+C("Comp Outlet","v-comp-outlet","°C","hot")+C("EEV Outlet","v-eev","°C","warm")+
        C("Status02 T","v-s02t","°C","purple")+C("Status02 T1","v-s02t1","°C","")+C("High Press","v-hp","bar","")+
      `</div>`);

    const r1card3=CARD("ca-purple","Compressor","comp",
      `<div class="comp-wrap"><div class="comp-bar-row"><span class="label">Utilization</span><span class="val"><span id="v-util">--</span>%&nbsp;step&nbsp;<span id="v-speed">--</span></span></div><div class="comp-bg"><div class="comp-fill" id="bar-util" style="width:0%"></div></div></div>`+
      `<div class="dg dg-2" style="margin-bottom:0.5rem">`+
        C("Running","v-running","","ok")+C("Op Mode","v-op-mode","","")+
        C("Status Code","v-status-code","","")+C("HC Mode","v-hc-mode","","")+
        C("Target Temp","v-target-temp","°C","")+C("Status Flags","v-status-flags","","")+
      `</div>`+
      `<canvas id="spark-util" class="spark"></canvas>`+
      `<div class="divider" style="margin-top:0.5rem"></div>`+
      `<div class="dg dg-2" style="margin-top:0.5rem">`+
        C("Comp Hours","v-comp-h","h","")+C("Comp Starts","v-starts","","")+
        C("Fan1 Hours","v-fan1h","h","")+C("HMU Hours","v-hmu-h","h","")+
      `</div>`);

    const r1card4=CARD("ca-sky","DHW / Water Tank","drop",
      `<div class="temp-pair">${BIG("Storage","v-dhw-stor","col-sky","°C")}${BIG("Target","v-dhw-tgt","",`°C`,true)}</div>`+
      `<div class="dg dg-3">`+
        C("CTLS2 Storage","v-ctls2-dhw","°C","warm")+C("DHW Flow","v-dhw-flow","°C","cold")+C("Flow Max","v-dhw-flow-max","°C","")+
        C("HWC Mode","v-hwc-mode","","")+C("SF Mode","v-hwc-sf","","")+C("HWC Status","v-hwc-status","","")+
        C("Circ Pump","v-dhw-circ","","ok")+C("Reheating","v-dhw-reheat","","")+C("HWC Enabled","v-hwc-enabled","","")+
      `</div>`);

    // Row3
    const r3card1=CARD("ca-green","Power &amp; COP","bolt",
      `<div style="display:grid;grid-template-columns:140px 1fr;gap:0.75rem;align-items:start">`+
        `<div class="cop-wrap"><svg viewBox="0 0 140 90" width="140" height="90" style="overflow:visible"><defs><linearGradient id="cop-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ef4444"/><stop offset="0.35" stop-color="#f97316"/><stop offset="0.65" stop-color="#eab308"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs><path d="M 15 80 A 55 55 0 0 1 125 80" fill="none" stroke="#111c30" stroke-width="12" stroke-linecap="round"/><path id="cop-arc" d="M 15 80 A 55 55 0 0 1 125 80" fill="none" stroke="url(#cop-grad)" stroke-width="12" stroke-linecap="round" stroke-dasharray="0 173"/><text x="70" y="68" text-anchor="middle" font-size="28" font-weight="800" fill="#f1f5f9" font-family="Inter,sans-serif" id="v-cop">--</text><text x="70" y="80" text-anchor="middle" font-size="7" fill="#4e6180" letter-spacing="0.1em" font-family="Inter,sans-serif">COP LIVE</text><text x="12" y="92" text-anchor="middle" font-size="7" fill="#2d3f55">1</text><text x="128" y="92" text-anchor="middle" font-size="7" fill="#2d3f55">6</text></svg></div>`+
        `<div style="padding-top:0.3rem"><div class="pw-row"><span class="pw-lbl">Yield</span><div class="pw-bar-wrap"><div class="pw-bar" id="bar-yield" style="width:0%;background:#22c55e"></div></div><span class="pw-val col-green" id="v-yield-pwr">-- kW</span></div><div class="pw-row"><span class="pw-lbl">Consumed</span><div class="pw-bar-wrap"><div class="pw-bar" id="bar-cons" style="width:0%;background:#ef4444"></div></div><span class="pw-val col-red" id="v-cons-pwr">-- kW</span></div><div class="pw-row"><span class="pw-lbl">HMU Self</span><div class="pw-bar-wrap"><div class="pw-bar" id="bar-hmu" style="width:0%;background:#a855f7"></div></div><span class="pw-val col-purple" id="v-hmu-pwr">-- W</span></div><canvas id="spark-power" class="spark" style="margin-top:0.3rem"></canvas></div>`+
      `</div><div class="divider"></div>`+
      `<div class="dg dg-4">`+
        C("HC Today","v-hc-day","kWh","ok")+C("DHW Today","v-dhw-day","kWh","warm")+
        C("HC Month","v-hc-mon","kWh","ok")+C("DHW Month","v-dhw-mon","kWh","warm")+
      `</div>`);

    const r3card2=CARD("ca-yellow","MiPro Sense (SRC 720)","ctrl",
      `<div class="dg dg-2">`+
        C("Room Temp","v-room-temp","°C","warm")+C("Room Humid","v-room-humid","%","")+
        C("Z1 Desired","v-z1-desired","°C","")+C("Z1 Op Mode","v-z1-mode","","")+
        C("Z1 Status","v-z1-status","","")+C("Z1 Valve","v-z1-valve","","")+
        C("Flow Desired","v-ctls2-flow-des","°C","hot")+C("HC1 Flow","v-ctls2-hc1flow","°C","hot")+
        C("Heat Curve","v-heat-curve","","")+C("HC1 Pump","v-ctls2-hc1pump","","")+
        C("Outside Avg","v-ctls2-out-avg","°C","cold")+C("HC1 Adaption","v-hc1-adapt","","")+
      `</div>`);

    const r3card3=CARD("ca-teal room-card","Environment &amp; Water","home",
      `<div style="display:flex;flex-direction:column;gap:0.45rem">`+
        `<div style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;background:var(--bg3);border-radius:8px;border:1px solid rgba(34,197,94,0.15)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><div><div class="lbl-xs">Room Temp</div><div class="bv-sm col-green" id="v-room-big">--<span class="u">°C</span></div></div><div style="margin-left:auto;text-align:right"><div class="lbl-xs">Humidity</div><div class="bv-xs col-teal" id="v-humid-big">--<span class="u">%</span></div></div></div>`+
        `<div style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;background:var(--bg3);border-radius:8px;border:1px solid rgba(6,182,212,0.12)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></svg><div><div class="lbl-xs">Outdoor</div><div class="bv-sm col-cyan" id="v-out-big">--<span class="u">°C</span></div></div></div>`+
        `<div style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;background:var(--bg3);border-radius:8px;border:1px solid rgba(56,189,248,0.12)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 2C6 8 4 12 4 15a8 8 0 0 0 16 0c0-3-2-7-8-13z"/></svg><div><div class="lbl-xs">System Pressure</div><div class="bv-sm col-sky" id="v-water-press">--<span class="u">bar</span></div></div><div style="margin-left:auto;text-align:right"><div class="lbl-xs">State</div><div style="font-size:0.72rem;font-weight:600;color:var(--text1)" id="v-sys-status">--</div></div></div>`+
        `<div class="dg dg-2">${C("Setpoints Flow","v-sp-flow","°C","")}${C("Setpoints Rtrn","v-sp-return","°C","")}${C("Setpoint 2","v-sp2","°C","")}${C("Setpoint 3","v-sp3","°C","")}</div>`+
      `</div>`);

    // Row4
    const r4card1=CARD("ca-blue","VWZIO Module","box",
      `<div class="dg dg-2">`+
        C("Flow Temp","v-vwzio-flow","°C","hot")+C("Return Temp","v-vwzio-return","°C","cold")+
        C("Outside","v-vwzio-out2","°C","cold")+C("DHW Storage","v-vwzio-dhw","°C","warm")+
        C("Pump State","v-vwzio-pump","","ok")+C("CTLS Mode","v-ctls-mode","","")+
        C("CTLS Value","v-ctls-val","","")+C("Z1 SF Mode","v-z1-sf","","")+
      `</div>`);

    const r4card2=CARD("ca-green","Lifetime Energy","chart",
      `<div class="dg dg-2">`+
        C("HC Total","v-hc-total","kWh","ok")+C("DHW Total","v-dhw-total","kWh","warm")+
        C("Grand Yield","v-grand-yield","kWh","ok")+`<div class="dc"><div class="dl">Electric Total</div><div class="dv col-red" id="v-el-total">--<span class="du">kWh</span></div></div>`+
        C("Electric HC","v-el-hc","kWh","")+C("Electric DHW","v-el-dhw","kWh","")+
        C("COP HC","v-cop-hc","","ok")+C("COP DHW","v-cop-dhw","","warm")+
      `</div>`);

    const r4card3=CARD("ca-yellow","HC1 Settings","gear",
      `<div class="settings-row"><span class="sk">Flow Temp Max</span><span class="sv" id="set-flow-max">--<span class="su"> °C</span></span></div>`+
      `<div class="settings-row"><span class="sk">Flow Temp Min</span><span class="sv" id="set-flow-min">--<span class="su"> °C</span></span></div>`+
      `<div class="settings-row"><span class="sk">Summer Limit</span><span class="sv" id="set-summer">--<span class="su"> °C</span></span></div>`+
      `<div class="settings-row"><span class="sk">Cooling Min</span><span class="sv" id="set-cool-min">--<span class="su"> °C</span></span></div>`+
      `<div class="settings-row"><span class="sk">Excess Temp</span><span class="sv" id="set-excess">--<span class="su"> K</span></span></div>`+
      `<div class="settings-row"><span class="sk">Room Modulation</span><span class="sv" id="set-modulation">--</span></div>`+
      `<div class="settings-row"><span class="sk">Setback Mode</span><span class="sv" id="set-setback">--</span></div>`+
      `<div class="settings-row"><span class="sk">Adapt Heat Curve</span><span class="sv" id="set-adapt">--</span></div>`+
      `<div class="settings-row"><span class="sk">Outside Offset</span><span class="sv" id="set-out-offset">--<span class="su"> K</span></span></div>`);

    const r4card4=CARD("ca-purple","Runtime Stats","clock",
      ["HMU Total|r-hmu|h","Compressor|r-comp|h","HC Hours|r-hc|h","DHW Hours|r-hwc|h",
       "Pump Hours|r-pump|h","Fan1 Hours|r-fan1|h","4-Port Valve|r-4port|h",
       "Comp Starts|r-starts|","Fan Starts|r-fan-starts|","Pump Starts|r-pump-starts|","Starts/Day|r-starts-d|"
      ].map(x=>{const[l,i,u]=x.split("|");return`<div class="stat-row"><span class="sk">${l}</span><span class="sv" id="${i}">--<span class="su"> ${u}</span></span></div>`;}).join(""));

    const diagSec=`<div class="ov-diagram"><div class="diagram-wrap"><div class="card-title" style="justify-content:center;padding:0 0 0.4rem;font-size:0.6rem"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>LIVE SYSTEM FLOW DIAGRAM</div><div id="diagram-root"></div></div></div>`;

    // Stats tab content
    const SR=(l,i,u,cc)=>`<div class="stat-row"><span class="sk">${l}</span><span class="sv ${cc||""}" id="${i}">--<span class="su"> ${u}</span></span></div>`;
    const stats=`<div class="stats-grid">`+
      CARD("ca-green","Heating Energy","chart",SR("Today","ss-hc-d","kWh","")+SR("This Month","ss-hc-m","kWh","")+SR("Last Month","ss-hc-lm","kWh","")+SR("Total (HMU)","ss-hc-t","kWh","")+SR("Electric HC","ss-el-hc","kWh","col-red")+SR("COP lifetime","ss-cop-hc","","col-green"))+
      CARD("ca-sky","DHW Energy","drop",SR("Today","ss-hwc-d","kWh","")+SR("This Month","ss-hwc-m","kWh","")+SR("Last Month","ss-hwc-lm","kWh","")+SR("Total (HMU)","ss-hwc-t","kWh","")+SR("Electric DHW","ss-el-hwc","kWh","col-red")+SR("COP lifetime","ss-cop-hwc","","col-sky"))+
      CARD("ca-orange","Total Electrical","bolt",SR("Grand Yield","ss-grand","kWh","col-green")+SR("Electric Total","ss-el-t","kWh","col-red")+SR("Total COP","ss-cop-all","","col-green")+SR("Month Energy","ss-mon-state","kWh","")+SR("Energy Integral","ss-ei","&deg;min",""))+
      CARD("ca-purple","Compressor Detail","comp",SR("Inlet Temp","ss-ci","°C","")+SR("Outlet Temp","ss-co","°C","")+SR("EEV Outlet","ss-eev","°C","")+SR("High Pressure","ss-hp","bar","")+SR("Source Out","ss-src","°C","")+SR("Status16","ss-s16","","")+SR("Current Error","ss-err","","col-red"))+
      CARD("ca-blue","Runtime Hours","clock",SR("HMU Total","ss-hmu","h","")+SR("Compressor","ss-comp","h","")+SR("HC","ss-hc","h","")+SR("DHW","ss-hwc","h","")+SR("Pump","ss-pump","h","")+SR("Fan 1","ss-fan","h","")+SR("Comp Starts","ss-starts","","")+SR("Starts/Day","ss-startsd","",""))+
      CARD("ca-teal","System Status","ctrl",SR("Status Code","si-status","","")+SR("Op Mode","si-mode","","")+SR("State (CZ)","si-stav","","")+SR("Heating (CZ)","si-topeni","","")+SR("Signal","si-signal","","")+SR("Running","si-running","","")+SR("Status16","si-s16","","")+SR("Current Error","si-err","","col-red")+SR("Target Flow","si-target","°C","")+SR("Month Energy","si-mon","kWh",""))+
      `</div>`;

    this.root.innerHTML=
      hdr+
      `<section class="section active" id="tab-overview">`+
        alert+
        `<div class="ov-row1">${r1card1}${r1card2}${r1card3}${r1card4}</div>`+
        diagSec+
        `<div class="ov-row3">${r3card1}${r3card2}${r3card3}</div>`+
        `<div class="ov-row4">${r4card1}${r4card2}${r4card3}${r4card4}</div>`+
      `</section>`+
      `<section class="section" id="tab-history"><div class="hist-layout"><div class="hist-sidebar card" style="padding:0.6rem">${hl}</div><div class="card" style="display:flex;flex-direction:column;gap:0.5rem"><div class="hist-time-row">${histButtons}</div><canvas id="hist-canvas" class="hist-canvas"></canvas><div class="hist-info" id="hist-status">Select a sensor above</div></div></div></section>`+
      `<section class="section" id="tab-stats">${stats}</section>`+
      `<footer class="footer"><span>Genia Air Split HA&nbsp;7-5 STB &middot; ebusd live &middot; eBUS C6 at 192.168.82.65</span><span id="footer-ts">--</span></footer>`;
  }

  _bind(){
    this.root.querySelectorAll(".nav-btn").forEach(btn=>{
      btn.addEventListener("click",()=>{
        this.root.querySelectorAll(".nav-btn").forEach(b=>b.classList.remove("active"));
        this.root.querySelectorAll(".section").forEach(s=>s.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("tab-"+btn.dataset.tab).classList.add("active");
        if(btn.dataset.tab==="history") this._loadHistory();
      });
    });
    this.root.querySelectorAll(".hist-sensor-btn").forEach(btn=>{
      btn.addEventListener("click",()=>{
        this.root.querySelectorAll(".hist-sensor-btn").forEach(b=>b.classList.remove("active"));
        btn.classList.add("active");
        this.histSensor=HS[parseInt(btn.dataset.idx)];
        this._loadHistory();
      });
    });
    this.root.querySelectorAll(".hist-time-btn").forEach(btn=>{
      btn.addEventListener("click",()=>{
        this.root.querySelectorAll(".hist-time-btn").forEach(b=>b.classList.remove("active"));
        btn.classList.add("active");
        this.histHours=parseInt(btn.dataset.h);
        this._loadHistory();
      });
    });
    this.ws.onMessage=(data)=>{
      if(data.type==="sensors"){
        this.sensors=data.sensors||{};
        this._update(this.sensors,data.sparklines);
        const c=$("conn-dot");if(c)c.classList.remove("offline");
      }
    };
    this.ws.onClose=()=>{const c=$("conn-dot");if(c)c.classList.add("offline");};
    const diagRoot=$("diagram-root");
    if(diagRoot) this.diagram=new SystemDiagram(diagRoot);
    const hc=$("hist-canvas");
    if(hc) this.chart=new HistoryChart(hc);
  }

  _update(s,sp){
    const now=new Date();
    st("ts-label",now.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"}));
    st("footer-ts","Updated: "+now.toLocaleString());

    // State pill
    const raw=s.op_mode?.value||s.status_code?.value||s.stav_systemu?.value||"";
    const sm=mapState(raw);
    this.mode=sm.cls;
    const pill=$("state-pill");
    if(pill){pill.className="state-pill "+sm.cls;pill.innerHTML=`<span class="dot"></span><span>${sm.icon} ${sm.label}</span>`;}

    // Hydraulic
    set("v-flow",f1(s.flow_temp?.value)+'<span class="u">°C</span>');
    set("v-return",f1(s.return_temp?.value)+'<span class="u">°C</span>');
    set("v-setpoint-flow",f1(s.setpoint_flow?.value)+'<span class="du">°C</span>');
    set("v-desired-flow",f1(s.hc1_flow_desired?.value)+'<span class="du">°C</span>');
    const ft=parseFloat(s.flow_temp?.value),rt=parseFloat(s.return_temp?.value);
    if(!isNaN(ft)&&!isNaN(rt)){
      const dt=(ft-rt).toFixed(1);
      const dtEl=$("v-delta-t");
      if(dtEl)dtEl.innerHTML=(dt>0?"+":"")+dt+'<span class="du">K</span>';
      const dc=dtEl?.closest(".dc");
      if(dc){dc.className="dc";if(Math.abs(dt)>5)dc.classList.add("hot");else if(Math.abs(dt)>2)dc.classList.add("warm");}
    }
    set("v-flow-live",f1(s.flow_temp_live?.value)+'<span class="du">°C</span>');
    set("v-return-live",f1(s.return_temp_live?.value)+'<span class="du">°C</span>');
    set("v-weighted",f1(s.weighted_supply?.value)+'<span class="du">°C</span>');
    st("v-pump-state",fsv(s.pump_state?.value));
    st("v-circ-pump",fsv(s.circ_pump?.value));
    st("v-hc1-pump",fsv(s.hc1_pump_status?.value));
    set("v-flow-rate",f1(s.building_flow_rate?.value,0)+'<span class="du">l/h</span>');
    set("v-sys-press",f1(s.water_pressure?.value)+'<span class="du">bar</span>');
    set("v-pump-pct",f1(s.building_pump_pct?.value,0)+'<span class="du">%</span>');

    // Outdoor
    set("v-outside",f1(s.outside_temp?.value)+'<span class="u">°C</span>');
    set("v-air-inlet",f1(s.air_inlet_temp?.value)+'<span class="u">°C</span>');
    set("v-outside-avg",f1(s.outside_temp_avg?.value)+'<span class="du">°C</span>');
    set("v-vwzio-out",f1(s.vwzio_outside?.value)+'<span class="du">°C</span>');
    set("v-src-out",f1(s.source_temp_out?.value)+'<span class="du">°C</span>');
    set("v-comp-inlet",f1(s.compressor_inlet?.value)+'<span class="du">°C</span>');
    set("v-comp-outlet",f1(s.compressor_outlet?.value)+'<span class="du">°C</span>');
    set("v-eev",f1(s.eev_outlet?.value)+'<span class="du">°C</span>');
    set("v-s02t",f1(s.hmu_s02_temp?.value)+'<span class="du">°C</span>');
    set("v-s02t1",f1(s.hmu_s02_temp1?.value)+'<span class="du">°C</span>');
    set("v-hp",f1(s.high_pressure?.value)+'<span class="du">bar</span>');

    // Compressor
    const util=s.compressor_util?.value!=null?parseFloat(s.compressor_util.value):null;
    st("v-util",util!=null?Math.round(util):"--");
    st("v-speed",fsv(s.compressor_speed?.value));
    const bar=$("bar-util");
    if(bar&&util!=null){bar.style.width=Math.min(100,util)+"%";bar.className="comp-fill"+(util>75?" high":util>45?" med":"");}
    st("v-running",fsv(s.compressor_running?.value));
    st("v-op-mode",fsv(s.op_mode?.value));
    st("v-status-code",fsv(s.status_code?.value));
    st("v-hc-mode",fsv(s.hc_mode?.value));
    set("v-target-temp",f1(s.flow_temp_target?.value)+'<span class="du">°C</span>');
    st("v-status-flags",fsv(s.status_flags?.value));
    set("v-comp-h",fi(s.compressor_hours?.value)+'<span class="du">h</span>');
    st("v-starts",fi(s.compressor_starts?.value));
    set("v-fan1h",fi(s.fan1_hours?.value)+'<span class="du">h</span>');
    set("v-hmu-h",fi(s.hmu_total_hours?.value)+'<span class="du">h</span>');

    // DHW
    set("v-dhw-stor",f1(s.hwc_storage_temp?.value||s.hwc_storage_ctls2?.value)+'<span class="u">°C</span>');
    set("v-dhw-tgt",f1(s.hwc_desired?.value)+'<span class="u">°C</span>');
    set("v-ctls2-dhw",f1(s.hwc_storage_ctls2?.value)+'<span class="du">°C</span>');
    set("v-dhw-flow",f1(s.hwc_flow_temp?.value)+'<span class="du">°C</span>');
    set("v-dhw-flow-max",f1(s.hwc_flow_max?.value)+'<span class="du">°C</span>');
    st("v-hwc-mode",fsv(s.hwc_mode?.value));
    st("v-hwc-sf",fsv(s.hwc_sf_mode?.value));
    st("v-hwc-status",fsv(s.hwc_status?.value));
    st("v-dhw-circ",fsv(s.hwc_circ_pump?.value));
    st("v-dhw-reheat",fsv(s.hwc_reheating?.value));
    st("v-hwc-enabled",fsv(s.hwc_enabled?.value));

    // Power & COP
    const yPwr=parseFloat(s.yield_power?.value)||0;
    const cPwr=parseFloat(s.consumed_power?.value)||0;
    const hmuPwr=parseFloat(s.hmu_self_power?.value)||0;
    set("v-yield-pwr",f1(yPwr)+" kW");
    set("v-cons-pwr",f1(cPwr)+" kW");
    set("v-hmu-pwr",(hmuPwr*1000).toFixed(0)+" W");
    const setB=(id,v,mx)=>{const b=$(id);if(b)b.style.width=Math.min(100,(v/mx)*100)+"%";};
    setB("bar-yield",yPwr,10);setB("bar-cons",cPwr,10);setB("bar-hmu",hmuPwr*1000,500);
    const cop=s.cop_live?.value;
    const copArc=$("cop-arc");
    if(copArc&&cop!=null&&!isNaN(cop)){const f=Math.min(1,Math.max(0,(cop-1)/5));copArc.setAttribute("stroke-dasharray",(f*173)+" 173");}
    st("v-cop",cop!=null&&!isNaN(cop)?Number(cop).toFixed(1):"--");
    set("v-hc-day",f1(s.yield_hc_today?.value)+'<span class="du">kWh</span>');
    set("v-dhw-day",f1(s.yield_hwc_today?.value)+'<span class="du">kWh</span>');
    set("v-hc-mon",fi(s.yield_hc_month?.value)+'<span class="du">kWh</span>');
    set("v-dhw-mon",fi(s.yield_hwc_month?.value)+'<span class="du">kWh</span>');

    // MiPro Sense
    set("v-room-temp",f1(s.room_temp?.value)+'<span class="du">°C</span>');
    set("v-room-humid",f1(s.room_humidity?.value,0)+'<span class="du">%</span>');
    st("v-z1-desired",f1(s.z1_temp_desired?.value)+" °C");
    st("v-z1-mode",fsv(s.z1_op_mode?.value));
    st("v-z1-status",fsv(s.z1_status?.value));
    st("v-z1-valve",fsv(s.z1_valve_status?.value));
    set("v-ctls2-flow-des",f1(s.hc1_flow_desired?.value)+'<span class="du">°C</span>');
    set("v-ctls2-hc1flow",f1(s.hc1_flow_temp?.value)+'<span class="du">°C</span>');
    st("v-heat-curve",fsv(s.heat_curve?.value));
    st("v-ctls2-hc1pump",fsv(s.hc1_pump_status?.value));
    set("v-ctls2-out-avg",f1(s.outside_temp_avg?.value)+'<span class="du">°C</span>');
    st("v-hc1-adapt",fsv(s.hc1_adapt?.value));

    // Environment hero
    set("v-room-big",f1(s.room_temp?.value)+'<span class="u">°C</span>');
    set("v-humid-big",f1(s.room_humidity?.value,0)+'<span class="u">%</span>');
    set("v-out-big",f1(s.outside_temp?.value)+'<span class="u">°C</span>');
    set("v-water-press",f1(s.water_pressure?.value)+'<span class="u">bar</span>');
    st("v-sys-status",fsv(s.stav_systemu?.value||s.stav_topeni?.value));
    set("v-sp-flow",f1(s.setpoint_flow?.value)+'<span class="du">°C</span>');
    set("v-sp-return",f1(s.setpoint_return?.value)+'<span class="du">°C</span>');
    set("v-sp2",f1(s.setpoint_2?.value)+'<span class="du">°C</span>');
    set("v-sp3",f1(s.setpoint_3?.value)+'<span class="du">°C</span>');

    // VWZIO
    set("v-vwzio-flow",f1(s.vwzio_flow?.value)+'<span class="du">°C</span>');
    set("v-vwzio-return",f1(s.vwzio_return?.value)+'<span class="du">°C</span>');
    set("v-vwzio-out2",f1(s.vwzio_outside?.value)+'<span class="du">°C</span>');
    set("v-vwzio-dhw",f1(s.vwzio_dhw?.value)+'<span class="du">°C</span>');
    st("v-vwzio-pump",fsv(s.vwzio_pump?.value));
    st("v-ctls-mode",fsv(s.ctls_status_mode?.value));
    st("v-ctls-val",fsv(s.ctls_status_value?.value));
    st("v-z1-sf",fsv(s.z1_sf_mode?.value));

    // Lifetime energy
    const hcTot=parseFloat(s.yield_hc_total?.value)||0;
    const hwcTot=parseFloat(s.yield_hwc_total?.value)||0;
    const grand=hcTot+hwcTot;
    const elTot=parseFloat(s.electric_total?.value)||0;
    const elHC=parseFloat(s.electric_hc?.value)||0;
    const elHWC=parseFloat(s.electric_hwc?.value)||0;
    set("v-hc-total",fi(hcTot)+'<span class="du">kWh</span>');
    set("v-dhw-total",fi(hwcTot)+'<span class="du">kWh</span>');
    set("v-grand-yield",fi(grand)+'<span class="du">kWh</span>');
    set("v-el-total",fi(elTot)+'<span class="du">kWh</span>');
    set("v-el-hc",fi(elHC)+'<span class="du">kWh</span>');
    set("v-el-dhw",fi(elHWC)+'<span class="du">kWh</span>');
    st("v-cop-hc",(hcTot>100&&elHC>10)?(hcTot/elHC).toFixed(2):"--");
    st("v-cop-dhw",(hwcTot>100&&elHWC>10)?(hwcTot/elHWC).toFixed(2):"--");

    // HC1 Settings
    st("set-flow-max",fsv(s.hc1_max_flow?.value)+" °C");
    st("set-flow-min",fsv(s.hc1_min_flow?.value)+" °C");
    st("set-summer",fsv(s.hc1_summer_limit?.value)+" °C");
    st("set-cool-min",fsv(s.hc1_cool_min?.value)+" °C");
    st("set-excess",fsv(s.hc1_excess_temp?.value)+" K");
    st("set-modulation",fsv(s.hc1_room_modulation?.value));
    st("set-setback",fsv(s.hc1_setback_mode?.value));
    st("set-adapt",fsv(s.adapt_heat_curve?.value));
    st("set-out-offset",fsv(s.offset_outside_temp?.value)+" K");

    // Runtime
    const hmuH=s.hmu_total_hours?.value,strt=s.compressor_starts?.value;
    set("r-hmu",fi(hmuH)+'<span class="su"> h</span>');
    set("r-comp",fi(s.compressor_hours?.value)+'<span class="su"> h</span>');
    set("r-hc",fi(s.hc_hours?.value)+'<span class="su"> h</span>');
    set("r-hwc",fi(s.hwc_hours?.value)+'<span class="su"> h</span>');
    set("r-pump",fi(s.pump_hours?.value)+'<span class="su"> h</span>');
    set("r-fan1",fi(s.fan1_hours?.value)+'<span class="su"> h</span>');
    set("r-4port",fi(s.valve4port_hours?.value)+'<span class="su"> h</span>');
    st("r-starts",fi(strt));
    st("r-fan-starts",fi(s.fan1_starts?.value));
    st("r-pump-starts",fi(s.pump_circuit_starts?.value));
    st("r-starts-d",(hmuH>24&&strt>0)?(strt/(hmuH/24)).toFixed(1):"--");

    // Stats tab
    set("ss-hc-d",f1(s.yield_hc_today?.value)+'<span class="su"> kWh</span>');
    set("ss-hc-m",fi(s.yield_hc_month?.value)+'<span class="su"> kWh</span>');
    set("ss-hc-lm",fi(s.yield_hc_lastmonth?.value)+'<span class="su"> kWh</span>');
    set("ss-hc-t",fi(hcTot)+'<span class="su"> kWh</span>');
    set("ss-el-hc",fi(elHC)+'<span class="su"> kWh</span>');
    st("ss-cop-hc",(hcTot>100&&elHC>10)?(hcTot/elHC).toFixed(2):"--");
    set("ss-hwc-d",f1(s.yield_hwc_today?.value)+'<span class="su"> kWh</span>');
    set("ss-hwc-m",fi(s.yield_hwc_month?.value)+'<span class="su"> kWh</span>');
    set("ss-hwc-lm",fi(s.yield_hwc_lastmonth?.value)+'<span class="su"> kWh</span>');
    set("ss-hwc-t",fi(hwcTot)+'<span class="su"> kWh</span>');
    set("ss-el-hwc",fi(elHWC)+'<span class="su"> kWh</span>');
    st("ss-cop-hwc",(hwcTot>100&&elHWC>10)?(hwcTot/elHWC).toFixed(2):"--");
    set("ss-grand",fi(grand)+'<span class="su"> kWh</span>');
    set("ss-el-t",fi(elTot)+'<span class="su"> kWh</span>');
    st("ss-cop-all",(grand>100&&elTot>10)?(grand/elTot).toFixed(2):"--");
    set("ss-mon-state",fi(s.month_energy_state?.value)+'<span class="su"> kWh</span>');
    set("ss-ei",fi(s.energy_integral?.value)+'<span class="su"> °min</span>');
    set("ss-ci",f1(s.compressor_inlet?.value,2)+'<span class="su"> °C</span>');
    set("ss-co",f1(s.compressor_outlet?.value,2)+'<span class="su"> °C</span>');
    set("ss-eev",f1(s.eev_outlet?.value,2)+'<span class="su"> °C</span>');
    set("ss-hp",f1(s.high_pressure?.value,2)+'<span class="su"> bar</span>');
    set("ss-src",f1(s.source_temp_out?.value,2)+'<span class="su"> °C</span>');
    st("ss-s16",fsv(s.status16?.value));
    const err=s.current_error?.value;
    st("ss-err",err&&err!=="0"&&err!=="unknown"?err:"None");
    st("ss-hmu",fi(hmuH)+" h");st("ss-comp",fi(s.compressor_hours?.value)+" h");
    st("ss-hc",fi(s.hc_hours?.value)+" h");st("ss-hwc",fi(s.hwc_hours?.value)+" h");
    st("ss-pump",fi(s.pump_hours?.value)+" h");st("ss-fan",fi(s.fan1_hours?.value)+" h");
    st("ss-starts",fi(strt));
    st("ss-startsd",(hmuH>24&&strt>0)?(strt/(hmuH/24)).toFixed(1):"--");
    st("si-status",fsv(s.status_code?.value));st("si-mode",fsv(s.op_mode?.value));
    st("si-stav",fsv(s.stav_systemu?.value));st("si-topeni",fsv(s.stav_topeni?.value));
    st("si-signal",fsv(s.signal?.value));st("si-running",fsv(s.running?.value));
    st("si-s16",fsv(s.status16?.value));st("si-err",err&&err!=="0"&&err!=="unknown"?err:"None");
    set("si-target",f1(s.flow_temp_target?.value)+'<span class="su"> °C</span>');
    set("si-mon",fi(s.month_energy_state?.value)+'<span class="su"> kWh</span>');

    // Error banner
    const ae=$("err-alert");
    if(ae){if(err&&err!=="0"&&err!=="unknown"&&err!=="--"){$("err-msg").textContent="Active error: "+err;ae.classList.remove("hidden");}else ae.classList.add("hidden");}

    this._drawSparks(sp);
    if(this.diagram) this.diagram.update(s,String(this.mode).toLowerCase().replace(/[\s-]+/g,"_"));
  }

  _drawSparks(sp){
    if(!sp)return;
    this._spark("spark-util",sp.compressor_util,"#a855f7");
    this._spark("spark-power",sp.yield_power,"#22c55e");
  }
  _spark(id,data,color){
    const c=$(id);
    if(!c||!data||data.length<3)return;
    const dpr=window.devicePixelRatio||1;
    const W=c.offsetWidth||220,H=32;
    c.width=W*dpr;c.height=H*dpr;c.style.width=W+"px";c.style.height=H+"px";
    const ctx=c.getContext("2d");ctx.scale(dpr,dpr);ctx.clearRect(0,0,W,H);
    const vals=data.map(d=>d.v);
    const mn=Math.min(...vals),mx=Math.max(...vals),rng=mx-mn||1;
    const pts=vals.map((v,i)=>[i/(vals.length-1)*W,H-((v-mn)/rng)*(H-4)-2]);
    const r=parseInt(color.slice(1,3),16),g=parseInt(color.slice(3,5),16),b=parseInt(color.slice(5,7),16);
    const gr=ctx.createLinearGradient(0,0,0,H);
    gr.addColorStop(0,`rgba(${r},${g},${b},0.4)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    pts.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle=gr;ctx.fill();
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    pts.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));
    ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.lineJoin="round";ctx.stroke();
  }

  async _loadHistory(){
    const hs=this.histSensor;
    const statusEl=$("hist-status");
    if(statusEl)statusEl.textContent="Loading "+hs.label+"...";
    try{
      const r=await fetch("/api/history/"+encodeURIComponent(hs.id)+"?hours="+this.histHours);
      const d=await r.json();
      const pts=Array.isArray(d)?d.filter(p=>p.state!=="unavailable"&&p.state!=="unknown"&&!isNaN(parseFloat(p.state))):[];
      if(this.chart)this.chart.draw(pts,{label:hs.label,color:hs.color,unit:hs.unit});
      if(statusEl)statusEl.textContent=pts.length.toLocaleString()+" points · "+hs.label+" · last "+this.histHours+"h";
    }catch(e){if(statusEl)statusEl.textContent="Error: "+e.message;}
  }

  start(){}
}
