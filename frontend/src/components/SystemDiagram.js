/**
 * SystemDiagram - animated SVG schematic of the Genia Air Split heat pump system
 * Indoor unit (left), piping, outdoor unit (right)
 */
export class SystemDiagram {
  constructor(container) {
    this.container = container;
    this.state = {};
    this._render();
  }

  _render() {
    this.container.innerHTML = `<svg class="system-diagram" viewBox="0 0 700 420" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="glow-heat">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glow-cool">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glow-blue">
      <feGaussianBlur stdDeviation="2" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <linearGradient id="indoorGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e3a5f"/>
      <stop offset="100%" stop-color="#0f2040"/>
    </linearGradient>
    <linearGradient id="outdoorGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1a3a2a"/>
      <stop offset="100%" stop-color="#0d2010"/>
    </linearGradient>
    <linearGradient id="pipeHeatGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
    <linearGradient id="pipeCoolGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#3b82f6"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
    <radialGradient id="fanGrad" cx="50%" cy="50%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.15)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0.03)"/>
    </radialGradient>
  </defs>

  <!-- Background subtle grid -->
  <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.025)" stroke-width="0.5"/>
  </pattern>
  <rect width="700" height="420" fill="url(#grid)"/>

  <!-- ===== INDOOR UNIT (left side) ===== -->
  <!-- Cabinet body with 3D effect -->
  <rect id="indoor-body" x="30" y="80" width="160" height="260" rx="12"
        fill="url(#indoorGrad)" stroke="rgba(59,130,246,0.4)" stroke-width="1.5"/>
  <!-- Top face (3D) -->
  <path d="M30,80 L70,55 L230,55 L190,80 Z" fill="#1a2f50" stroke="rgba(59,130,246,0.3)" stroke-width="1"/>
  <!-- Side face (3D) -->
  <path d="M190,80 L230,55 L230,315 L190,340 Z" fill="#0d1e35" stroke="rgba(59,130,246,0.2)" stroke-width="1"/>

  <!-- Indoor unit front panel lines -->
  <line x1="50" y1="120" x2="170" y2="120" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <line x1="50" y1="160" x2="170" y2="160" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <line x1="50" y1="200" x2="170" y2="200" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <line x1="50" y1="240" x2="170" y2="240" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <line x1="50" y1="280" x2="170" y2="280" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>

  <!-- Brand label -->
  <text x="110" y="100" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.4)" font-family="monospace" letter-spacing="2">PROTHERM</text>

  <!-- DHW cylinder indicator -->
  <rect x="55" y="130" width="100" height="80" rx="6" fill="rgba(34,211,238,0.06)" stroke="rgba(34,211,238,0.3)" stroke-width="1"/>
  <text x="105" y="148" text-anchor="middle" font-size="8" fill="rgba(34,211,238,0.6)">DHW STORAGE</text>
  <rect id="hwc-level" x="60" y="165" width="90" height="40" rx="3" fill="rgba(34,211,238,0.12)"/>
  <text id="hwc-temp-svg" x="105" y="192" text-anchor="middle" font-size="18" font-weight="bold" fill="#67e8f9">--°</text>

  <!-- Building circuit pump icon -->
  <circle cx="105" cy="260" r="22" fill="rgba(59,130,246,0.1)" stroke="rgba(59,130,246,0.3)" stroke-width="1.5"/>
  <g id="building-pump-icon" class="compressor-rotor">
    <path d="M105,245 L115,260 L105,275 L95,260 Z" fill="none" stroke="rgba(59,130,246,0.6)" stroke-width="1.5"/>
    <circle cx="105" cy="260" r="4" fill="rgba(59,130,246,0.6)"/>
  </g>
  <text x="105" y="302" text-anchor="middle" font-size="8" fill="rgba(255,255,255,0.3)">BLDG PUMP</text>
  <text id="pump-state-svg" x="105" y="313" text-anchor="middle" font-size="9" fill="#93c5fd">--</text>

  <!-- Indoor label -->
  <text x="110" y="348" text-anchor="middle" font-size="10" font-weight="bold" fill="rgba(255,255,255,0.5)">INDOOR UNIT</text>
  <text x="110" y="360" text-anchor="middle" font-size="8" fill="rgba(255,255,255,0.3)">MiPro Sense SRC 720</text>

  <!-- ===== PIPES / REFRIGERANT CIRCUIT ===== -->
  <!-- Flow pipe (hot, top) -->
  <path id="pipe-flow" d="M190,120 Q300,80 350,120 Q400,160 460,160" fill="none"
        stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
  <path id="pipe-flow-anim" d="M190,120 Q300,80 350,120 Q400,160 460,160" fill="none"
        stroke="rgba(239,68,68,0.6)" stroke-width="4" stroke-dasharray="8 6"
        class="pipe-flow" stroke-linecap="round"/>

  <!-- Return pipe (cool, bottom) -->
  <path id="pipe-return" d="M460,230 Q400,230 350,210 Q300,190 190,220" fill="none"
        stroke="#3b82f6" stroke-width="4" stroke-linecap="round"/>
  <path id="pipe-return-anim" d="M460,230 Q400,230 350,210 Q300,190 190,220" fill="none"
        stroke="rgba(59,130,246,0.6)" stroke-width="4" stroke-dasharray="8 6"
        class="pipe-flow reverse" stroke-linecap="round"/>

  <!-- Pipe temp labels -->
  <g id="flow-label">
    <rect x="318" y="90" width="62" height="22" rx="5" fill="rgba(239,68,68,0.15)" stroke="rgba(239,68,68,0.4)" stroke-width="1"/>
    <text x="349" y="105" text-anchor="middle" font-size="10" font-weight="bold" fill="#fca5a5" id="flow-temp-svg">--°C</text>
  </g>
  <g id="return-label">
    <rect x="318" y="208" width="62" height="22" rx="5" fill="rgba(59,130,246,0.15)" stroke="rgba(59,130,246,0.4)" stroke-width="1"/>
    <text x="349" y="223" text-anchor="middle" font-size="10" font-weight="bold" fill="#93c5fd" id="return-temp-svg">--°C</text>
  </g>

  <!-- ===== OUTDOOR UNIT (right side) ===== -->
  <!-- Cabinet body -->
  <rect id="outdoor-body" x="460" y="100" width="210" height="250" rx="12"
        fill="url(#outdoorGrad)" stroke="rgba(34,197,94,0.3)" stroke-width="1.5"/>
  <!-- Top face (3D) -->
  <path d="M460,100 L500,75 L710,75 L670,100 Z" fill="#152a1e" stroke="rgba(34,197,94,0.25)" stroke-width="1"/>
  <!-- Side face (3D) -->
  <path d="M670,100 L710,75 L710,350 L670,350 Z" fill="#0a1a10" stroke="rgba(34,197,94,0.15)" stroke-width="1"/>

  <!-- Brand label -->
  <text x="565" y="118" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.4)" font-family="monospace" letter-spacing="2">VAILLANT</text>
  <text x="565" y="130" text-anchor="middle" font-size="8" fill="rgba(255,255,255,0.25)">Genia Air OS</text>

  <!-- Fan grill (circular) -->
  <circle cx="565" cy="210" r="85" fill="url(#fanGrad)" stroke="rgba(34,197,94,0.2)" stroke-width="1"/>
  <circle cx="565" cy="210" r="70" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <circle cx="565" cy="210" r="50" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
  <!-- Fan grill lines -->
  <line x1="480" y1="210" x2="650" y2="210" stroke="rgba(255,255,255,0.07)" stroke-width="0.8"/>
  <line x1="565" y1="125" x2="565" y2="295" stroke="rgba(255,255,255,0.07)" stroke-width="0.8"/>
  <line x1="505" y1="150" x2="625" y2="270" stroke="rgba(255,255,255,0.05)" stroke-width="0.8"/>
  <line x1="625" y1="150" x2="505" y2="270" stroke="rgba(255,255,255,0.05)" stroke-width="0.8"/>

  <!-- Fan blades animated -->
  <g id="fan-blades" class="fan-blades" style="transform-origin:565px 210px">
    <path d="M565,210 L545,160 Q545,145 565,148 Q580,151 565,210"
          fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"/>
    <path d="M565,210 L615,190 Q628,185 622,205 Q616,222 565,210"
          fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"
          transform="rotate(72,565,210)"/>
    <path d="M565,210 L545,160 Q545,145 565,148 Q580,151 565,210"
          fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"
          transform="rotate(144,565,210)"/>
    <path d="M565,210 L545,160 Q545,145 565,148 Q580,151 565,210"
          fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"
          transform="rotate(216,565,210)"/>
    <path d="M565,210 L545,160 Q545,145 565,148 Q580,151 565,210"
          fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.15)" stroke-width="0.5"
          transform="rotate(288,565,210)"/>
    <circle cx="565" cy="210" r="8" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.25)" stroke-width="1"/>
  </g>

  <!-- Air inlet temp label -->
  <g>
    <rect x="470" y="140" width="52" height="20" rx="4" fill="rgba(165,180,252,0.1)" stroke="rgba(165,180,252,0.3)" stroke-width="0.8"/>
    <text x="496" y="154" text-anchor="middle" font-size="9" fill="#c4b5fd" id="air-inlet-svg">--°C</text>
  </g>
  <text x="496" y="167" text-anchor="middle" font-size="7" fill="rgba(255,255,255,0.3)">AIR IN</text>

  <!-- Compressor section (bottom of outdoor unit) -->
  <rect x="470" y="305" width="90" height="40" rx="6" fill="rgba(239,68,68,0.06)" stroke="rgba(239,68,68,0.2)" stroke-width="1"/>
  <circle id="compressor-rotor" cx="515" cy="325" r="12" fill="none" stroke="rgba(239,68,68,0.5)" stroke-width="1.5"/>
  <g class="compressor-rotor" style="transform-origin:515px 325px" id="comp-spin">
    <line x1="515" y1="313" x2="515" y2="337" stroke="rgba(239,68,68,0.7)" stroke-width="1.5"/>
    <line x1="503" y1="325" x2="527" y2="325" stroke="rgba(239,68,68,0.7)" stroke-width="1.5"/>
  </g>
  <text x="515" y="316" text-anchor="middle" font-size="7" fill="rgba(239,68,68,0.5)">COMP</text>

  <!-- Outdoor label -->
  <text x="565" y="368" text-anchor="middle" font-size="10" font-weight="bold" fill="rgba(255,255,255,0.5)">OUTDOOR UNIT</text>
  <text x="565" y="380" text-anchor="middle" font-size="8" fill="rgba(255,255,255,0.3)">Genia Air OS</text>

  <!-- Outside temp badge -->
  <rect x="470" y="380" width="80" height="28" rx="8" fill="rgba(165,180,252,0.1)" stroke="rgba(165,180,252,0.3)" stroke-width="1"/>
  <text x="510" y="398" text-anchor="middle" font-size="12" font-weight="bold" fill="#a5b4fc" id="outside-temp-svg">--°C</text>

  <!-- Status indicator LEDs on indoor -->
  <circle id="led-heat" cx="55" cy="92" r="4" fill="rgba(239,68,68,0.3)" stroke="rgba(239,68,68,0.5)" stroke-width="1"/>
  <circle id="led-cool" cx="70" cy="92" r="4" fill="rgba(59,130,246,0.3)" stroke="rgba(59,130,246,0.5)" stroke-width="1"/>
  <circle id="led-hwc"  cx="85" cy="92" r="4" fill="rgba(34,211,238,0.3)" stroke="rgba(34,211,238,0.5)" stroke-width="1"/>
  <circle id="led-ok"   cx="100" cy="92" r="4" fill="rgba(34,197,94,0.3)" stroke="rgba(34,197,94,0.5)" stroke-width="1"/>

  <!-- Compressor temps -->
  <text x="615" y="310" text-anchor="middle" font-size="7" fill="rgba(255,255,255,0.3)">COMP IN</text>
  <text id="comp-in-svg" x="615" y="322" text-anchor="middle" font-size="10" font-weight="bold" fill="#fca5a5">--°</text>
  <text x="655" y="310" text-anchor="middle" font-size="7" fill="rgba(255,255,255,0.3)">COMP OUT</text>
  <text id="comp-out-svg" x="655" y="322" text-anchor="middle" font-size="10" font-weight="bold" fill="#fdba74">--°</text>
</svg>`;

    this.svg = this.container.querySelector(".system-diagram");
  }

  update(sensors, opMode) {
    this.state = { sensors, opMode };
    this._updateTemps(sensors);
    this._updateAnimations(sensors, opMode);
    this._updateLEDs(opMode);
  }

  _updateTemps(s) {
    const set = (id, val, unit = "°C") => {
      const el = document.getElementById(id);
      if (el && val != null) el.textContent = typeof val === "number" ? `${val.toFixed(1)}${unit}` : val;
    };
    set("flow-temp-svg",    s.flow_temp?.value);
    set("return-temp-svg",  s.return_temp?.value);
    set("hwc-temp-svg",     s.hwc_storage_temp?.value, "°");
    set("outside-temp-svg", s.outside_temp?.value);
    set("air-inlet-svg",    s.air_inlet_temp?.value);
    set("comp-in-svg",      s.compressor_inlet?.value, "°");
    set("comp-out-svg",     s.compressor_outlet?.value, "°");
    set("pump-state-svg",   s.pump_state?.value === "off" ? "OFF" : "ON");
    // DHW level animation
    const hwc = s.hwc_storage_temp?.value;
    const desired = s.hwc_desired?.value || 50;
    if (hwc != null) {
      const pct = Math.min(1, Math.max(0, (hwc - 20) / (desired + 10 - 20)));
      const level = document.getElementById("hwc-level");
      if (level) {
        level.setAttribute("height", Math.round(40 * pct));
        level.setAttribute("y", 165 + 40 - Math.round(40 * pct));
        level.setAttribute("fill", hwc > desired - 2 ? "rgba(239,68,68,0.2)" : "rgba(34,211,238,0.12)");
      }
    }
  }

  _updateAnimations(s, opMode) {
    const mode = (opMode || "standby").toLowerCase();
    const isActive = !["standby", "off"].includes(mode);
    const isHeat = mode.includes("heat") || mode.includes("heating");
    const isCool = mode.includes("cool") || mode.includes("cooling");
    const isHwc  = mode.includes("hwc") || mode.includes("water");
    const isDeice = mode.includes("deic");
    const pumpOn  = s.pump_state?.value !== "off";
    const compOn  = isActive && !["standby", "off", "ready"].includes(mode);

    // Pipe flow direction and color
    const pipeFlow = document.getElementById("pipe-flow");
    const pipeFlowAnim = document.getElementById("pipe-flow-anim");
    const pipeReturn = document.getElementById("pipe-return");
    const pipeReturnAnim = document.getElementById("pipe-return-anim");

    if (pipeFlow) {
      pipeFlow.setAttribute("stroke", isHeat ? "#ef4444" : isCool ? "#3b82f6" : isHwc ? "#22d3ee" : "rgba(100,116,139,0.4)");
    }
    if (pipeReturn) {
      pipeReturn.setAttribute("stroke", isHeat ? "#3b82f6" : isCool ? "#06b6d4" : isHwc ? "#3b82f6" : "rgba(100,116,139,0.3)");
    }
    if (pipeFlowAnim) {
      pipeFlowAnim.style.animationPlayState = isActive ? "running" : "paused";
      pipeFlowAnim.setAttribute("stroke", isHeat ? "rgba(239,68,68,0.6)" : isCool ? "rgba(59,130,246,0.6)" : "rgba(100,116,139,0.3)");
    }
    if (pipeReturnAnim) {
      pipeReturnAnim.style.animationPlayState = isActive ? "running" : "paused";
    }

    // Fan speed
    const fan = document.getElementById("fan-blades");
    if (fan) {
      fan.style.animationPlayState = isActive || isDeice ? "running" : "paused";
      fan.style.animationDuration = isHeat ? "1.2s" : isCool ? "0.8s" : "2.5s";
    }

    // Compressor
    const comp = document.getElementById("comp-spin");
    if (comp) {
      comp.style.animationPlayState = compOn ? "running" : "paused";
    }

    // Building pump
    const pump = document.getElementById("building-pump-icon");
    if (pump) {
      pump.style.animationPlayState = pumpOn ? "running" : "paused";
      pump.style.animationDuration = "1.5s";
    }
  }

  _updateLEDs(opMode) {
    const mode = (opMode || "").toLowerCase();
    const setLED = (id, on, color) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.setAttribute("fill", on ? color.replace("0.3", "0.9") : color.replace("0.9", "0.2"));
      el.style.filter = on ? `drop-shadow(0 0 4px ${color})` : "";
    };
    setLED("led-heat", mode.includes("heat"), "rgba(239,68,68,0.3)");
    setLED("led-cool", mode.includes("cool"), "rgba(59,130,246,0.3)");
    setLED("led-hwc",  mode.includes("hwc") || mode.includes("water"), "rgba(34,211,238,0.3)");
    setLED("led-ok",   !mode.includes("error") && mode !== "", "rgba(34,197,94,0.3)");
  }
}
