# CLAUDE.md

This file provides guidance for AI assistants (Claude and others) working in this repository.

## Repository Overview

**Repository:** naumanlakhani/forclaude
**Remote:** http://local_proxy@127.0.0.1:22063/git/naumanlakhani/forclaude
**Current State:** RewardWise — credit card rewards optimization app (TypeScript monorepo).

This file should be updated whenever the project's structure, language, framework, or conventions change.

---

## Git Workflow

### Branch Naming

- Feature branches: `claude/claude-md-<task-id>-<suffix>` (for AI-driven tasks)
- General branches: `feature/<short-description>`, `fix/<short-description>`, `chore/<short-description>`
- Never push directly to `main` or `master` without explicit permission.

### Committing

- Write clear, imperative commit messages (e.g., `Add user authentication module`).
- Keep commits focused and atomic — one logical change per commit.
- Do not commit secrets, credentials, `.env` files, or large binaries.

### Pushing

Always push with the upstream flag:

```bash
git push -u origin <branch-name>
```

If a push fails due to network errors, retry up to 4 times with exponential backoff (2s, 4s, 8s, 16s).

### Pull Requests

- Keep PR titles under 70 characters.
- Include a summary and test plan in the PR description.
- Link the PR to any relevant issues.

---

## Development Conventions (to be updated as project grows)

Since the repository currently has no source code, the sections below are placeholders. **Update each section as files and tooling are added.**

### Project Type & Language

- **Language:** TypeScript 5.7+ (strict mode)
- **Runtime:** Node.js 20+
- **Frontend:** React 19 + Vite 6 + Tailwind CSS
- **Backend:** Fastify 5 + tRPC 11
- **Database:** PostgreSQL (Prisma 6 ORM)
- **Auth:** Supabase Auth (JWT)
- **Package manager:** npm 10 (workspaces)
- **Monorepo tool:** Turborepo

### Directory Structure

```
/
├── apps/
│   ├── api/                   # Fastify + tRPC backend
│   │   └── src/
│   │       ├── trpc/          # tRPC router, context, middleware
│   │       ├── routes/        # REST webhooks (Plaid, MX)
│   │       ├── services/      # Business logic
│   │       └── workers/       # BullMQ background jobs
│   └── web/                   # React + Vite frontend
│       └── src/
│           ├── pages/         # Route pages (Dashboard, Cards, Coach, Offers)
│           └── components/    # Shared UI components
├── packages/
│   ├── shared/                # Canonical types, zod schemas, enums
│   ├── db/                    # Prisma schema, migrations, seed data
│   ├── rewards-engine/        # Deterministic card recommendation logic
│   └── llm-adapter/           # Provider-agnostic LLM client (Claude/OpenAI)
├── turbo.json
├── tsconfig.base.json
├── .env.example
└── CLAUDE.md
```

### Install Dependencies

```bash
npm install
```

### Running the Project

```bash
# Start both API and web dev servers
npm run dev

# API only (port 3001)
cd apps/api && npm run dev

# Web only (port 5173, proxies /trpc to API)
cd apps/web && npm run dev
```

Before running, copy `.env.example` to `.env` and fill in required values (DATABASE_URL, Supabase keys).

### Database

```bash
# Generate Prisma client (after schema changes)
npm run db:generate

# Push schema to database
npm run db:push

# Seed card catalog
npm run db:seed
```

### Testing

```bash
# Run all tests
npm test

# Run rewards engine tests
npx vitest run packages/rewards-engine/src/__tests__/
```

Always run tests before committing changes. Fix all failures before pushing.

### Linting & Formatting

```bash
# Typecheck all packages
npm run typecheck
```

### Architecture Notes

- **Deterministic math, generative language:** The rewards engine (`packages/rewards-engine`) is pure TypeScript with no LLM dependency. The LLM Spend Coach calls deterministic tools for recommendations; it only generates conversational responses.
- **Provider-agnostic abstractions:** Financial aggregators (Plaid/MX) are normalized into canonical types. LLM providers (Claude/OpenAI) share a common interface. Switch via env config.
- **Card catalog:** Seeded in `packages/db/src/seed.ts`. Contains ~15 popular cards with multipliers, caps, and caveats.
- **Welcome offer safety:** The engine will not recommend routing spend to a bonus card if it would require unsafe daily spending (\>$100/day).

---

## AI Assistant Guidelines

### Before Making Changes

1. **Read the relevant files first** — never propose or apply changes to code you haven't read.
2. **Understand existing patterns** before introducing new ones.
3. **Use `TodoWrite`** to plan multi-step tasks and track progress.

### Code Quality

- Prefer editing existing files over creating new ones.
- Avoid over-engineering — only make changes that are directly requested or clearly necessary.
- Do not add unused imports, dead code, or speculative abstractions.
- Do not add comments that restate what the code clearly does.
- Do not introduce security vulnerabilities (SQL injection, XSS, command injection, etc.).

### File Operations

- Use dedicated read/write/edit tools rather than bash redirects.
- Never create files unless absolutely required by the task.
- Do not create README or documentation files unless explicitly asked.

### Security

- Never commit secrets, API keys, tokens, or passwords.
- Validate all external input at system boundaries.
- Do not trust unverified external data inside business logic.

### When to Ask

Use `AskUserQuestion` when:
- Requirements are ambiguous and the correct interpretation materially affects the implementation.
- A decision has significant architectural consequences.
- Multiple valid approaches exist and the trade-offs are non-trivial.

Do not ask about optional parameters or implementation minutiae — make a reasonable choice and proceed.

---

## Updating This File

This file should evolve with the project. When making significant changes to the repository, update the relevant sections:

- Add the language/framework once decided.
- Document install, run, test, and lint commands as they are configured.
- Update the directory structure as new top-level directories are added.
- Record any non-obvious conventions or architectural decisions.
