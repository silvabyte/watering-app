# Watering App Architecture Notes

## Assumptions

- The watering engine is headless for now; automation happens through scheduled jobs or future
  adapters (CLI, HTTP, UI).
- Bun is the preferred runtime for consistency with other Silvabyte tooling and to leverage fast
  installs and TypeScript execution without an additional bundler.
- Accuracy and transparency matter more than volume—it's better to have a deterministic plan with
  verbose notes than to chase perfect horticulture models at this stage.

## Core Concepts

1. **Configuration Boundary**  
   `src/config.ts` is the entry point for environment-driven behavior. It centralizes defaults, so
   features like timezone overrides or variable buffer windows can be toggled without touching the
   scheduling code.

2. **Scheduling Engine**  
   `createWateringPlan` works on pure data (`PlantSchedule`) and returns structured `WateringPlan`
   objects. The loop advances by fixed frequency increments until the recommendation is in the
   future, which guarantees a stable plan even when someone forgets to log waterings for a while.

3. **Type Contracts**  
   Shared interfaces sit in `src/types.ts`. They capture the shape of both input data and enriched
   output to document what downstream systems can rely on. Strict TS settings (see `tsconfig.json`)
   keep those contracts honest.

4. **Testing Strategy**  
   Vitest provides fast feedback with Istanbul coverage. Tests use fake timers to simulate “today,”
   so deterministic expectations survive across timezones and developer machines.

## Future Enhancements

- Persist events (SQLite, Postgres, or a simple JSON log) so that plan generation can consider real
  history rather than static defaults.
- Introduce rule-based adjustments (e.g., reduce volume if humidity is high) to show how the engine
  can respond to sensor data.
- Add a CLI or API module that consumes the engine, enabling automation or integration with
  reminders/notifications.
- Wire up GitHub Actions to run lint/test on every push once the repository lives on GitHub.
