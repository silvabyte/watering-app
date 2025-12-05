# GitHub Copilot Instructions

## Project Overview

**watering-app** is a Bun + Rust monorepo for a watering/irrigation application.

**Key Features:**
- Bun-based React UI (`apps/ui`)
- Rust API with Axum (`apps/api`)
- bd (beads) for issue tracking

## Tech Stack

- **UI**: Bun, React 19, Tailwind CSS 4, TypeScript
- **API**: Rust, Axum, Tokio, SQLite
- **Task Runner**: Bun (root package.json scripts)
- **Issue Tracking**: bd (beads)

## Project Structure

```
watering-app/
├── apps/
│   ├── api/             # Rust API (Axum)
│   │   ├── Cargo.toml
│   │   └── src/main.rs
│   └── ui/              # Bun/React UI
│       ├── src/
│       └── package.json
├── Cargo.toml           # Cargo workspace
├── package.json         # Bun workspace + scripts
└── AGENTS.md            # AI agent instructions
```

## Development Commands

```bash
bun run dev          # Run both UI + API in parallel
bun run dev:ui       # UI only (port 3000)
bun run dev:api      # API only (port 3001)
bun run build        # Build everything
bun run check        # Cargo check
bun run test         # Cargo test
```

## Issue Tracking with bd

**CRITICAL**: This project uses **bd** for ALL task tracking. Do NOT create markdown TODO lists.

### Essential Commands

```bash
# Find work
bd ready --json                    # Unblocked issues

# Create and manage
bd create "Title" -t bug|feature|task -p 0-4 --json
bd create "Subtask" --parent <epic-id> --json  # Hierarchical subtask
bd update <id> --status in_progress --json
bd close <id> --reason "Done" --json

# Search
bd list --status open --priority 1 --json
bd show <id> --json
```

### Workflow

1. **Check ready work**: `bd ready --json`
2. **Claim task**: `bd update <id> --status in_progress`
3. **Work on it**: Implement, test, document
4. **Discover new work?** `bd create "Found bug" -p 1 --deps discovered-from:<parent-id> --json`
5. **Complete**: `bd close <id> --reason "Done" --json`
6. **Commit together**: Always commit `.beads/issues.jsonl` with code changes

### Priorities

- `0` - Critical (security, data loss, broken builds)
- `1` - High (major features, important bugs)
- `2` - Medium (default, nice-to-have)
- `3` - Low (polish, optimization)
- `4` - Backlog (future ideas)

## Coding Guidelines

### Bun/TypeScript (apps/ui)
- Use Bun APIs over Node.js equivalents
- Use `bun test` for testing
- Use Tailwind CSS for styling
- HTML imports with `Bun.serve()` for dev server

### Rust (apps/api)
- Use Axum for HTTP routing
- Use Tokio for async runtime
- Run `cargo clippy` before committing
- Run `cargo fmt` for formatting

## CLI Help

Run `bd <command> --help` to see all available flags for any command.

## Important Rules

- Use bd for ALL task tracking
- Always use `--json` flag for programmatic bd use
- Run `bd <cmd> --help` to discover available flags
- Do NOT create markdown TODO lists
- Do NOT use external issue trackers

---

**For detailed workflows, see [AGENTS.md](../AGENTS.md)**
