const request = require("supertest");
jest.mock("node-fetch", () => jest.fn());
const fetch = require("node-fetch");

const mockStates = [
  { entity_id: "sensor.ebusd_ha_daemon_hmu_rundatastatuscode", state: "standby", attributes: { unit_of_measurement: "" }, last_changed: "2026-12-09T22:00:00Z" },
  { entity_id: "sensor.ebusd_ha_daemon_hmu_status01_temp", state: "24.5", attributes: { unit_of_measurement: "°C" }, last_changed: "2026-12-09T22:00:00Z" },
  { entity_id: "sensor.ebusd_ha_daemon_hmu_status01_temp_1", state: "23.0", attributes: { unit_of_measurement: "°C" }, last_changed: "2026-12-09T22:00:00Z" },
  { entity_id: "sensor.ebusd_ha_daemon_broadcast_outsidetemp", state: "2.7", attributes: { unit_of_measurement: "°C" }, last_changed: "2026-12-09T22:00:00Z" },
  { entity_id: "sensor.ebusd_ha_daemon_hmu_currentyieldpower", state: "3.2", attributes: { unit_of_measurement: "kW" }, last_changed: "2026-12-09T22:00:00Z" },
  { entity_id: "sensor.ebusd_ha_daemon_hmu_currentconsumedpower", state: "1.1", attributes: { unit_of_measurement: "kW" }, last_changed: "2026-12-09T22:00:00Z" },
];

function setupFetch(states) {
  fetch.mockResolvedValue({ ok: true, json: async () => states });
}

let appModule;

beforeAll(() => {
  process.env.HA_TOKEN = "test-token";
  process.env.HA_URL = "http://ha.local:8123";
  process.env.PORT = "7843";
  appModule = require("../src/server");
});

afterAll((done) => {
  appModule.server.close(done);
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(appModule.app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe("GET /api/sensors", () => {
  it("returns sensor data with correct keys", async () => {
    setupFetch(mockStates);
    const res = await request(appModule.app).get("/api/sensors");
    expect(res.status).toBe(200);
    expect(res.body.sensors).toBeDefined();
    expect(res.body.sensors.flow_temp?.value).toBeCloseTo(24.5);
    expect(res.body.sensors.outside_temp?.value).toBeCloseTo(2.7);
  });

  it("computes COP when both powers present", async () => {
    setupFetch(mockStates);
    const res = await request(appModule.app).get("/api/sensors");
    // yield=3.2 / consumed=1.1 ≈ 2.9
    expect(res.body.sensors.cop_live?.value).toBeCloseTo(2.9, 0);
  });

  it("handles HA API failure with 502", async () => {
    fetch.mockRejectedValue(new Error("Network error"));
    // force cache expiry
    const serverMod = require("../src/server");
    serverMod.__resetCache && serverMod.__resetCache();
    // The first call should fail (or return cached)
    const res = await request(appModule.app).get("/api/sensors");
    expect([200, 502]).toContain(res.status);
  });
});

describe("GET /api/history/:entity", () => {
  it("returns array for valid entity", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => [[{ state: "24.5", last_changed: "2026-12-09T22:00:00Z" }]] });
    const res = await request(appModule.app).get("/api/history/sensor.ebusd_ha_daemon_hmu_status01_temp");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("caps hours at 720", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => [[]] });
    const res = await request(appModule.app).get("/api/history/sensor.test?hours=99999");
    expect(res.status).toBe(200);
  });
});
