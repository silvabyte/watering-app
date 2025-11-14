# Watering App

A Bun + TypeScript sandbox for experimenting with watering-schedule automation. The initial goal
is to model watering cadences, prove out configuration boundaries, and document trade-offs before
building UI or persistence layers.

## Prerequisites

- Bun `>= 1.3.1`
- Node-compatible tooling for linting/formatting (installed via `bun install`)
- GitHub CLI (`gh`) authenticated as `silvabyte`

## Getting Started

```bash
bun install
bun run dev
```

The `dev` script runs the TypeScript entry point (`src/index.ts`) with file watching so you get
immediate feedback while tweaking scenarios.

## Available Scripts

- `bun run dev` – execute the entry point with hot-reload for iterative modeling
- `bun run build` – bundle the project into `dist/` using Bun's compiler
- `bun run start` – run the compiled output (or the entry file if you are iterating locally)
- `bun run test` / `bun run test:watch` – execute Vitest with Istanbul coverage reports
- `bun run lint` – lint TypeScript sources via ESLint + `@typescript-eslint`
- `bun run format` – format the codebase with Prettier using the shared style guide

## Testing Strategy

Vitest runs in the Bun runtime with the Node test environment. Coverage is collected through
`@vitest/coverage-istanbul` to maintain parity with future CI expectations. Tests live next to
source (`src/__tests__`) so they evolve with the code they describe. When making changes, add or
update Vitest specs to validate the assumptions behind your watering logic.

## Architecture & Reasoning

- **Configuration-first** – `src/config.ts` centralizes environment-driven controls (timezone,
  buffer days, seed plant data) to keep complex logic stateless and testable.
- **Deterministic scheduling** – `createWateringPlan` always produces future timestamps by rolling
  forward in fixed increments, which makes failure modes clearer than ad-hoc `Date` math.
- **Typed contracts** – Shared interfaces live in `src/types.ts`, keeping the placeholder logic and
  tests honest about the shape of watering plans. Strict TypeScript settings (see `tsconfig.json`)
  disallow implicit `any`, unchecked index access, and casing mismatches.
- **Tooling parity** – ESLint, Prettier, and Vitest mirror the stacks used in other Silvabyte repos,
  which lowers the cost of introducing CI or cross-team contributions later.

## Future Enhancements

- Persist watering events and expose them via an HTTP API or CLI.
- Explore rule engines (e.g., JSON logic, DSLs) to express plant-specific adjustments without
  shipping code changes.
- Layer on alerts (email, push) using the schedule outputs and buffer rules already in place.
- Automate CI via GitHub Actions once deployment artifacts exist.
