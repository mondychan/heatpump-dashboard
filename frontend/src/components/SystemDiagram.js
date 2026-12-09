// 3D isometric heat pump system diagram
// Indoor unit (HMU) + outdoor condenser (VWZIO) + water storage + controller

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

const MODE = {
  standby:   { flow: false, fan: false, comp: false, label: "Standby" },
  ready:     { flow: false, fan: false, comp: false, label: "Ready" },
  heating:   { flow: true,  fan: true,  comp: true,  label: "Heating",  color: "#f97316" },
  hwc:       { flow: true,  fan: true,  comp: true,  label: "DHW",     color: "#3b82f6" },
  cooling:   { flow: true,  fan: true,  comp: true,  label: "Cooling", color: "#06b6d4" },
  deicing:   { flow: true,  fan: false, comp: true,  label: "Defrost", color: "#a855f7" },
  error:     { flow: false, fan: false, comp: false, label: "ERROR",   color: "#ef4444" },
};

export class SystemDiagram {
  constructor(root) {
    this.root = root;
    this.svg = null;
    this.refs = {};
    this._build();
  }

  _build() {
    this.root.innerHTML = "";
    const svg = el("svg", {
      id: "sys-diagram-svg",
      viewBox: "0 0 860 540",
      preserveAspectRatio: "xMidYMid meet",
    });
    this.svg = svg;

    const defs = el("defs", {}, svg);
    defs.innerHTML = `
      <linearGradient id="g-body-out" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="g-body-in" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#243b53"/><stop offset="1" stop-color="#101c30"/>
      </linearGradient>
      <linearGradient id="g-water" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#0369a1"/><stop offset="1" stop-color="#0ea5e9"/>
      </linearGradient>
      <linearGradient id="g-heat" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ef4444"/><stop offset="1" stop-color="#f97316"/>
      </linearGradient>
      <linearGradient id="g-cool" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0891b2"/><stop offset="1" stop-color="#06b6d4"/>
      </linearGradient>
      <linearGradient id="g-3d-top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="rgba(255,255,255,0.14)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/>
      </linearGradient>
      <radialGradient id="g-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="rgba(59,130,246,0.35)"/><stop offset="1" stop-color="rgba(59,130,246,0)"/>
      </radialGradient>
      <radialGradient id="g-glow-warm" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="rgba(249,115,22,0.3)"/><stop offset="1" stop-color="rgba(249,115,22,0)"/>
      </radialGradient>
      <filter id="f-glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="f-soft"><feGaussianBlur stdDeviation="6"/></filter>
    `;

    // ground
    el("ellipse", { cx: 430, cy: 500, rx: 380, ry: 26, fill: "rgba(0,0,0,0.45)", filter: "url(#f-soft)" }, svg);

    this._outdoorUnit(svg);
    this._indoorUnit(svg);
    this._pipes(svg);
    this._controller(svg);
    this._legend(svg);

    this.root.appendChild(svg);
  }

  // ---- Outdoor unit (left) ----
  _outdoorUnit(svg) {
    const g = el("g", { transform: "translate(60,110)" }, svg);
    this.refs.outdoorG = g;

    // case - 3D perspective
    el("path", { d: "M0,60 L40,20 L200,20 L200,220 L40,220 Z", fill: "url(#g-body-out)", stroke: "#334155", "stroke-width": "1.5" }, g);
    // top face
    el("path", { d: "M40,20 L80,0 L240,0 L200,20 Z", fill: "#334155", opacity: "0.7" }, g);
    // side face
    el("path", { d: "M200,20 L240,0 L240,200 L200,220 Z", fill: "#0b1220", stroke: "#1e293b" }, g);

    // fan grille circle
    const fan = el("g", { transform: "translate(100,105)" }, g);
    this.refs.fanG = fan;
    el("circle", { cx: 0, cy: 0, r: 62, fill: "#0d1117", stroke: "#334155", "stroke-width": "2" }, fan);
    el("circle", { cx: 0, cy: 0, r: 52, fill: "none", stroke: "#1e293b", "stroke-width": "1" }, fan);
    el("circle", { cx: 0, cy: 0, r: 40, fill: "none", stroke: "#1e293b", "stroke-width": "0.8" }, fan);
    el("circle", { cx: 0, cy: 0, r: 28, fill: "none", stroke: "#1e293b", "stroke-width": "0.6" }, fan);
    // rotating blades
    const blades = el("g", { id: "fan-blades" }, fan);
    this.refs.fanBlades = blades;
    for (let i = 0; i < 5; i++) {
      const rot = i * 72;
      el("path", {
        d: "M0,-8 C14,-14 26,-8 34,4 C22,0 10,-2 0,4 Z",
        fill: "#475569", opacity: "0.85",
        transform: `rotate(${rot})`,
      }, blades);
    }
    el("circle", { cx: 0, cy: 0, r: 9, fill: "#334155", stroke: "#475569" }, fan);

    // airflow arrows (right side, into unit)
    const air = el("g", { transform: "translate(-8,105)", opacity: "0.5" }, g);
    this.refs.airIn = air;
    for (let i = -1; i <= 1; i++) {
      el("path", {
        d: `M0,${i * 22} C-18,${i * 22 - 6} -30,${i * 22} -40,${i * 22}`,
        stroke: "#64748b", "stroke-width": "1.5", fill: "none",
        "marker-end": "",
      }, air);
    }

    // label
    el("text", { x: 100, y: 252, fill: "#64748b", "font-size": "10", "text-anchor": "middle", "font-family": "inherit" }, g).textContent = "OUTDOOR UNIT — GENIA AIR";
  }

  // ---- Indoor unit (right) ----
  _indoorUnit(svg) {
    const g = el("g", { transform: "translate(520,80)" }, svg);
    this.refs.indoorG = g;

    // main case (tall cabinet)
    el("path", { d: "M0,30 L30,0 L300,0 L300,320 L30,320 Z", fill: "url(#g-body-in)", stroke: "#3b82f6", "stroke-width": "1", "stroke-opacity": "0.4" }, g);
    el("path", { d: "M30,0 L60,-28 L330,-28 L300,0 Z", fill: "#1e3a5f", opacity: "0.8" }, g);
    el("path", { d: "M300,0 L330,-28 L330,292 L300,320 Z", fill: "#0c1526", stroke: "#1e3a5f" }, g);

    // water storage tank (cylinder inside)
    const tank = el("g", { transform: "translate(150,40)" }, g);
    this.refs.tankG = tank;
    el("rect", { x: 0, y: 0, width: 110, height: 230, rx: 8, fill: "#0c1a2e", stroke: "#1e40af", "stroke-width": "1" }, tank);
    const water = el("rect", { x: 3, y: 100, width: 104, height: 127, rx: 6, fill: "url(#g-water)", opacity: "0.85" }, tank);
    this.refs.water = water;
    // water surface shimmer
    el("rect", { x: 3, y: 100, width: 104, height: 3, fill: "#38bdf8", opacity: "0.6" }, tank);
    // level markers
    for (let i = 0; i < 5; i++) {
      el("line", { x1: 92, y1: 30 + i * 42, x2: 107, y2: 30 + i * 42, stroke: "#334155", "stroke-width": "1.5" }, tank);
    }
    // tank temp label
    const t = el("text", { x: 55, y: 215, fill: "#5eead4", "font-size": "18", "font-weight": "700", "text-anchor": "middle", "font-family": "inherit" }, tank);
    t.textContent = "--°C";
    this.refs.tankTemp = t;
    el("text", { x: 55, y: 232, fill: "#64748b", "font-size": "8", "text-anchor": "middle", "font-family": "inherit" }, tank).textContent = "DHW STORAGE";

    // heat exchanger / compressor module
    const hex = el("g", { transform: "translate(40,60)" }, g);
    this.refs.hexG = hex;
    // plate HX (fins)
    for (let i = 0; i < 7; i++) {
      el("rect", { x: i * 8, y: 0, width: 5, height: 110, rx: 1, fill: "#1e293b", stroke: "#334155", "stroke-width": "0.5" }, hex);
    }
    // pump circle
    const pump = el("circle", { cx: 66, cy: 150, r: 14, fill: "#0d1424", stroke: "#f97316", "stroke-width": "1.5" }, hex);
    this.refs.pump = pump;
    const pumpRotor = el("g", { transform: "translate(66,150)" }, hex);
    this.refs.pumpRotor = pumpRotor;
    el("circle", { cx: 0, cy: 0, r: 5, fill: "#f97316", opacity: "0.8" }, pumpRotor);

    // internal labels
    el("text", { x: 20, y: 340, fill: "#64748b", "font-size": "10", "text-anchor": "middle", "font-family": "inherit" }, g).textContent = "INDOOR UNIT";
  }

  // ---- Pipes between units ----
  _pipes(svg) {
    const flowPath = "M260,160 C360,140 420,120 520,130";
    const returnPath = "M520,180 C420,200 360,220 260,200";

    const gFlow = el("g", {}, svg);
    this.refs.pipeFlowG = gFlow;
    el("path", { d: flowPath, fill: "none", stroke: "rgba(249,115,22,0.15)", "stroke-width": "10", "stroke-linecap": "round" }, gFlow);
    const fLine = el("path", { d: flowPath, fill: "none", stroke: "#f97316", "stroke-width": "2.5", "stroke-linecap": "round", class: "pipe-flow" }, gFlow);
    this.refs.pipeFlow = fLine;

    const gRet = el("g", {}, svg);
    this.refs.pipeRetG = gRet;
    el("path", { d: returnPath, fill: "none", stroke: "rgba(96,165,250,0.12)", "stroke-width": "10", "stroke-linecap": "round" }, gRet);
    const rLine = el("path", { d: returnPath, fill: "none", stroke: "#60a5fa", "stroke-width": "2.5", "stroke-linecap": "round", class: "pipe-flow reverse" }, gRet);
    this.refs.pipeRet = rLine;

    // temp labels on pipes
    const ft = el("text", { x: 395, y: 118, fill: "#fb923c", "font-size": "13", "font-weight": "600", "text-anchor": "middle", "font-family": "inherit" }, svg);
    ft.textContent = "--°";
    this.refs.pipeFlowTemp = ft;
    const rt = el("text", { x: 395, y: 225, fill: "#60a5fa", "font-size": "13", "font-weight": "600", "text-anchor": "middle", "font-family": "inherit" }, svg);
    rt.textContent = "--°";
    this.refs.pipeRetTemp = rt;

    // flow direction arrows
    el("text", { x: 340, y: 132, fill: "#f97316", "font-size": "10", "font-family": "inherit" }, svg).textContent = "FLOW →";
    el("text", { x: 340, y: 195, fill: "#60a5fa", "font-size": "10", "text-anchor": "start", "font-family": "inherit" }, svg).textContent = "← RETURN";
  }

  // ---- Controller (SRC 720) ----
  _controller(svg) {
    const g = el("g", { transform: "translate(390,395)" }, svg);
    el("rect", { x: 0, y: 0, width: 110, height: 62, rx: 8, fill: "#0d1424", stroke: "#14b8a6", "stroke-width": "1.2" }, g);
    el("rect", { x: 8, y: 8, width: 94, height: 46, rx: 4, fill: "#042f2e", opacity: "0.6" }, g);
    el("text", { x: 55, y: 26, fill: "#5eead4", "font-size": "9", "text-anchor": "middle", "font-family": "inherit", "letter-spacing": "0.05em" }, g).textContent = "MiPro Sense";
    el("text", { x: 55, y: 40, fill: "#64748b", "font-size": "8", "text-anchor": "middle", "font-family": "inherit" }, g).textContent = "SRC 720";
    const led = el("circle", { cx: 100, cy: 10, r: 3, fill: "#22c55e" }, g);
    this.refs.ctrlLed = led;

    // link line to indoor
    el("path", { d: "M110,30 C400,30 460,60 520,120", fill: "none", stroke: "#14b8a6", "stroke-width": "1", opacity: "0.3", "stroke-dasharray": "4 4" }, g);
  }

  _legend(svg) {
    const g = el("g", { transform: "translate(620,440)" }, svg);
    const items = [
      ["#f97316", "Heating flow"],
      ["#60a5fa", "Return"],
      ["#0ea5e9", "Water / DHW"],
      ["#14b8a6", "eBUS link"],
    ];
    items.forEach(([c, t], i) => {
      el("circle", { cx: 0, cy: i * 16, r: 4, fill: c }, g);
      el("text", { x: 10, y: i * 16 + 3, fill: "#64748b", "font-size": "9", "font-family": "inherit" }, g).textContent = t;
    });
  }

  update(s, mode) {
    const m = MODE[mode] || MODE.standby;
    const active = m.flow;

    // pipes
    this.refs.pipeFlow.classList.toggle("paused", !active);
    this.refs.pipeRet.classList.toggle("paused", !active);

    // fan spin
    const fanSpeed = active ? 2.5 : 0;
    this.refs.fanBlades.style.animation = fanSpeed ? `spin ${fanSpeed}s linear infinite` : "none";
    if (!this._fanStyleInjected) {
      const st = document.createElement("style");
      st.textContent = "@keyframes spin{to{transform:rotate(360deg)}}";
      document.head.appendChild(st);
      this._fanStyleInjected = true;
    }
    this.refs.fanBlades.style.transformOrigin = "100px 105px";
    // blades group needs origin at fan center (relative to outdoor g)

    // temps
    const fmt = (v, d = 1) => (v == null || isNaN(v)) ? "--" : v.toFixed(d);
    this.refs.pipeFlowTemp.textContent = fmt(s.flow_temp?.value) + "°";
    this.refs.pipeRetTemp.textContent = fmt(s.return_temp?.value) + "°";
    this.refs.tankTemp.textContent = fmt(s.hwc_storage_temp?.value) + "°C";

    // water level in tank based on DHW temp fraction (40-55°C)
    const dhw = s.hwc_storage_temp?.value;
    if (dhw != null && !isNaN(dhw)) {
      const frac = Math.min(Math.max((dhw - 40) / 15, 0.08), 0.95);
      this.refs.water.setAttribute("y", String(100 + 127 * (1 - frac)));
      this.refs.water.setAttribute("height", String(127 * frac));
    }

    // case glow by mode
    this.refs.outdoorG.style.filter = active ? "drop-shadow(0 0 14px rgba(249,115,22,0.25))" : "none";
    this.refs.indoorG.style.filter = m.label === "DHW" ? "drop-shadow(0 0 14px rgba(59,130,246,0.25))" : "none";

    // pump rotor
    const pumpOn = s.pump_state?.value === "on" || s.compressor_running?.value === "on";
    this.refs.pumpRotor.style.animation = pumpOn ? "spin 1.2s linear infinite" : "none";
    this.refs.pumpRotor.style.transformOrigin = "66px 150px";

    // pipe colors by mode
    if (mode === "cooling") {
      this.refs.pipeFlow.setAttribute("stroke", "#06b6d4");
      this.refs.pipeFlowTemp.setAttribute("fill", "#67e8f9");
    } else if (mode === "hwc") {
      this.refs.pipeFlow.setAttribute("stroke", "#3b82f6");
      this.refs.pipeFlowTemp.setAttribute("fill", "#93c5fd");
    } else {
      this.refs.pipeFlow.setAttribute("stroke", "#f97316");
      this.refs.pipeFlowTemp.setAttribute("fill", "#fb923c");
    }
  }
}