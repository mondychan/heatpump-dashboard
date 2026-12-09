export class WSClient {
  constructor() {
    this.handlers = new Map();
    this.connected = false;
    this.reconnectDelay = 1000;
    this.maxDelay = 30000;
    this._connect();
  }

  _connect() {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    this.ws = new WebSocket(`${proto}://${location.host}/ws`);

    this.ws.onopen = () => {
      this.connected = true;
      this.reconnectDelay = 1000;
      this._emit("connection", { connected: true });
    };

    this.ws.onclose = () => {
      this.connected = false;
      this._emit("connection", { connected: false });
      setTimeout(() => this._connect(), this.reconnectDelay);
      this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxDelay);
    };

    this.ws.onerror = () => this.ws.close();

    this.ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        this._emit(msg.type, msg);
      } catch {}
    };
  }

  on(type, handler) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(handler);
    return () => this.handlers.get(type)?.delete(handler);
  }

  _emit(type, data) {
    this.handlers.get(type)?.forEach((h) => h(data));
  }
}
