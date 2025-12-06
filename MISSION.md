# watering.app

**Smart irrigation, simplified.**

## Vision

Build an open-source smart watering system that combines self-contained hardware units with a SaaS platform for managing irrigation across properties. Think OtO Lawn's convenience and precision, but:

- **Open source** - Hackable, extensible, community-driven
- **Self-hostable** - Run your own instance if you want
- **Fleet-ready** - Manage units across multiple properties
- **Hardware-agnostic** - Start with our units, integrate others later

## What We're Building

### Hardware (Future)

Self-contained watering units with:

- WiFi connectivity
- Precision nozzle control
- Weather-aware scheduling
- Solar/battery power options

### Software (This Repo)

- **API** (Rust/Axum) - Device management, scheduling, telemetry
- **UI** (Bun/React) - Web app for managing units and properties
- **Mobile** (Future) - iOS/Android apps

## Key Features (Planned)

1. **Device Management** - Register, configure, monitor units
2. **Zone Mapping** - Define custom watering zones per unit
3. **Smart Scheduling** - Weather-aware, time-based, or manual
4. **Multi-Property** - Manage a fleet across locations
5. **Telemetry** - Water usage, health metrics, alerts
6. **Integrations** - Home Assistant, weather APIs, etc.

## Inspiration

[OtO Lawn](https://otolawn.com) nails the "smart sprinkler without trenching" concept:

- Easy setup (hose + WiFi)
- Precision watering zones
- Weather-aware scheduling
- ~40ft radius coverage

We want that experience, but open and extensible.

## License

**O'Saasy License** (same as [Basecamp's Fizzy](https://github.com/basecamp/fizzy/blob/main/LICENSE.md))

- Free to use, modify, distribute
- Cannot offer as a competing SaaS/hosted service
- Self-hosting for personal/business use is fine

This keeps the project open while protecting the sustainability of watering.app as a service.

## Tech Stack

| Layer | Tech |
|-------|------|
| API | Rust, Axum, SQLite |
| UI | Bun, React 19, Tailwind CSS 4 |
| Task Runner | Bun |
| Issue Tracking | bd (beads) |

## Getting Started

```bash
# Install dependencies
bun install

# Run both UI and API in dev mode
bun run dev

# UI: http://localhost:3000
# API: http://localhost:3001
```

## Status

**Early development** - Setting up the monorepo and core infrastructure.
