const NS = "http://www.w3.org/2000/svg";
function el(tag, a, parent) {
  a = a || {};
  const e = document.createElementNS(NS, tag);
  for (const [k,v] of Object.entries(a)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
function tx(text, a, parent) {
  const e = el("text", a, parent);
  e.textContent = text;
  return e;
}
function fmt1(v) { return (v == null || isNaN(v)) ? "--" : Number(v).toFixed(1); }
function fmtI(v) { return (v == null || isNaN(v)) ? "--" : Math.round(v); }

export class SystemDiagram {
  constructor(root) {
    this.root = root;
    this.refs = {};
    this._build();
  }

  _build() {
    this.root.innerHTML = "";
    const W = 1120, H = 500;
    const svg = el("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMid meet", id: "sys-diagram-svg" });

    const defs = el("defs", {}, svg);
    defs.innerHTML = `
      <linearGradient id="dg-out" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1a2e45"/><stop offset="1" stop-color="#0a1828"/>
      </linearGradient>
      <linearGradient id="dg-in" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1a3050"/><stop offset="1" stop-color="#0a1f3a"/>
      </linearGradient>
      <linearGradient id="dg-tank" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#0d2040"/><stop offset="1" stop-color="#1a3050"/>
      </linearGradient>
      <linearGradient id="dg-ctrl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1e1a30"/><stop offset="1" stop-color="#100d20"/>
      </linearGradient>
      <filter id="f-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="f-soft"><feGaussianBlur stdDeviation="10"/></filter>
    `;

    // ambient glows
    el("ellipse", { cx: 150, cy: 280, rx: 180, ry: 150, fill: "rgba(59,130,246,0.1)", filter: "url(#f-soft)" }, svg);
    el("ellipse", { cx: 490, cy: 280, rx: 160, ry: 130, fill: "rgba(249,115,22,0.09)", filter: "url(#f-soft)" }, svg);
    el("ellipse", { cx: 800, cy: 230, rx: 120, ry: 100, fill: "rgba(14,165,233,0.08)", filter: "url(#f-soft)" }, svg);

    this._drawOutdoor(svg, 20, 50, 250, 390);
    this._drawIndoor(svg, 320, 50, 265, 390);
    this._drawTank(svg, 650, 70, 110, 330);
    this._drawController(svg, 820, 70, 190, 260);
    this._drawPipes(svg);

    this.svg = svg;
    this.root.appendChild(svg);
  }

  _drawOutdoor(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    // shadow
    el("ellipse", { cx: x+w/2, cy: y+h+18, rx: w/2-10, ry: 18, fill: "rgba(0,0,0,0.5)" }, g);
    // body
    el("rect", { x, y, width: w, height: h, rx: 14, fill: "url(#dg-out)", stroke: "rgba(59,130,246,0.35)", "stroke-width": "1.5" }, g);
    el("rect", { x, y, width: w, height: 3, rx: "2", fill: "rgba(59,130,246,0.6)" }, g);
    tx("OUTDOOR UNIT", { x: x+w/2, y: y+18, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", "letter-spacing": "0.12em", fill: "#4e6180" }, g);
    tx("Genia Air HA 7-5 OS", { x: x+w/2, y: y+30, "text-anchor": "middle", "font-size": "7", fill: "#2d3f55" }, g);

    // fan ring
    const fcx = x+w/2, fcy = y+110, fr = 65;
    el("circle", { cx: fcx, cy: fcy, r: fr+10, fill: "rgba(0,0,0,0.35)", stroke: "rgba(59,130,246,0.15)", "stroke-width": "1" }, g);
    el("circle", { cx: fcx, cy: fcy, r: fr, fill: "rgba(8,20,40,0.95)", stroke: "rgba(59,130,246,0.3)", "stroke-width": "1.5" }, g);
    // fan blades
    const fanG = el("g", { "transform-origin": fcx + " " + fcy }, g);
    this.refs.fanG = fanG;
    for (let i = 0; i < 5; i++) {
      const ang = i * 72;
      el("path", {
        d: "M " + fcx + " " + fcy + " l " + (fr*0.55) + " " + (fr*0.12) + " a" + (fr*0.38) + " " + (fr*0.38) + " 0 0 1 -" + (fr*0.28) + " " + (fr*0.3) + " z",
        fill: "rgba(59,130,246,0.5)", stroke: "rgba(59,130,246,0.3)", "stroke-width": "0.5",
        transform: "rotate(" + ang + "," + fcx + "," + fcy + ")"
      }, fanG);
    }
    el("circle", { cx: fcx, cy: fcy, r: 9, fill: "#152035", stroke: "rgba(59,130,246,0.6)", "stroke-width": "2" }, g);

    // grille lines
    for (let i = 0; i < 8; i++) {
      el("line", { x1: x+14, y1: y+200+i*14, x2: x+w-14, y2: y+200+i*14, stroke: "rgba(59,130,246,0.1)", "stroke-width": "1.2" }, g);
    }

    // ── info boxes bottom ──
    // box 1: air inlet
    el("rect", { x: x+8, y: y+h-80, width: 112, height: 72, rx: 7, fill: "rgba(0,0,0,0.55)", stroke: "rgba(6,182,212,0.2)", "stroke-width": "1" }, g);
    tx("AIR INLET", { x: x+16, y: y+h-63, "font-size": "7", "letter-spacing": "0.08em", fill: "#3d5570" }, g);
    const aiT = tx("--", { x: x+16, y: y+h-33, "font-size": "30", "font-weight": "800", fill: "#06b6d4" }, g);
    tx("°C", { x: x+16, y: y+h-33, "font-size": "11", fill: "#06b6d4" }, g);
    this.refs.air_inlet = aiT;
    tx("outside", { x: x+16, y: y+h-18, "font-size": "7.5", fill: "#2d4060" }, g);
    const outsideT = tx("--°C", { x: x+16, y: y+h-7, "font-size": "9", "font-weight": "600", fill: "#0891b2" }, g);
    this.refs.outside_temp = outsideT;

    // box 2: compressor
    el("rect", { x: x+w-124, y: y+h-80, width: 116, height: 72, rx: 7, fill: "rgba(0,0,0,0.55)", stroke: "rgba(59,130,246,0.2)", "stroke-width": "1" }, g);
    tx("COMP UTIL", { x: x+w-118, y: y+h-63, "font-size": "7", "letter-spacing": "0.08em", fill: "#3d5570" }, g);
    const utilT = tx("--%", { x: x+w-118, y: y+h-33, "font-size": "30", "font-weight": "800", fill: "#3b82f6" }, g);
    this.refs.comp_util = utilT;
    tx("speed step", { x: x+w-118, y: y+h-18, "font-size": "7.5", fill: "#2d4060" }, g);
    const speedT = tx("--", { x: x+w-118, y: y+h-7, "font-size": "9", "font-weight": "600", fill: "#2563eb" }, g);
    this.refs.comp_speed = speedT;
  }

  _drawIndoor(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    el("ellipse", { cx: x+w/2, cy: y+h+18, rx: w/2-10, ry: 18, fill: "rgba(0,0,0,0.5)" }, g);
    el("rect", { x, y, width: w, height: h, rx: 14, fill: "url(#dg-in)", stroke: "rgba(249,115,22,0.35)", "stroke-width": "1.5" }, g);
    el("rect", { x, y, width: w, height: 3, rx: "2", fill: "rgba(249,115,22,0.6)" }, g);
    tx("INDOOR UNIT", { x: x+w/2, y: y+18, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", "letter-spacing": "0.12em", fill: "#4e6180" }, g);
    tx("Genia Air HA 7-5 STB", { x: x+w/2, y: y+30, "text-anchor": "middle", "font-size": "7", fill: "#2d3f55" }, g);

    // heat exchanger plate visual
    el("rect", { x: x+20, y: y+46, width: w-40, height: 110, rx: 8, fill: "rgba(0,0,0,0.3)", stroke: "rgba(249,115,22,0.18)", "stroke-width": "1" }, g);
    for (let i = 0; i < 8; i++) {
      const gy = y+54+i*12;
      const col = i < 4 ? "rgba(249,115,22," + (0.1+i*0.02) + ")" : "rgba(59,130,246," + (0.1+(7-i)*0.02) + ")";
      el("line", { x1: x+28, y1: gy, x2: x+w-28, y2: gy, stroke: col, "stroke-width": "1.5" }, g);
    }
    tx("HEAT EXCHANGER", { x: x+w/2, y: y+62, "text-anchor": "middle", "font-size": "7", "letter-spacing": "0.06em", fill: "#2d4060" }, g);

    // refrigerant circuit temps
    el("rect", { x: x+20, y: y+165, width: w-40, height: 55, rx: 7, fill: "rgba(0,0,0,0.3)", stroke: "rgba(100,116,139,0.1)", "stroke-width": "1" }, g);
    tx("COMPRESSOR CIRCUIT", { x: x+w/2, y: y+180, "text-anchor": "middle", "font-size": "7", "letter-spacing": "0.06em", fill: "#2d4060" }, g);
    const r1 = [
      { lbl: "Inlet", ref: "comp_inlet", fill: "#06b6d4", x: x+30 },
      { lbl: "Outlet", ref: "comp_outlet", fill: "#f97316", x: x+w/2-10 },
      { lbl: "EEV Out", ref: "eev_outlet", fill: "#a855f7", x: x+w-100 },
    ];
    r1.forEach(({ lbl, ref, fill, x: rx }) => {
      tx(lbl, { x: rx, y: y+193, "font-size": "7", fill: "#3d5570" }, g);
      const vt = tx("--", { x: rx, y: y+208, "font-size": "11.5", "font-weight": "700", fill }, g);
      this.refs[ref] = vt;
    });

    // pump
    const px = x+w/2, py = y+265;
    el("circle", { cx: px, cy: py, r: 24, fill: "rgba(0,0,0,0.4)", stroke: "rgba(249,115,22,0.3)", "stroke-width": "1.5" }, g);
    el("path", { d: "M" + (px-11) + "," + (py-5) + " A15 15 0 1 1 " + (px+11) + "," + (py-5), fill: "none", stroke: "rgba(249,115,22,0.6)", "stroke-width": "2.5", "stroke-linecap": "round" }, g);
    el("polygon", { points: (px+11)+","+(py-13)+" "+(px+18)+","+(py-5)+" "+(px+4)+","+(py-5), fill: "rgba(249,115,22,0.6)" }, g);
    const pumpDot = el("circle", { cx: px, cy: py+30, r: 5, fill: "#334155" }, g);
    this.refs.pump_dot = pumpDot;
    tx("CIRC PUMP", { x: px, y: py+42, "text-anchor": "middle", "font-size": "7", "letter-spacing": "0.07em", fill: "#2d4060" }, g);
    const pumpLbl = tx("off", { x: px, y: py+54, "text-anchor": "middle", "font-size": "9", "font-weight": "600", fill: "#334155" }, g);
    this.refs.pump_lbl = pumpLbl;

    // ── big flow / return temps ──────────────────────────
    el("rect", { x: x+8, y: y+h-110, width: w-16, height: 102, rx: 8, fill: "rgba(0,0,0,0.5)", stroke: "rgba(255,255,255,0.05)", "stroke-width": "1" }, g);
    // divider
    el("line", { x1: x+w/2-5, y1: y+h-102, x2: x+w/2-5, y2: y+h-16, stroke: "rgba(255,255,255,0.08)", "stroke-width": "1" }, g);
    // flow side
    tx("FLOW", { x: x+22, y: y+h-92, "font-size": "7.5", "letter-spacing": "0.08em", fill: "#4e5a70" }, g);
    const fT = tx("--", { x: x+22, y: y+h-55, "font-size": "36", "font-weight": "800", fill: "#f97316", filter: "url(#f-glow)" }, g);
    tx("°C", { x: x+22, y: y+h-55, dy: "-14", "font-size": "14", fill: "#f97316" }, g);
    this.refs.flow_temp = fT;
    // setpoint
    const spT = tx("set --°", { x: x+22, y: y+h-24, "font-size": "9", "font-weight": "600", fill: "#7c3f10" }, g);
    this.refs.setpoint = spT;
    // return side
    tx("RETURN", { x: x+w/2+8, y: y+h-92, "font-size": "7.5", "letter-spacing": "0.08em", fill: "#3d5a80" }, g);
    const rT = tx("--", { x: x+w/2+8, y: y+h-55, "font-size": "36", "font-weight": "800", fill: "#3b82f6" }, g);
    tx("°C", { x: x+w/2+8, y: y+h-55, dy: "-14", "font-size": "14", fill: "#3b82f6" }, g);
    this.refs.return_temp = rT;
    const dtT = tx("ΔT --K", { x: x+w/2+8, y: y+h-24, "font-size": "9", "font-weight": "600", fill: "#2d4a6a" }, g);
    this.refs.delta_t = dtT;
  }

  _drawTank(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    el("ellipse", { cx: x+w/2, cy: y+h+18, rx: w/2-4, ry: 14, fill: "rgba(0,0,0,0.4)" }, g);
    el("rect", { x, y: y+16, width: w, height: h-16, rx: 12, fill: "url(#dg-tank)", stroke: "rgba(14,165,233,0.4)", "stroke-width": "1.5" }, g);
    el("ellipse", { cx: x+w/2, cy: y+16, rx: w/2, ry: 14, fill: "url(#dg-tank)", stroke: "rgba(14,165,233,0.4)", "stroke-width": "1.5" }, g);
    el("rect", { x: x+1, y: y+16, width: w-2, height: 3, rx: "1", fill: "rgba(14,165,233,0.4)" }, g);
    tx("DHW", { x: x+w/2, y: y+36, "text-anchor": "middle", "font-size": "9", "font-weight": "700", "letter-spacing": "0.1em", fill: "#4e6180" }, g);
    tx("TANK", { x: x+w/2, y: y+48, "text-anchor": "middle", "font-size": "9", "font-weight": "700", "letter-spacing": "0.1em", fill: "#4e6180" }, g);

    // water fill
    const wh = h * 0.6;
    el("rect", { x: x+6, y: y+16+h-wh-20, width: w-12, height: wh, rx: "6", fill: "rgba(14,165,233,0.1)" }, g);
    for (let i = 0; i < 5; i++) {
      el("path", {
        d: "M" + (x+10) + "," + (y+16+h-wh-14+i*22) + " q" + ((w-20)/4) + ",-7 " + ((w-20)/2) + ",0 q" + ((w-20)/4) + ",7 " + ((w-20)/2) + ",0",
        fill: "none", stroke: "rgba(14,165,233,0.15)", "stroke-width": "1"
      }, g);
    }

    // temp display
    el("rect", { x: x+8, y: y+h-80, width: w-16, height: 72, rx: 7, fill: "rgba(0,0,0,0.55)", stroke: "rgba(14,165,233,0.2)", "stroke-width": "1" }, g);
    tx("STORAGE", { x: x+w/2, y: y+h-62, "text-anchor": "middle", "font-size": "7", "letter-spacing": "0.08em", fill: "#3d5570" }, g);
    const dhwT = tx("--", { x: x+w/2, y: y+h-33, "text-anchor": "middle", "font-size": "30", "font-weight": "800", fill: "#38bdf8" }, g);
    this.refs.dhw_temp = dhwT;
    tx("°C", { x: x+w/2+2, y: y+h-33, "font-size": "11", fill: "#38bdf8" }, g);
    tx("TARGET", { x: x+w/2, y: y+h-18, "text-anchor": "middle", "font-size": "7", fill: "#2d4060" }, g);
    const dhwTgt = tx("-- °C", { x: x+w/2, y: y+h-7, "text-anchor": "middle", "font-size": "10", "font-weight": "600", fill: "#0369a1" }, g);
    this.refs.dhw_target = dhwTgt;
  }

  _drawController(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    el("rect", { x, y, width: w, height: h, rx: 14, fill: "url(#dg-ctrl)", stroke: "rgba(168,85,247,0.35)", "stroke-width": "1.5" }, g);
    el("rect", { x, y, width: w, height: 3, rx: "2", fill: "rgba(168,85,247,0.6)" }, g);
    tx("CONTROLLER", { x: x+w/2, y: y+18, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", "letter-spacing": "0.12em", fill: "#4e6180" }, g);
    tx("MiPro Sense SRC 720", { x: x+w/2, y: y+30, "text-anchor": "middle", "font-size": "7", fill: "#2d3f55" }, g);
    el("rect", { x: x+12, y: y+40, width: w-24, height: h-52, rx: 8, fill: "rgba(0,0,0,0.5)", stroke: "rgba(168,85,247,0.1)", "stroke-width": "1" }, g);

    const rows = [
      { lbl: "Mode", ref: "ctrl_mode" },
      { lbl: "HC Status", ref: "ctrl_hc" },
      { lbl: "Z1 Mode", ref: "ctrl_z1" },
      { lbl: "Heat Curve", ref: "ctrl_curve" },
      { lbl: "Outside T", ref: "ctrl_outside" },
      { lbl: "DHW Mode", ref: "ctrl_hwc" },
      { lbl: "Max Flow", ref: "ctrl_maxflow" },
    ];
    rows.forEach(({ lbl, ref }, i) => {
      const ry = y + 58 + i * 26;
      tx(lbl, { x: x+20, y: ry, "font-size": "8.5", fill: "#3d5570" }, g);
      const vt = tx("--", { x: x+w-18, y: ry, "text-anchor": "end", "font-size": "9", "font-weight": "600", fill: "#7c8ca0" }, g);
      this.refs[ref] = vt;
    });
  }

  _drawPipes(svg) {
    const g = el("g", {}, svg);
    // ── Outdoor (right=270) → Indoor (left=320): flow top, return bottom
    const fY = 175, rY = 215;
    // glow tracks
    el("line", { x1: 270, y1: fY, x2: 320, y2: fY, stroke: "#f97316", "stroke-width": "7", opacity: "0.15" }, g);
    el("line", { x1: 270, y1: rY, x2: 320, y2: rY, stroke: "#3b82f6", "stroke-width": "7", opacity: "0.15" }, g);
    // animated flow lines
    const pf = el("line", { x1: 270, y1: fY, x2: 320, y2: fY, stroke: "#f97316", "stroke-width": "2.5", "stroke-dasharray": "10 7", "stroke-linecap": "round" }, g);
    const pr = el("line", { x1: 320, y1: rY, x2: 270, y2: rY, stroke: "#3b82f6", "stroke-width": "2.5", "stroke-dasharray": "10 7", "stroke-linecap": "round" }, g);
    this.refs.pipe_flow = pf;
    this.refs.pipe_return = pr;

    // labels
    tx("FLOW →", { x: 295, y: fY-7, "text-anchor": "middle", "font-size": "7", fill: "rgba(249,115,22,0.6)" }, g);
    tx("← RETURN", { x: 295, y: rY+15, "text-anchor": "middle", "font-size": "7", fill: "rgba(59,130,246,0.6)" }, g);

    // ── Indoor (right=585) → Tank (left=650): DHW branch
    const dhwY = 240;
    el("line", { x1: 585, y1: dhwY, x2: 650, y2: dhwY, stroke: "#38bdf8", "stroke-width": "7", opacity: "0.12" }, g);
    const pdhw = el("line", { x1: 585, y1: dhwY, x2: 650, y2: dhwY, stroke: "#38bdf8", "stroke-width": "2.5", "stroke-dasharray": "10 7", "stroke-linecap": "round" }, g);
    this.refs.pipe_dhw = pdhw;
    tx("DHW →", { x: 617, y: dhwY-7, "text-anchor": "middle", "font-size": "7", fill: "rgba(56,189,248,0.5)" }, g);

    // ── eBUS data bus: Indoor → Controller (dashed thin)
    el("path", { d: "M 585 320 H 820", stroke: "rgba(168,85,247,0.35)", "stroke-width": "1.5", "stroke-dasharray": "6 5", fill: "none" }, g);
    tx("eBUS", { x: 702, y: 334, "text-anchor": "middle", "font-size": "7", fill: "rgba(168,85,247,0.4)" }, g);

    // connection dots
    [[270,fY],[320,fY],[270,rY],[320,rY],[585,dhwY],[650,dhwY]].forEach(([cx,cy]) => {
      el("circle", { cx, cy, r: 4, fill: "#0a1828", stroke: "rgba(255,255,255,0.18)", "stroke-width": "1.5" }, g);
    });
  }

  update(sensors, mode) {
    const s = sensors;
    const isActive = !["standby","ready","off"].includes(mode);
    const isHeat = mode.includes("heat") || mode === "heating";
    const isHWC = mode.includes("hwc") || mode.includes("water");
    const isCool = mode.includes("cool");
    const isDice = mode.includes("deic") || mode.includes("defrost");

    // fan animation
    if (this.refs.fanG) {
      const dur = isActive ? (s.compressor_util?.value > 60 ? "0.7s" : "1.5s") : "4s";
      const paused = !isActive ? "paused" : "running";
      this.refs.fanG.style.animationPlayState = paused;
      this.refs.fanG.style.animation = `fan-spin ${dur} linear infinite`;
      this.refs.fanG.style.transformOrigin = "center";
    }

    // pipe animations
    const flowColor = isHeat ? "#f97316" : isCool ? "#06b6d4" : isDice ? "#a855f7" : "#3b82f6";
    const setPipe = (el, color, active) => {
      if (!el) return;
      el.setAttribute("stroke", color);
      el.style.animationPlayState = active ? "running" : "paused";
      el.style.animation = active ? "flow-anim 1.2s linear infinite" : "none";
    };
    setPipe(this.refs.pipe_flow, flowColor, isActive);
    setPipe(this.refs.pipe_return, "#3b82f6", isActive);
    setPipe(this.refs.pipe_dhw, "#38bdf8", isHWC || isActive);

    // pump dot
    const pumpOn = s.pump_state?.value !== "off" && s.pump_state?.value != null;
    if (this.refs.pump_dot) this.refs.pump_dot.setAttribute("fill", pumpOn ? "#22c55e" : "#334155");
    if (this.refs.pump_lbl) {
      this.refs.pump_lbl.textContent = s.pump_state?.value || (s.circ_pump?.value) || "--";
      this.refs.pump_lbl.setAttribute("fill", pumpOn ? "#4ade80" : "#334155");
    }

    // temps
    if (this.refs.flow_temp) {
      this.refs.flow_temp.textContent = fmt1(s.flow_temp?.value);
    }
    if (this.refs.return_temp) {
      this.refs.return_temp.textContent = fmt1(s.return_temp?.value);
    }
    if (this.refs.setpoint) {
      this.refs.setpoint.textContent = "set " + fmt1(s.setpoint_flow?.value) + "°";
    }
    if (this.refs.delta_t) {
      const dt = s.delta_t?.value;
      this.refs.delta_t.textContent = "ΔT " + (dt != null ? (dt > 0 ? "+" : "") + dt.toFixed(1) : "--") + "K";
      this.refs.delta_t.setAttribute("fill", dt > 5 ? "#f97316" : dt > 2 ? "#fbbf24" : "#2d4a6a");
    }
    if (this.refs.air_inlet) this.refs.air_inlet.textContent = fmt1(s.air_inlet_temp?.value);
    if (this.refs.outside_temp) this.refs.outside_temp.textContent = fmt1(s.outside_temp?.value) + "°C";
    if (this.refs.comp_util) {
      const u = s.compressor_util?.value;
      this.refs.comp_util.textContent = (u != null ? fmtI(u) : "--") + "%";
      this.refs.comp_util.setAttribute("fill", u > 80 ? "#ef4444" : u > 50 ? "#f97316" : "#3b82f6");
    }
    if (this.refs.comp_speed) this.refs.comp_speed.textContent = "step " + (s.compressor_speed?.value ?? "--");
    if (this.refs.comp_inlet) this.refs.comp_inlet.textContent = fmt1(s.compressor_inlet?.value) + "°";
    if (this.refs.comp_outlet) this.refs.comp_outlet.textContent = fmt1(s.compressor_outlet?.value) + "°";
    if (this.refs.eev_outlet) this.refs.eev_outlet.textContent = fmt1(s.eev_outlet?.value) + "°";
    if (this.refs.dhw_temp) this.refs.dhw_temp.textContent = fmt1(s.hwc_storage_temp?.value || s.hwc_storage_ctls2?.value);
    if (this.refs.dhw_target) this.refs.dhw_target.textContent = fmtI(s.hwc_desired?.value) + " °C";
    if (this.refs.ctrl_mode) this.refs.ctrl_mode.textContent = s.op_mode?.value || "--";
    if (this.refs.ctrl_hc) this.refs.ctrl_hc.textContent = s.stav_topeni?.value || s.hc1_pump_status?.value || "--";
    if (this.refs.ctrl_z1) this.refs.ctrl_z1.textContent = s.z1_op_mode?.value || "--";
    if (this.refs.ctrl_curve) this.refs.ctrl_curve.textContent = s.heat_curve?.value ?? "--";
    if (this.refs.ctrl_outside) {
      const ot = s.outside_temp?.value;
      this.refs.ctrl_outside.textContent = ot != null ? fmt1(ot) + " °C" : "--";
      this.refs.ctrl_outside.setAttribute("fill", ot < 0 ? "#38bdf8" : ot < 5 ? "#7dd3fc" : "#7c8ca0");
    }
    if (this.refs.ctrl_hwc) this.refs.ctrl_hwc.textContent = s.hwc_mode?.value || "--";
    if (this.refs.ctrl_maxflow) this.refs.ctrl_maxflow.textContent = (s.hc1_max_flow?.value ?? "--") + " °C";
  }
}
