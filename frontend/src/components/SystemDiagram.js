const NS = "http://www.w3.org/2000/svg";
function el(tag, a, parent) {
  a = a || {};
  const e = document.createElementNS(NS, tag);
  for (const [k,v] of Object.entries(a)) e.setAttribute(k,v);
  if (parent) parent.appendChild(e);
  return e;
}
function tx(text, a, parent) {
  const e = el("text", a, parent);
  e.textContent = text;
  return e;
}
function fmt1(v,d=1) { return (v==null||isNaN(v)||v===""||v==="unknown")?"--":Number(v).toFixed(d); }
function fmtI(v) { return (v==null||isNaN(v))?"--":Math.round(v); }
function fmts(v) { return (v==null||v===""||v==="unknown")?"--":String(v); }

export class SystemDiagram {
  constructor(root) {
    this.root = root;
    this.refs = {};
    this._animFrame = null;
    this._fanAngle = 0;
    this._build();
    this._startFanAnim();
  }

  _build() {
    this.root.innerHTML = "";
    const W = 1240, H = 440;
    const svg = el("svg", { viewBox: "0 0 "+W+" "+H, preserveAspectRatio:"xMidYMid meet", id:"sys-diagram-svg" });

    const defs = el("defs", {}, svg);
    defs.innerHTML = `
      <linearGradient id="g-out" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0d2040"/>
        <stop offset="1" stop-color="#06111e"/>
      </linearGradient>
      <linearGradient id="g-in" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0d2a40"/>
        <stop offset="1" stop-color="#061520"/>
      </linearGradient>
      <linearGradient id="g-tank" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#0a1f3a"/>
        <stop offset="0.6" stop-color="#143a5a"/>
        <stop offset="1" stop-color="#1a4a70"/>
      </linearGradient>
      <linearGradient id="g-ctrl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1a1430"/>
        <stop offset="1" stop-color="#0d0a1e"/>
      </linearGradient>
      <linearGradient id="g-flow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#f97316"/>
        <stop offset="1" stop-color="#ef4444"/>
      </linearGradient>
      <linearGradient id="g-ret" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#38bdf8"/>
        <stop offset="1" stop-color="#4f7cf8"/>
      </linearGradient>
      <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="6" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="glow-sm" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <filter id="blur-bg">
        <feGaussianBlur stdDeviation="18"/>
      </filter>
      <marker id="arrow-flow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#f97316" opacity="0.8"/>
      </marker>
      <marker id="arrow-ret" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
        <path d="M0 0 L6 3 L0 6 z" fill="#38bdf8" opacity="0.8"/>
      </marker>
      <pattern id="grid-pat" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0 L0 0 0 20" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="0.5"/>
      </pattern>
    `;

    // background
    el("rect", {x:0,y:0,width:W,height:H,fill:"#030810"}, svg);
    el("rect", {x:0,y:0,width:W,height:H,fill:"url(#grid-pat)"}, svg);

    // ambient blobs
    el("ellipse",{cx:155,cy:220,rx:200,ry:160,fill:"rgba(56,189,248,0.07)",filter:"url(#blur-bg)"},svg);
    el("ellipse",{cx:490,cy:220,rx:200,ry:160,fill:"rgba(249,115,22,0.06)",filter:"url(#blur-bg)"},svg);
    el("ellipse",{cx:810,cy:220,rx:150,ry:140,fill:"rgba(56,189,248,0.05)",filter:"url(#blur-bg)"},svg);
    el("ellipse",{cx:1090,cy:200,rx:120,ry:120,fill:"rgba(168,110,245,0.06)",filter:"url(#blur-bg)"},svg);

    // Draw all units
    this._drawOutdoor(svg, 20, 30, 265, 380);
    this._drawIndoor(svg, 320, 30, 275, 380);
    this._drawTank(svg, 640, 55, 115, 330);
    this._drawController(svg, 810, 50, 220, 300);
    this._drawPipes(svg);
    this._drawLegend(svg, W, H);

    this.svg = svg;
    this.root.appendChild(svg);
  }

  _drawOutdoor(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    // drop shadow
    el("ellipse",{cx:x+w/2,cy:y+h+16,rx:w/2-10,ry:16,fill:"rgba(0,0,0,0.6)"},g);
    // chassis
    el("rect",{x,y,width:w,height:h,rx:16,fill:"url(#g-out)",stroke:"rgba(56,189,248,0.4)","stroke-width":"1.5"},g);
    // top accent bar
    el("rect",{x:x+1,y:y+1,width:w-2,height:3,rx:"2",fill:"rgba(56,189,248,0.7)"},g);
    // brand label
    tx("OUTDOOR UNIT",{x:x+w/2,y:y+18,"text-anchor":"middle","font-size":"8","font-weight":"700","letter-spacing":"0.14em",fill:"#2a4a6a"},g);
    tx("Genia Air HA 7-5 OS",{x:x+w/2,y:y+30,"text-anchor":"middle","font-size":"7",fill:"#1a3050"},g);

    // fan housing ring
    const fcx=x+w/2, fcy=y+118, fr=70;
    el("circle",{cx:fcx,cy:fcy,r:fr+15,fill:"rgba(0,0,0,0.5)",stroke:"rgba(56,189,248,0.1)","stroke-width":"1.5"},g);
    el("circle",{cx:fcx,cy:fcy,r:fr+8,fill:"rgba(0,0,0,0.4)",stroke:"rgba(56,189,248,0.2)","stroke-width":"1"},g);
    // fan ring inner
    el("circle",{cx:fcx,cy:fcy,r:fr,fill:"rgba(4,12,28,0.95)",stroke:"rgba(56,189,248,0.35)","stroke-width":"1.5"},g);

    // fan blades group (animated via RAF)
    const fanG = el("g",{},g);
    this.refs.fanG = fanG;
    this.refs.fanCx = fcx;
    this.refs.fanCy = fcy;
    for (let i=0; i<6; i++) {
      const ang = i*60;
      el("path",{
        d:`M ${fcx} ${fcy} l ${fr*0.5} ${fr*0.08} a${fr*0.4} ${fr*0.4} 0 0 1 -${fr*0.3} ${fr*0.32} z`,
        fill:"rgba(56,189,248,0.45)",stroke:"rgba(56,189,248,0.25)","stroke-width":"0.5",
        transform:`rotate(${ang},${fcx},${fcy})`
      },fanG);
    }
    el("circle",{cx:fcx,cy:fcy,r:10,fill:"#0a1828",stroke:"rgba(56,189,248,0.7)","stroke-width":"2"},g);
    el("circle",{cx:fcx,cy:fcy,r:4,fill:"rgba(56,189,248,0.6)"},g);

    // heat exchanger grilles
    for (let i=0; i<9; i++) {
      el("line",{x1:x+14,y1:y+208+i*14,x2:x+w-14,y2:y+208+i*14,stroke:"rgba(56,189,248,0.1)","stroke-width":"1.3"},g);
    }

    // Info panels
    // Air Inlet panel
    el("rect",{x:x+8,y:y+h-115,width:117,height:107,rx:8,fill:"rgba(0,0,0,0.6)",stroke:"rgba(6,182,212,0.25)","stroke-width":"1"},g);
    tx("AIR INLET",{x:x+16,y:y+h-98,"font-size":"7","letter-spacing":"0.09em",fill:"#2a4a6a"},g);
    this.refs.air_inlet = tx("--",{x:x+16,y:y+h-66,"font-size":"34","font-weight":"800",fill:"#06b6d4",filter:"url(#glow-sm)"},g);
    tx("°C",{x:x+16,y:y+h-66,"font-size":"13",fill:"#06b6d4"},g).setAttribute("dy","3");
    // actually need to place °C right
    this.refs.air_inlet_unit = el("text",{x:x+96,y:y+h-66,"font-size":"14","font-weight":"400",fill:"rgba(6,182,212,0.6)","text-anchor":"start"},g);
    this.refs.air_inlet_unit.textContent = "°C";
    this.refs.air_inlet_lbl = tx("AIR TEMP",{x:x+16,y:y+h-50,"font-size":"6.5","letter-spacing":"0.07em",fill:"rgba(6,182,212,0.5)"},g);
    el("line",{x1:x+16,y1:y+h-44,x2:x+117,y2:y+h-44,stroke:"rgba(6,182,212,0.15)","stroke-width":"0.5"},g);
    tx("OUTSIDE",{x:x+16,y:y+h-33,"font-size":"7","letter-spacing":"0.09em",fill:"#2a4a6a"},g);
    this.refs.outside_diag = tx("--°C",{x:x+16,y:y+h-19,"font-size":"11","font-weight":"600",fill:"rgba(6,182,212,0.8)"},g);

    // Right panel: compressor stats
    el("rect",{x:x+w-128,y:y+h-115,width:120,height:107,rx:8,fill:"rgba(0,0,0,0.6)",stroke:"rgba(168,110,245,0.25)","stroke-width":"1"},g);
    tx("COMPRESSOR",{x:x+w-120,y:y+h-98,"font-size":"7","letter-spacing":"0.09em",fill:"#2a2a4a"},g);
    this.refs.comp_util_diag = tx("--",{x:x+w-120,y:y+h-67,"font-size":"34","font-weight":"800",fill:"#a86ef5"},g);
    el("text",{x:x+w-120,y:y+h-67,"font-size":"14","font-weight":"400",fill:"rgba(168,110,245,0.5)","dy":"3"},g).textContent="%";
    this.refs.comp_speed_diag = tx("step --",{x:x+w-120,y:y+h-50,"font-size":"7.5","font-weight":"500",fill:"rgba(168,110,245,0.6)"},g);
    el("line",{x1:x+w-120,y1:y+h-44,x2:x+w-16,y2:y+h-44,stroke:"rgba(168,110,245,0.15)","stroke-width":"0.5"},g);
    tx("INLET / OUTLET",{x:x+w-120,y:y+h-33,"font-size":"7","letter-spacing":"0.07em",fill:"#2a2a4a"},g);
    this.refs.comp_io = tx("-- / --°C",{x:x+w-120,y:y+h-19,"font-size":"10","font-weight":"500",fill:"rgba(168,110,245,0.7)"},g);

    return g;
  }

  _drawIndoor(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    el("ellipse",{cx:x+w/2,cy:y+h+16,rx:w/2-10,ry:16,fill:"rgba(0,0,0,0.5)"},g);
    el("rect",{x,y,width:w,height:h,rx:16,fill:"url(#g-in)",stroke:"rgba(249,115,22,0.4)","stroke-width":"1.5"},g);
    el("rect",{x:x+1,y:y+1,width:w-2,height:3,rx:"2",fill:"rgba(249,115,22,0.7)"},g);
    tx("INDOOR UNIT",{x:x+w/2,y:y+18,"text-anchor":"middle","font-size":"8","font-weight":"700","letter-spacing":"0.14em",fill:"#2a3a1a"},g);
    tx("Genia Air HA 7-5 STB",{x:x+w/2,y:y+30,"text-anchor":"middle","font-size":"7",fill:"#1a2a10"},g);

    // Hydraulic circuit visualization
    // Flow pipe (horizontal top)
    const pipeY1 = y + 65, pipeY2 = y + h - 65;
    const px1 = x+16, px2 = x+w-16;
    el("rect",{x:px1,y:pipeY1-6,width:px2-px1,height:12,rx:6,fill:"rgba(249,115,22,0.15)",stroke:"rgba(249,115,22,0.3)","stroke-width":"1"},g);
    // animated flow dots
    const flowPipe = el("line",{x1:px1,y1:pipeY1,x2:px2,y2:pipeY1,stroke:"rgba(249,115,22,0.6)","stroke-width":"2","stroke-dasharray":"8 6"},g);
    this.refs.pipe_flow_in = flowPipe;
    tx("FLOW",{x:px1+6,y:pipeY1-10,"font-size":"6.5","letter-spacing":"0.07em",fill:"rgba(249,115,22,0.5)"},g);
    this.refs.flow_diag = tx("-- °C",{x:px2-6,y:pipeY1-10,"text-anchor":"end","font-size":"10","font-weight":"600",fill:"#f97316"},g);

    // Return pipe
    el("rect",{x:px1,y:pipeY2-6,width:px2-px1,height:12,rx:6,fill:"rgba(56,189,248,0.12)",stroke:"rgba(56,189,248,0.3)","stroke-width":"1"},g);
    const retPipe = el("line",{x1:px2,y1:pipeY2,x2:px1,y2:pipeY2,stroke:"rgba(56,189,248,0.6)","stroke-width":"2","stroke-dasharray":"8 6"},g);
    this.refs.pipe_ret_in = retPipe;
    tx("RETURN",{x:px1+6,y:pipeY2+16,"font-size":"6.5","letter-spacing":"0.07em",fill:"rgba(56,189,248,0.5)"},g);
    this.refs.return_diag = tx("-- °C",{x:px2-6,y:pipeY2+16,"text-anchor":"end","font-size":"10","font-weight":"600",fill:"#38bdf8"},g);

    // Heat exchanger block (center)
    const hxX = x+30, hxY = y+90, hxW = w-60, hxH = h-195;
    el("rect",{x:hxX,y:hxY,width:hxW,height:hxH,rx:10,fill:"rgba(0,0,0,0.5)",stroke:"rgba(255,255,255,0.08)","stroke-width":"1"},g);
    // HX fins
    for (let i=0; i<8; i++) {
      const fy = hxY+12+i*(hxH-24)/7;
      el("line",{x1:hxX+12,y1:fy,x2:hxX+hxW-12,y2:fy,stroke:"rgba(249,115,22,0.12)","stroke-width":"1.5"},g);
    }
    tx("HEAT EXCHANGER",{x:x+w/2,y:hxY+hxH/2-12,"text-anchor":"middle","font-size":"7.5","font-weight":"600","letter-spacing":"0.08em",fill:"rgba(249,115,22,0.3)"},g);

    // Pump indicator
    const pumpcx = x+w/2, pumpcy = hxY+hxH/2+10;
    el("circle",{cx:pumpcx,cy:pumpcy,r:18,fill:"rgba(0,0,0,0.6)",stroke:"rgba(255,255,255,0.1)","stroke-width":"1.5"},g);
    el("circle",{cx:pumpcx,cy:pumpcy,r:12,fill:"rgba(255,255,255,0.03)",stroke:"rgba(255,255,255,0.08)","stroke-width":"1"},g);
    // pump arrows
    const pa = el("path",{d:`M ${pumpcx-6} ${pumpcy-9} A 10 10 0 1 1 ${pumpcx+9} ${pumpcy-6}`,fill:"none",stroke:"rgba(34,197,94,0.5)","stroke-width":"2","stroke-linecap":"round"},g);
    el("path",{d:`M ${pumpcx+9} ${pumpcy-6} l 4 -2 -1 5`,fill:"rgba(34,197,94,0.5)"},g);
    this.refs.pump_circ = el("circle",{cx:pumpcx,cy:pumpcy,r:5,fill:"#334155"},g);
    this.refs.pump_lbl_diag = tx("pump",{x:pumpcx,y:pumpcy+28,"text-anchor":"middle","font-size":"7",fill:"#334155"},g);

    // Delta-T display
    const dtY = hxY + hxH/2 - 36;
    el("rect",{x:x+w/2-32,y:dtY-14,width:64,height:20,rx:5,fill:"rgba(0,0,0,0.5)",stroke:"rgba(255,255,255,0.08)","stroke-width":"1"},g);
    this.refs.delta_t_diag = tx("ΔT --K",{x:x+w/2,y:dtY,"text-anchor":"middle","font-size":"9","font-weight":"700",fill:"#4e6180"},g);

    // Set-point label
    this.refs.setpoint_diag = tx("set --°C",{x:x+w/2,y:y+h-50,"text-anchor":"middle","font-size":"8","font-weight":"600",fill:"rgba(249,115,22,0.4)"},g);
    // Weighted supply
    this.refs.weighted_diag = tx("wt --°C",{x:x+w/2,y:y+h-38,"text-anchor":"middle","font-size":"7.5",fill:"rgba(255,255,255,0.2)"},g);

    return g;
  }

  _drawTank(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    // drop shadow
    el("ellipse",{cx:x+w/2,cy:y+h+16,rx:w/2-6,ry:12,fill:"rgba(0,0,0,0.5)"},g);
    // tank body — cylindrical look
    el("rect",{x,y:y+15,width:w,height:h-15,rx:w/2-4,fill:"url(#g-tank)",stroke:"rgba(56,189,248,0.4)","stroke-width":"1.5"},g);
    // top cap ellipse
    el("ellipse",{cx:x+w/2,cy:y+15,rx:w/2,ry:12,fill:"rgba(26,74,112,0.9)",stroke:"rgba(56,189,248,0.4)","stroke-width":"1.5"},g);
    // bottom cap
    el("ellipse",{cx:x+w/2,cy:y+h,rx:w/2,ry:12,fill:"rgba(10,20,40,0.8)",stroke:"rgba(56,189,248,0.3)","stroke-width":"1"},g);
    // accent line
    el("rect",{x:x+1,y:y+15,width:w-2,height:2,rx:1,fill:"rgba(56,189,248,0.6)"},g);

    tx("DHW",{x:x+w/2,y:y+32,"text-anchor":"middle","font-size":"8","font-weight":"700","letter-spacing":"0.1em",fill:"#1a3a5a"},g);
    tx("TANK",{x:x+w/2,y:y+42,"text-anchor":"middle","font-size":"7","letter-spacing":"0.1em",fill:"#1a3a5a"},g);

    // water fill indicator
    this.refs.tank_fill = el("rect",{x:x+8,y:y+h*0.4,width:w-16,height:h*0.5,rx:3,fill:"rgba(56,189,248,0.1)"},g);

    // big temperature
    this.refs.dhw_temp_diag = tx("--",{x:x+w/2,y:y+h/2+16,"text-anchor":"middle","font-size":"38","font-weight":"800",fill:"#38bdf8",filter:"url(#glow-sm)"},g);
    tx("°C",{x:x+w/2+30,y:y+h/2+10,"font-size":"14","font-weight":"400",fill:"rgba(56,189,248,0.6)"},g);
    this.refs.dhw_target_diag = tx("tgt --°C",{x:x+w/2,y:y+h/2+34,"text-anchor":"middle","font-size":"8.5","font-weight":"500",fill:"rgba(56,189,248,0.5)"},g);

    // labels
    el("line",{x1:x+12,y1:y+h-55,x2:x+w-12,y2:y+h-55,stroke:"rgba(56,189,248,0.1)","stroke-width":"0.8"},g);
    tx("STORAGE",{x:x+w/2,y:y+h-40,"text-anchor":"middle","font-size":"6.5","letter-spacing":"0.09em",fill:"rgba(56,189,248,0.4)"},g);
    this.refs.dhw_mode_diag = tx("auto",{x:x+w/2,y:y+h-26,"text-anchor":"middle","font-size":"9","font-weight":"600",fill:"rgba(56,189,248,0.6)"},g);

    return g;
  }

  _drawController(svg, x, y, w, h) {
    const g = el("g", {}, svg);
    el("ellipse",{cx:x+w/2,cy:y+h+16,rx:w/2-10,ry:12,fill:"rgba(0,0,0,0.5)"},g);
    el("rect",{x,y,width:w,height:h,rx:14,fill:"url(#g-ctrl)",stroke:"rgba(168,110,245,0.4)","stroke-width":"1.5"},g);
    el("rect",{x:x+1,y:y+1,width:w-2,height:3,rx:2,fill:"rgba(168,110,245,0.7)"},g);
    tx("CONTROLLER",{x:x+w/2,y:y+18,"text-anchor":"middle","font-size":"8","font-weight":"700","letter-spacing":"0.14em",fill:"#2a1a4a"},g);
    tx("MiPro Sense SRC 720",{x:x+w/2,y:y+30,"text-anchor":"middle","font-size":"7",fill:"#1a1030"},g);

    // Screen area
    el("rect",{x:x+14,y:y+40,width:w-28,height:h-110,rx:8,fill:"rgba(0,0,0,0.7)",stroke:"rgba(168,110,245,0.2)","stroke-width":"1"},g);

    // Screen content rows
    const sx = x+22, sw = w-44, rh=22, sy=y+52;
    const rows = [
      {lbl:"MODE",id:"ctrl-mode"},
      {lbl:"ROOM",id:"ctrl-room"},
      {lbl:"Z1 OP",id:"ctrl-z1"},
      {lbl:"HWC",id:"ctrl-hwc"},
      {lbl:"CURVE",id:"ctrl-curve"},
      {lbl:"SIGNAL",id:"ctrl-signal"},
      {lbl:"RUNNING",id:"ctrl-running"},
    ];
    rows.forEach((r,i) => {
      const ry = sy + i*rh;
      if (i>0) el("line",{x1:sx,y1:ry-2,x2:sx+sw,y2:ry-2,stroke:"rgba(168,110,245,0.08)","stroke-width":"0.5"},g);
      tx(r.lbl+":",{x:sx,y:ry+12,"font-size":"7.5","letter-spacing":"0.06em",fill:"#2a1a4a"},g);
      this.refs[r.id] = tx("--",{x:sx+sw,y:ry+12,"text-anchor":"end","font-size":"8.5","font-weight":"600",fill:"rgba(168,110,245,0.75)"},g);
    });

    // Status LED row
    const ledY = y + h - 62;
    el("line",{x1:x+14,y1:ledY,x2:x+w-14,y2:ledY,stroke:"rgba(168,110,245,0.12)","stroke-width":"0.8"},g);
    tx("STATUS",{x:x+22,y:ledY+14,"font-size":"7","letter-spacing":"0.07em",fill:"#2a1a4a"},g);
    this.refs.ctrl_status = tx("--",{x:x+w-22,y:ledY+14,"text-anchor":"end","font-size":"9","font-weight":"600",fill:"rgba(168,110,245,0.7)"},g);

    // ebus LED
    this.refs.ctrl_ebus_dot = el("circle",{cx:x+22,cy:y+h-32,r:5,fill:"#334155"},g);
    tx("eBUS",{x:x+32,y:y+h-28,"font-size":"7","letter-spacing":"0.06em",fill:"#2a1a4a"},g);
    this.refs.ctrl_uptime = tx("up --",{x:x+w-22,y:y+h-28,"text-anchor":"end","font-size":"7.5",fill:"rgba(168,110,245,0.4)"},g);

    return g;
  }

  _drawPipes(svg) {
    const g = el("g", {}, svg);

    // Refrigerant pipes: outdoor → indoor
    const fY = 95, rY = 375;
    // Flow pipe (hot)
    const fp = el("path",{d:`M 285 ${fY} C 310 ${fY} 310 ${fY} 320 ${fY}`,fill:"none",stroke:"rgba(249,115,22,0.6)","stroke-width":"5","stroke-linecap":"round"},g);
    // animated overlay
    const fp2 = el("path",{d:`M 285 ${fY} C 310 ${fY} 310 ${fY} 320 ${fY}`,fill:"none",stroke:"url(#g-flow)","stroke-width":"3","stroke-dasharray":"10 8","stroke-linecap":"round"},g);
    this.refs.pipe_flow = fp2;
    el("text",{x:303,y:fY-9,"font-size":"7","text-anchor":"middle",fill:"rgba(249,115,22,0.5)"},g).textContent="FLOW";

    // Return pipe (cold)
    const rp2 = el("path",{d:`M 320 ${rY} C 310 ${rY} 310 ${rY} 285 ${rY}`,fill:"none",stroke:"url(#g-ret)","stroke-width":"3","stroke-dasharray":"10 8","stroke-linecap":"round"},g);
    this.refs.pipe_return = rp2;
    el("path",{d:`M 285 ${rY} C 310 ${rY} 310 ${rY} 320 ${rY}`,fill:"none",stroke:"rgba(56,189,248,0.6)","stroke-width":"5","stroke-linecap":"round"},g);
    el("text",{x:303,y:rY+15,"font-size":"7","text-anchor":"middle",fill:"rgba(56,189,248,0.5)"},g).textContent="RETURN";

    // DHW pipe: indoor unit → tank
    const dhwY = 230;
    const dhwP = el("path",{d:`M 595 ${dhwY} C 618 ${dhwY} 618 ${dhwY} 640 ${dhwY}`,fill:"none",stroke:"rgba(56,189,248,0.6)","stroke-width":"3","stroke-dasharray":"8 6"},g);
    this.refs.pipe_dhw = dhwP;
    el("path",{d:`M 595 ${dhwY} C 618 ${dhwY} 618 ${dhwY} 640 ${dhwY}`,fill:"none",stroke:"rgba(56,189,248,0.3)","stroke-width":"5","stroke-linecap":"round"},g);
    el("text",{x:618,y:dhwY-9,"font-size":"6.5","text-anchor":"middle",fill:"rgba(56,189,248,0.4)"},g).textContent="DHW";

    // eBUS data line: indoor → controller
    const ebusY = 310;
    el("line",{x1:595,y1:ebusY,x2:810,y2:ebusY,stroke:"rgba(168,110,245,0.3)","stroke-width":"1.5","stroke-dasharray":"6 5"},g);
    el("text",{x:702,y:ebusY+12,"text-anchor":"middle","font-size":"7",fill:"rgba(168,110,245,0.4)"},g).textContent="eBUS";
    el("circle",{cx:702,cy:ebusY,r:3,fill:"rgba(168,110,245,0.3)"},g);

    // connection dots
    [[285,fY],[320,fY],[285,rY],[320,rY],[595,dhwY],[640,dhwY]].forEach(([cx,cy]) => {
      el("circle",{cx,cy,r:5,fill:"#06111e",stroke:"rgba(255,255,255,0.2)","stroke-width":"1.5"},g);
    });
  }

  _drawLegend(svg, W, H) {
    const g = el("g", {}, svg);
    const lx = W-10, ly=H-14;
    const items=[
      {c:"#f97316",lbl:"Flow"},
      {c:"#38bdf8",lbl:"Return/DHW"},
      {c:"#a86ef5",lbl:"eBUS data"},
    ];
    let ox = lx;
    items.reverse().forEach(({c,lbl}) => {
      const tw = lbl.length*5+20;
      ox -= tw;
      tx(lbl,{x:ox+14,y:ly,"font-size":"7",fill:"rgba(255,255,255,0.3)"},g);
      el("rect",{x:ox,y:ly-7,width:10,height:4,rx:2,fill:c},g);
    });
  }

  _startFanAnim() {
    let last = 0;
    let running = true;
    const tick = (ts) => {
      if (!running) return;
      const dt = Math.min(ts - last, 50);
      last = ts;
      if (this._fanSpeed > 0 && this.refs.fanG) {
        this._fanAngle = (this._fanAngle + this._fanSpeed * dt * 0.001) % 360;
        try {
          this.refs.fanG.setAttribute("transform", `rotate(${this._fanAngle.toFixed(1)},${this.refs.fanCx},${this.refs.fanCy})`);
        } catch(e) {}
      }
      this._animFrame = requestAnimationFrame(tick);
    };
    this._fanSpeed = 60; // deg/s default slow
    this._animFrame = requestAnimationFrame(tick);
  }

  update(sensors, mode) {
    const s = sensors;
    const isActive = !["standby","off"].includes(mode);
    const isHeat   = mode.includes("heat") || mode === "heating" || mode==="ready";
    const isHWC    = mode.includes("hwc")  || mode.includes("water");
    const isCool   = mode.includes("cool");
    const isDice   = mode.includes("deic") || mode.includes("defrost");

    // Fan speed based on activity
    const util = parseFloat(s.compressor_util?.value);
    if (isActive && !isNaN(util)) {
      this._fanSpeed = 20 + util * 4; // 20-420 deg/s
    } else {
      this._fanSpeed = isActive ? 80 : 25;
    }

    // Pipe animation state
    const flowColor = isHeat ? "#f97316" : isCool ? "#06b6d4" : isDice ? "#a86ef5" : "#3b82f6";
    if (this.refs.pipe_flow) {
      this.refs.pipe_flow.setAttribute("stroke", isActive ? "url(#g-flow)" : "rgba(249,115,22,0.15)");
      this.refs.pipe_flow.style.animation = isActive ? "flow-anim 1.1s linear infinite" : "none";
      this.refs.pipe_flow.setAttribute("class", isActive ? "pipe-flow" : "");
    }
    if (this.refs.pipe_return) {
      this.refs.pipe_return.style.animation = isActive ? "flow-anim 1.6s linear infinite reverse" : "none";
      this.refs.pipe_return.setAttribute("class", isActive ? "pipe-return" : "");
    }
    if (this.refs.pipe_dhw) {
      this.refs.pipe_dhw.style.animation = (isHWC||isActive) ? "flow-anim 1.4s linear infinite" : "none";
      this.refs.pipe_dhw.setAttribute("class", (isHWC||isActive) ? "pipe-flow" : "");
    }

    // Pump dot
    const pumpOn = s.pump_state?.value === "on" || s.hc1_pump_status?.value === "heat" || s.circ_pump?.value === "on";
    if (this.refs.pump_circ) {
      this.refs.pump_circ.setAttribute("fill", pumpOn ? "#22c55e" : "#334155");
      this.refs.pump_circ.style.filter = pumpOn ? "url(#glow-sm)" : "none";
    }
    if (this.refs.pump_lbl_diag) {
      this.refs.pump_lbl_diag.textContent = s.hc1_pump_status?.value || (s.pump_state?.value === "on" ? "on" : "off");
      this.refs.pump_lbl_diag.setAttribute("fill", pumpOn ? "#4ade80" : "#334155");
    }

    // Temperatures
    if (this.refs.flow_diag) this.refs.flow_diag.textContent = fmt1(s.flow_temp?.value) + " °C";
    if (this.refs.return_diag) this.refs.return_diag.textContent = fmt1(s.return_temp?.value) + " °C";
    if (this.refs.air_inlet) this.refs.air_inlet.textContent = fmt1(s.air_inlet_temp?.value);
    if (this.refs.outside_diag) this.refs.outside_diag.textContent = fmt1(s.outside_temp?.value) + " °C";
    if (this.refs.comp_util_diag) {
      const u = s.compressor_util?.value;
      this.refs.comp_util_diag.textContent = isNaN(parseFloat(u)) ? "--" : Math.round(u);
      this.refs.comp_util_diag.setAttribute("fill", parseFloat(u) > 80 ? "#ef4444" : parseFloat(u) > 50 ? "#f97316" : "#a86ef5");
    }
    if (this.refs.comp_speed_diag) this.refs.comp_speed_diag.textContent = "step " + (s.compressor_speed?.value ?? "--");
    if (this.refs.comp_io) {
      this.refs.comp_io.textContent = fmt1(s.compressor_inlet?.value,2) + " / " + fmt1(s.compressor_outlet?.value,2) + " °C";
    }

    // Delta T
    if (this.refs.delta_t_diag) {
      const ft = parseFloat(s.flow_temp?.value), rt = parseFloat(s.return_temp?.value);
      if (!isNaN(ft) && !isNaN(rt)) {
        const dt = ft - rt;
        this.refs.delta_t_diag.textContent = "ΔT " + (dt > 0 ? "+" : "") + dt.toFixed(1) + " K";
        this.refs.delta_t_diag.setAttribute("fill", Math.abs(dt) > 5 ? "#f97316" : Math.abs(dt) > 2 ? "#f59e0b" : "#4e6180");
      }
    }
    if (this.refs.setpoint_diag) this.refs.setpoint_diag.textContent = "set " + fmt1(s.setpoint_flow?.value) + " °C";
    if (this.refs.weighted_diag) this.refs.weighted_diag.textContent = "wtd " + fmt1(s.weighted_supply?.value) + " °C";

    // Tank
    if (this.refs.dhw_temp_diag) this.refs.dhw_temp_diag.textContent = fmt1(s.hwc_storage_temp?.value || s.hwc_storage_ctls2?.value);
    if (this.refs.dhw_target_diag) this.refs.dhw_target_diag.textContent = "tgt " + fmtI(s.hwc_desired?.value) + " °C";
    if (this.refs.dhw_mode_diag) this.refs.dhw_mode_diag.textContent = s.hwc_mode?.value || "--";
    // Tank fill level visual
    if (this.refs.tank_fill) {
      const storTemp = parseFloat(s.hwc_storage_temp?.value);
      const tgtTemp  = parseFloat(s.hwc_desired?.value) || 50;
      const frac = isNaN(storTemp) ? 0.5 : Math.min(1, Math.max(0.05, (storTemp - 20) / (tgtTemp - 20 + 10)));
      const tankH = 165, tankY = 55 + 55 + 15;
      this.refs.tank_fill.setAttribute("y", tankY + tankH*(1-frac));
      this.refs.tank_fill.setAttribute("height", tankH*frac);
      this.refs.tank_fill.setAttribute("fill", storTemp > tgtTemp - 3 ? "rgba(249,115,22,0.15)" : "rgba(56,189,248,0.1)");
    }

    // Controller
    if (this.refs["ctrl-mode"])    this.refs["ctrl-mode"].textContent    = fmts(s.op_mode?.value);
    if (this.refs["ctrl-room"])    this.refs["ctrl-room"].textContent    = fmt1(s.room_temp?.value) + " °C";
    if (this.refs["ctrl-z1"])      this.refs["ctrl-z1"].textContent      = fmts(s.z1_op_mode?.value);
    if (this.refs["ctrl-hwc"])     this.refs["ctrl-hwc"].textContent     = fmts(s.hwc_mode?.value);
    if (this.refs["ctrl-curve"])   this.refs["ctrl-curve"].textContent   = s.heat_curve?.value ?? "--";
    if (this.refs["ctrl-signal"])  this.refs["ctrl-signal"].textContent  = fmts(s.signal?.value);
    if (this.refs["ctrl-running"]) this.refs["ctrl-running"].textContent = fmts(s.running?.value);
    if (this.refs["ctrl-status"])  this.refs["ctrl-status"].textContent  = fmts(s.stav_systemu?.value);
    if (this.refs.ctrl_ebus_dot) {
      const on = s.signal?.value === "on" || s.running?.value === "on";
      this.refs.ctrl_ebus_dot.setAttribute("fill", on ? "#22c55e" : "#334155");
      this.refs.ctrl_ebus_dot.style.filter = on ? "url(#glow-sm)" : "none";
    }
    if (this.refs.ctrl_uptime) {
      const u = s.ebusd_uptime?.value;
      this.refs.ctrl_uptime.textContent = u ? "up " + Math.round(u/60) + "m" : "";
    }
  }

  destroy() {
    if (this._animFrame) cancelAnimationFrame(this._animFrame);
  }
}