/**
 * MiniChart - lightweight canvas sparkline/chart, no external dependencies
 */
export class MiniChart {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.opts = {
      lineColor: opts.lineColor || "#3b82f6",
      fillColor: opts.fillColor || "rgba(59,130,246,0.1)",
      gridColor: opts.gridColor || "rgba(255,255,255,0.05)",
      labelColor: opts.labelColor || "rgba(148,163,184,0.7)",
      pointColor: opts.pointColor || "#60a5fa",
      showGrid: opts.showGrid ?? true,
      showDots: opts.showDots ?? false,
      unit: opts.unit || "",
      smoothing: opts.smoothing ?? 0.3,
    };
    this.data = [];
    this.labels = [];
    this._dpr = window.devicePixelRatio || 1;
    this._resize();
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width  = rect.width  * this._dpr;
    this.canvas.height = rect.height * this._dpr;
    this.ctx.scale(this._dpr, this._dpr);
    this.w = rect.width;
    this.h = rect.height;
  }

  setData(points, labels) {
    // points: [{ts, val}] or [number]
    this.data = points.map(p => (typeof p === "object" ? parseFloat(p.state ?? p.val ?? p.value) : parseFloat(p))).filter(v => !isNaN(v));
    this.labels = labels || [];
    this.draw();
  }

  draw() {
    if (this.data.length < 2) return;
    const { ctx, w, h, opts } = this;
    const pad = { top: 8, right: 8, bottom: 20, left: 36 };
    const aw = w - pad.left - pad.right;
    const ah = h - pad.top - pad.bottom;

    ctx.clearRect(0, 0, w, h);

    const min = Math.min(...this.data);
    const max = Math.max(...this.data);
    const range = max - min || 1;

    const xOf = (i) => pad.left + (i / (this.data.length - 1)) * aw;
    const yOf = (v) => pad.top + ah - ((v - min) / range) * ah;

    // Grid lines
    if (opts.showGrid) {
      ctx.strokeStyle = opts.gridColor;
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 3; i++) {
        const y = pad.top + (i / 3) * ah;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + aw, y); ctx.stroke();
        const v = (max - (i / 3) * range).toFixed(1);
        ctx.fillStyle = opts.labelColor;
        ctx.font = "9px Inter, system-ui";
        ctx.textAlign = "right";
        ctx.fillText(v + opts.unit, pad.left - 3, y + 3);
      }
    }

    // Fill gradient
    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ah);
    grad.addColorStop(0, opts.lineColor + "40");
    grad.addColorStop(1, opts.lineColor + "04");

    // Smooth bezier path
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(this.data[0]));
    for (let i = 1; i < this.data.length; i++) {
      const cp1x = xOf(i - 1) + (xOf(i) - xOf(i - 1)) * opts.smoothing * 2;
      const cp1y = yOf(this.data[i - 1]);
      const cp2x = xOf(i) - (xOf(i) - xOf(i - 1)) * opts.smoothing * 2;
      const cp2y = yOf(this.data[i]);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, xOf(i), yOf(this.data[i]));
    }

    // Fill
    ctx.lineTo(xOf(this.data.length - 1), pad.top + ah);
    ctx.lineTo(xOf(0), pad.top + ah);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(this.data[0]));
    for (let i = 1; i < this.data.length; i++) {
      const cp1x = xOf(i - 1) + (xOf(i) - xOf(i - 1)) * opts.smoothing * 2;
      const cp1y = yOf(this.data[i - 1]);
      const cp2x = xOf(i) - (xOf(i) - xOf(i - 1)) * opts.smoothing * 2;
      const cp2y = yOf(this.data[i]);
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, xOf(i), yOf(this.data[i]));
    }
    ctx.strokeStyle = opts.lineColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Last value dot
    const lx = xOf(this.data.length - 1);
    const ly = yOf(this.data[this.data.length - 1]);
    ctx.beginPath();
    ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = opts.pointColor;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // X labels (first, mid, last)
    if (this.labels.length) {
      ctx.fillStyle = opts.labelColor;
      ctx.font = "8px Inter, system-ui";
      ctx.textAlign = "center";
      const idxs = [0, Math.floor(this.data.length / 2), this.data.length - 1];
      for (const i of idxs) {
        if (this.labels[i]) ctx.fillText(this.labels[i], xOf(i), h - 4);
      }
    }
  }
}

export class HistoryChart {
  constructor(container, entityId, label, color, unit) {
    this.container = container;
    this.entityId = entityId;
    this.label = label;
    this.color = color;
    this.unit = unit;
    this.currentHours = 24;
    this._build();
  }

  _build() {
    this.container.innerHTML = `
      <div class="panel-title"><span class="icon">📈</span> ${this.label}</div>
      <div class="chart-tabs">
        <button class="chart-tab active" data-hours="24">Day</button>
        <button class="chart-tab" data-hours="168">Week</button>
        <button class="chart-tab" data-hours="720">Month</button>
      </div>
      <div class="chart-container"><canvas></canvas></div>
      <div class="chart-summary"></div>
    `;

    const canvas = this.container.querySelector("canvas");
    this.chart = new MiniChart(canvas, { lineColor: this.color, unit: this.unit });
    this.summary = this.container.querySelector(".chart-summary");

    this.container.querySelector(".chart-tabs").addEventListener("click", (e) => {
      const tab = e.target.closest(".chart-tab");
      if (!tab) return;
      this.container.querySelectorAll(".chart-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      this.currentHours = parseInt(tab.dataset.hours);
      this.load();
    });

    this.load();
  }

  async load() {
    try {
      const r = await fetch(`/api/history/${encodeURIComponent(this.entityId)}?hours=${this.currentHours}`);
      const data = await r.json();
      if (!Array.isArray(data) || data.length < 2) return;
      const vals = data.map(p => parseFloat(p.state)).filter(v => !isNaN(v));
      const labels = data.map(p => {
        const d = new Date(p.last_changed);
        return this.currentHours <= 24 ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" });
      });
      this.chart.setData(vals, labels);
      if (vals.length) {
        const min = Math.min(...vals).toFixed(1);
        const max = Math.max(...vals).toFixed(1);
        const avg = (vals.reduce((a,b) => a+b,0) / vals.length).toFixed(1);
        this.summary.innerHTML = `<span style="color:var(--text3);font-size:0.68rem">min ${min}  avg ${avg}  max ${max} ${this.unit}</span>`;
      }
    } catch {}
  }

  refresh() { this.load(); }
}
