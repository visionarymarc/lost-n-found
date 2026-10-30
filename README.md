<div align="center">

# 🔎 Lost n Found
### Lost items. Found connections.

A community-focused lost and found web application for campuses and organizations.

**Farmingdale State College · CSC 490 Senior Project · Fall 2026**

[Project overview](#-project-overview) · [Planned features](#-planned-features) · [Team](#-our-team) · [Project hub](#-project-hub) · [Contributing](#-working-together)

</div>

---

## 📌 At a glance

| Detail | Information |
| --- | --- |
| Course | CSC 490 — Senior Project |
| Institution | Farmingdale State College |
| Instructor | Dr. Mary Villani |
| Semester | Fall 2026 |
| Current stage | Integrated community UI, profiles, item posts, and chats; launch validation |
| Development approach | Agile / Scrum |
| Default branch | `main` |
| Technology stack | React / TypeScript / Vite, Firebase Auth, Cloud Firestore |

## 💡 Project overview

Lost n Found aims to make it easier for people to report missing belongings, discover found items, and reconnect those items with their owners.

The application is planned around individual campuses and organizations, helping users find listings relevant to where an item was lost. An organizational system and a marketplace for eligible unclaimed items are also part of the proposed scope.

This repository is the team's official home for source code, technical documentation, and implementation history throughout the semester.

> **Project status:** The app includes editable profiles with photos, real community posts, personal post history, item details, and a dedicated private chats inbox. Legacy reports and recovery claims remain supported by the backend. See the [local preview and launch guide](docs/launch.md) for setup, data access, checks, and the Firebase configuration required before live launch. Marketplace policy and implementation remain future work.

## ✨ Planned features

| Area | Intended purpose |
| --- | --- |
| Lost item reports | Let users describe belongings they are trying to recover. |
| Found item listings | Let users share information about items they have found. |
| Organization-based access | Direct users to the appropriate campus or organization's lost and found space. |
| Item recovery | Support identifying an item's owner and coordinating its return. |
| Unclaimed-item marketplace | Make eligible items available for sale after an agreed holding period. |

**Marketplace considerations:** Identification documents are excluded from resale and should be handed to the appropriate authorities. Proceeds from organization-run sales are planned for donation. Holding periods, eligibility, and handling procedures still need to be defined.

## 👥 Our team

| Team member |
| --- |
| Marcus |
| Anthony |
| Fabian |
| Michael |
| Jose |
| Misha |

Task ownership will be recorded with the team's user stories and sprint assignments. GitHub profiles can be linked here once everyone shares their username.

## 🗂 Project hub

| Resource | Location / status |
| --- | --- |
| User stories and product backlog | [Shared user stories document](https://docs.google.com/document/d/1Pkf53AdiRHcagt7msJhLY1yK90DWrgri55s7Cg7tT8o) |
| Context diagram | Team working diagram — link to be added |
| Sprint tracking and burndown | Team tracking file — link to be added |
| Implementation tasks and bugs | [GitHub Issues](https://github.com/visionarymarc/lost-n-found/issues) |
| Code review | [Pull requests](https://github.com/visionarymarc/lost-n-found/pulls) |
| Setup and technical documentation | [Backend setup, data model, and service API](docs/backend.md) |

Access to shared documents is managed separately from repository access.

## 🧭 Semester roadmap

These are broad work areas, not fixed sprint commitments or completion claims.

| Phase | Focus |
| --- | --- |
| Planning and requirements | Refine user stories, scope, and the product backlog. |
| System design | Develop diagrams, data models, and implementation decisions. |
| Iterative development | Build and review features through agreed sprint goals. |
| Testing and refinement | Verify acceptance criteria and address defects and usability feedback. |
| Final delivery | Prepare the working application, documentation, and presentation. |

Specific dates and sprint commitments will be maintained in the team's planning materials.

## 🤝 Working together

1. Select an agreed task and identify its owner before beginning.
2. Pull the latest `main` and create a descriptive branch, such as `feature/item-listings`, `fix/search-filter`, or `docs/context-diagram`.
3. Keep commits focused and use clear messages.
4. Open a pull request explaining what changed, its related task, and how it was checked.
5. Ask a teammate to review before merging into `main`.

**Suggested review checklist**
- The change addresses its user story or agreed task.
- Relevant behavior has been checked.
- Setup instructions or documentation are updated when needed.
- Passwords, tokens, personal data, and local environment files are not included.

## 🛠 Getting started

Team members with repository access can clone the project:

```bash
git clone https://github.com/visionarymarc/lost-n-found.git
cd lost-n-found
```

Use Node.js 22.12+ or 24 LTS and Java 21+ for the Firestore emulator. Install from the repository root:

```bash
npm ci
# For a new local setup only; preserve an existing .env:
cp -n lostnfound-website/.env.example lostnfound-website/.env
npm test
npm run build
npm run lint
```

Start local Firebase services with `npm run emulators`. In another terminal, run
`npm run seed:emulators`, then `npm run dev:demo` and open `http://localhost:5174`.
The demo command uses emulator settings without changing an existing `.env`.
Use `npm --workspace lostnfound-website run dev` to run with your existing environment instead.
The example environment uses emulators; real Firebase settings belong in the
ignored local `.env`. The root lockfile manages both npm workspaces and tests.

Implemented backend features:

- Organization membership checks enforced by Firestore security rules.
- Validated lost/found reports with author-only editing and archiving.
- Newest-first listings with type/status filters and cursor pagination.
- Private recovery claims, withdrawal/rejection, and atomic acceptance.
- Local emulator setup, demo seeding, integration tests, and deployable indexes.
- Persistent private profiles with a separately shared display name/photo.
- Real post browsing, search and filters, personal history, and author-controlled resolution.
- Participant-only conversations and realtime messages linked to organization posts.
- Browser tests for the complete profile, posting, and two-account messaging flows.

See [docs/backend.md](docs/backend.md) for the service API, membership provisioning,
real-project deployment, and the remaining scope. Pushing this code does not deploy
Firebase rules or indexes; those must be deployed before using the live backend.

---

*Built collaboratively for CSC 490 · Fall 2026*
