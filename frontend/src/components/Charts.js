export class HistoryChart {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.data = [];
    this.opts = {};
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(canvas.parentElement);
    this._resize();
  }

  _resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.parentElement.clientWidth - 32;
    const h = 340;
    this.canvas.width  = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width  = w + "px";
    this.canvas.style.height = h + "px";
    this.ctx.scale(dpr, dpr);
    this._W = w;
    this._H = h;
    if (this.data.length) this._render();
  }

  draw(points, opts) {
    this.data = points;
    this.opts = opts || {};
    this._render();
  }

  _render() {
    const ctx = this.ctx;
    const W = this._W || this.canvas.parentElement.clientWidth - 32;
    const H = this._H || 340;
    const PAD = { l: 56, r: 20, t: 24, b: 44 };
    const plotW = W - PAD.l - PAD.r;
    const plotH = H - PAD.t - PAD.b;

    ctx.clearRect(0, 0, W, H);

    if (!this.data || this.data.length < 2) {
      ctx.fillStyle = "#475569";
      ctx.font = "14px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("No data for selected period", W / 2, H / 2);
      return;
    }

    const pts = this.data.map(p => ({
      t: new Date(p.last_changed).getTime(),
      v: parseFloat(p.state),
    })).filter(p => !isNaN(p.v));

    const tMin = pts[0].t;
    const tMax = pts[pts.length - 1].t;
    const vals = pts.map(p => p.v);
    let vMin = Math.min(...vals);
    let vMax = Math.max(...vals);
    const vPad = (vMax - vMin) * 0.08 || 1;
    vMin -= vPad; vMax += vPad;

    const xOf = t => PAD.l + ((t - tMin) / (tMax - tMin)) * plotW;
    const yOf = v => PAD.t + plotH - ((v - vMin) / (vMax - vMin)) * plotH;

    // background
    ctx.fillStyle = "#0d1826";
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, 12); ctx.clip();

    // grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    const nGrid = 5;
    for (let i = 0; i <= nGrid; i++) {
      const y = PAD.t + (plotH * i) / nGrid;
      ctx.beginPath(); ctx.moveTo(PAD.l, y); ctx.lineTo(PAD.l + plotW, y); ctx.stroke();
      const v = vMax - ((vMax - vMin) * i) / nGrid;
      ctx.fillStyle = "#475569"; ctx.font = "10px system-ui"; ctx.textAlign = "right";
      ctx.fillText(v.toFixed(1), PAD.l - 6, y + 4);
    }

    // time axis
    const nTicks = Math.min(6, Math.floor(plotW / 80));
    ctx.fillStyle = "#475569"; ctx.font = "10px system-ui"; ctx.textAlign = "center";
    for (let i = 0; i <= nTicks; i++) {
      const t = tMin + ((tMax - tMin) * i) / nTicks;
      const x = xOf(t);
      const d = new Date(t);
      const label = (tMax - tMin) > 86400000 * 2
        ? d.toLocaleDateString([], { month: "short", day: "numeric" })
        : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      ctx.fillText(label, x, PAD.t + plotH + 16);
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.beginPath(); ctx.moveTo(x, PAD.t); ctx.lineTo(x, PAD.t + plotH); ctx.stroke();
    }

    // gradient fill
    const grad = ctx.createLinearGradient(0, PAD.t, 0, PAD.t + plotH);
    const color = this.opts.color || "#3b82f6";
    grad.addColorStop(0, color.replace(")", ",0.3)").replace("rgb(", "rgba(").replace("#", "") + (color.startsWith("#") ? "4d" : ""));
    grad.addColorStop(1, "rgba(0,0,0,0)");

    // try simple hex color gradient
    function hexAlpha(hex, a) {
      const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
      return `rgba(${r},${g},${b},${a})`;
    }
    const fillGrad = ctx.createLinearGradient(0, PAD.t, 0, PAD.t + plotH);
    if (color.startsWith("#")) {
      fillGrad.addColorStop(0, hexAlpha(color, 0.35));
      fillGrad.addColorStop(1, hexAlpha(color, 0.02));
    } else {
      fillGrad.addColorStop(0, "rgba(59,130,246,0.3)");
      fillGrad.addColorStop(1, "rgba(59,130,246,0)");
    }

    ctx.beginPath();
    ctx.moveTo(xOf(pts[0].t), PAD.t + plotH);
    pts.forEach(p => ctx.lineTo(xOf(p.t), yOf(p.v)));
    ctx.lineTo(xOf(pts[pts.length - 1].t), PAD.t + plotH);
    ctx.closePath();
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(xOf(p.t), yOf(p.v));
      else ctx.lineTo(xOf(p.t), yOf(p.v));
    });
    ctx.stroke();

    // last value dot + label
    const last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(xOf(last.t), yOf(last.v), 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "#0d1826";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "bold 12px system-ui";
    ctx.textAlign = "right";
    ctx.fillText(last.v.toFixed(1) + " " + (this.opts.unit||""), xOf(last.t) - 8, yOf(last.v) - 8);

    // axis labels
    ctx.fillStyle = "#64748b"; ctx.font = "11px system-ui"; ctx.textAlign = "center";
    ctx.fillText(this.opts.label || "", PAD.l + plotW / 2, PAD.t - 8);
  }

  refresh() {
    this._render();
  }
}