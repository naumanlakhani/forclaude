# CLAUDE.md

This file provides guidance for AI assistants (Claude and others) working in this repository.

## Repository Overview

**Repository:** naumanlakhani/forclaude
**Remote:** http://local_proxy@127.0.0.1:22063/git/naumanlakhani/forclaude
**Current State:** Newly initialized repository — no source files exist yet.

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

_Not yet determined. Update this section once a language/framework is chosen._

Common setups to document here:
- Language and version (e.g., Node.js 20, Python 3.12, Go 1.22)
- Framework (e.g., React, FastAPI, Gin)
- Package manager (e.g., npm, pip, cargo, go modules)

### Directory Structure

```
/
├── CLAUDE.md          # This file
└── (no files yet)
```

Update this tree as the project grows.

### Install Dependencies

_Not yet applicable. Document the install command once a package manager is set up._

Example patterns:

```bash
# Node.js
npm install

# Python
pip install -r requirements.txt

# Rust
cargo build

# Go
go mod download
```

### Running the Project

_Not yet applicable. Document the run command once defined._

### Testing

_Not yet applicable. Document test commands once a test framework is set up._

Example patterns:

```bash
# Node.js / Jest
npm test

# Python / pytest
pytest

# Go
go test ./...

# Rust
cargo test
```

Always run tests before committing changes. Fix all failures before pushing.

### Linting & Formatting

_Not yet applicable. Document lint/format commands once tooling is configured._

Example patterns:

```bash
# JavaScript / TypeScript
npm run lint
npm run format

# Python
ruff check .
black .

# Go
go vet ./...
gofmt -w .
```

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
