# Waterworks SCADA — Interactive 3D Three.js Starter

![Waterworks SCADA Preview](assets/preview.png)

A zero-build Three.js ES-module starter for an interactive 3D waterworks pump station dashboard with watertight GLB industrial models, raycast equipment selection, wireframe inspection, camera presets, and a live telemetry loop.

- **Live Playable Demo (Browser):** https://arroouf.itch.io/waterworks-scada-free-sampler
- **Full 32-GLB Pump Station Kit ($24.99):**
  - itch.io: https://arroouf.itch.io/waterworks-scada-pump-station
  - Gumroad: https://roofiu.gumroad.com/l/waterworks-scada-pump-station

## Quick Start

No bundler or Node.js build step required. Serve the directory with any static HTTP server:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## What's Included in the Starter

- **Centrifugal Pump A** (`PMP-CEN-01`) — watertight GLB
- **Bulk Water Meter** (`FLW-MET-01`) — watertight GLB
- **Gate Valve — Discharge** (`VLV-GAT-01`) — watertight GLB
- Pipe spools and 90-degree flanged elbow
- Raycast picking synced with telemetry HUD
- `WIREFRAME` toggle + `ISO` / `FRONT` / `TOP` / `PUMP` camera presets

## Full 32-GLB Kit

Need the complete pump station? The full kit adds 32 watertight GLB models (control cabinets, Y-strainers, check valves, butterfly valves with gear operators, reducers, flanges, expansion joints, hydrants, meters), 12 tagged units on a DN200 header, and the documented `window.SCADA` API for WebSocket / MQTT / Modbus / OPC UA / REST feeds.

- Full Kit on itch.io: https://arroouf.itch.io/waterworks-scada-pump-station
- Full Kit on Gumroad: https://roofiu.gumroad.com/l/waterworks-scada-pump-station

## License

MIT — see [LICENSE](LICENSE).
