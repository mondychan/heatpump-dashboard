# Heat Pump Dashboard

Beautiful real-time monitoring dashboard for Vaillant/Protherm **Genia Air Split** heat pumps connected via **ebusd** to Home Assistant.

## Features

- **Live 3D-style system diagram** — animated indoor/outdoor unit schematic with pipe flow, fan, compressor animations that reflect current state (heating, cooling, DHW, de-icing, standby)
- **Real-time WebSocket updates** — 5-second live push, no polling flicker
- **State badges** — Heating / Cooling / Water Heating / De-icing / Standby / Error with matching colors
- **COP gauge** — live coefficient of performance ring chart
- **Historical charts** — Day / Week / Month views for all key sensors
- **Runtime statistics** — compressor hours/starts, pump hours, HC/DHW hours
- **Zero external chart dependencies** — custom Canvas sparklines, tiny bundle

## Installation

### As Home Assistant Addon

1. Add this repo as a custom addon source in HA: `Settings → Add-ons → ⋮ → Repositories`
2. Install **Heat Pump Dashboard** from the addon list
3. Configure your HA Long-Lived Access Token in addon settings
4. Start — accessible via HA Ingress at the sidebar icon

### Docker (standalone)

```bash
docker run -d \
  --name heatpump-dashboard \
  -p 7842:7842 \
  -e HA_URL=http://your-ha:8123 \
  -e HA_TOKEN=your_token \
  ghcr.io/yourusername/heatpump-dashboard:latest
```

### Development

```bash
cp .env.example .env   # fill in HA_URL and HA_TOKEN
cd backend && npm install
cd ../frontend && npm install
# Run both
cd .. && npm run dev
```

## Architecture

```
frontend/      Vanilla JS + Vite (no framework), custom SVG diagram + Canvas charts
backend/       Express + WebSocket, proxies HA REST API, caches 4s
ha-addon/      Home Assistant Supervisor addon config + entrypoint
.github/       CI (tests + build) + release (multi-arch Docker push to GHCR)
```

## Security

- No secrets stored in source code or git history
- HA token passed via environment variable only
- Addon uses HA Supervisor token injection (`bashio::supervisor.token`)
- Rate-limited API (300 req/min), Helmet security headers, compression

## Sensor Mapping

The dashboard reads these ebusd entities from HA (prefix `ebusd_ha_daemon_`):

| Dashboard | Entity |
|-----------|--------|
| Flow temp | `hmu_status01_temp` |
| Return temp | `hmu_status01_temp_1` |
| Outside temp | `broadcast_outsidetemp` |
| DHW storage | `vwzio_status01_temp_4` |
| Compressor inlet | `hmu_rundatacompressorinlettemp` |
| Compressor outlet | `hmu_rundatacompressoroutlettemp` |
| Op state | `hmu_rundatastatuscode` |
| Yield power | `hmu_currentyieldpower` |
| Consumed power | `hmu_currentconsumedpower` |
