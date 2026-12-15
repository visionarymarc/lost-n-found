<div align="center">

# Lost n Found

### Lost items. Found connections.

A lost and found application for campuses and workplaces.

**Farmingdale State College · CSC 490 Senior Project · Fall 2026**

[Features](#features) · [Architecture](#architecture) · [Local setup](#local-setup) · [Checks](#checks) · [Documentation](#documentation) · [Team](#team)

</div>

## Overview

Lost n Found helps members of an organization report missing belongings, find potential matches, and arrange returns through private conversations. Community membership controls access to posts. Eligible unclaimed found items can move to a community marketplace for sale or free donation.

This repository contains the React application, its Firebase client services, security rules, indexes, automated checks, and the user-directory Cloud Function. Registration, post creation, matching, moderation, and marketplace operations integrate with the separate [Cloud Functions backend](https://github.com/josedherna/lostnfound-cloudfunctions).

The project was developed for **CSC 490 with Dr. Mary Villani** using Agile/Scrum. The default branch is `main`.

## Features

| Area | Application behavior |
| --- | --- |
| Sign-in and accounts | Email/password login, registration screens, password reset, email verification, and a personalized “Welcome back” greeting on Discover. |
| Lost and found reports | Organization-specific posts with descriptions, categories, locations, dates, up to five image/video attachments, item details, and resolution controls. |
| Discovery and search | Community selection, post filters, pagination, personal post history, and search across shared user names, organizations, and accessible items. |
| Saved posts | Private bookmarks that persist across sign-ins, with live updates and handling for posts that become unavailable. |
| Profiles | Editable display names, bios, school/workplace details, profile photos, cover images, ambient colors, and activity filters. |
| Private chats | Conversations linked to items or marketplace listings, realtime messages, and earlier-message loading. |
| Notifications | An unread count and inbox for possible matches, marketplace eligibility and interest alerts, and moderation updates. |
| Organization tools | Organization registration/joining, community details, administrator and moderator screens, member roles, suspensions, locations, organization photos, and marketplace access settings. |
| Marketplace | Listing search and filters, sale/free-donation options, eligible-post transfer, owner completion/withdrawal, transaction reports, and community impact totals. |
| Presentation and accessibility | Responsive layouts, mobile navigation, light/dark themes, keyboard navigation, reduced-motion support, and loading/error states. |

The screens and client integrations above require the corresponding Firebase services and backend functions. See [local setup](#local-setup) for what the standalone demo supports.

### Marketplace behavior

Unresolved found posts become eligible after a **90-day holding period**, measured from the server-stamped post creation time. Only the author can transfer an eligible item; identification documents are excluded. Organizations can disable marketplace access.

Users arrange price, payment, and collection in chat. The app does not process payments or automatically sell or donate items. Completing a listing records a transaction report; charitable contributions and community totals are self-reported, not payment-verified. See the [marketplace design](docs/marketplace-v1.md) and [media, interest alerts, and transaction reporting](docs/sprint5-media-marketplace.md).

## Architecture

| Layer | Implementation |
| --- | --- |
| Web application | React, TypeScript, Vite, React Router, Tailwind CSS, and Motion |
| Authentication | Firebase Authentication |
| Data and subscriptions | Cloud Firestore |
| Uploads | Firebase Storage for post attachments, profile/cover images, and organization photos |
| Server operations | Firebase callable functions and triggers; most application functions live in the separate backend repository |
| Verification | Firebase emulators, TypeScript/Node service and rules tests, ESLint, and Playwright browser tests |

```text
lostnfound-website/        React application and Firebase client services
functions/user-directory/ Shared-name directory synchronization trigger
scripts/                  Local preview, seeding, and integration runners
tests/                    Service, rules, and browser checks
docs/                     Feature designs and integration/deployment notes
firestore.rules           Local Firestore access rules
firestore.indexes.json    Query index definitions
storage.rules             Post-media Storage access rules
firebase.json             Emulator, Functions, and Hosting configuration
```

The root `package-lock.json` manages both npm workspaces. The legacy item/claim service remains available alongside the current organization-post workflow; its API is documented in [docs/backend.md](docs/backend.md).

## Local setup

### Prerequisites

- **Node.js 24**, matching `.nvmrc` and the user-directory Functions runtime.
- **Java 21 or newer** for the Firestore emulator.
- npm and Git.

Clone and install from the repository root:

```bash
git clone https://github.com/visionarymarc/lost-n-found.git
cd lost-n-found
npm ci
```

### Preview with local demo accounts

In one terminal, start the Auth, Firestore, and user-directory Functions emulators:

```bash
npm run emulators
```

After the emulators are ready, open a second terminal in the repository root:

```bash
npm run seed:emulators
npm run dev:demo
```

Open **http://localhost:5174** and sign in:

| Email | Password |
| --- | --- |
| `alice@example.test` | `LocalDemo123!` |
| `bob@example.test` | `LocalDemo123!` |

These credentials work only with the local demo. Seeding creates Demo Campus, two profiles, memberships, and four sample posts. Reseeding overwrites those fixtures; emulator data is temporary and is lost when the services stop.

`dev:demo` supplies its own emulator configuration without creating or changing `.env`. Use it to inspect the greeting, seeded posts, search, saved posts, text-profile editing, and navigation.

### Full application integration

The demo starts only this repository's **user-directory** Functions codebase. New-account registration, organization registration/joining, post creation, starting new item chats, and server-backed administration and marketplace actions need the corresponding functions from [lostnfound-cloudfunctions](https://github.com/josedherna/lostnfound-cloudfunctions). Matching and marketplace notifications also depend on that backend's triggers and scheduled work.

Uploads need Firebase Storage as well. `npm run emulators` does **not** start Storage. For the combined post-media/backend test setup, install the separate backend's dependencies and use the runner documented in [docs/sprint5-media-marketplace.md](docs/sprint5-media-marketplace.md). It starts Auth, Firestore, Functions, and Storage together. Do not run multiple emulator stacks on the same ports.

Profile/cover and organization-photo uploads currently use Storage, but the checked-in Storage rules cover only post media, and the Firestore avatar/banner validators still accept embedded image data rather than Storage download URLs. These rules need to be aligned with the upload implementation before those photo-save flows work with the repository's local rules.

### Use an existing Firebase project

Copy `lostnfound-website/.env.example` to `lostnfound-website/.env` only if an environment file does not already exist. Enter the project's Firebase web configuration and Storage bucket, set `VITE_FIREBASE_USE_EMULATORS=false`, then run:

```bash
npm --workspace lostnfound-website run dev
```

Vite normally serves this mode at **http://localhost:5173**; use the address printed in the terminal. Restart it after changing environment values. The frontend, Storage bucket, and deployed backend must use the same Firebase project.

`VITE_*` values are embedded in the browser bundle. Keep service-account credentials out of frontend configuration and keep `.env` untracked. Git pushes do not deploy Hosting, rules, indexes, or Cloud Functions. Coordinate deployment with the backend owner: the local root rules and recorded production rules differ, so review and reconcile them before deployment.

## Checks

Run commands from the repository root. Stop preview emulators and the preview server before running emulator-based checks; run those checks sequentially because they share ports.

```bash
npm test                  # Service and Firestore-rule tests
npm run test:directory    # User-directory trigger integration
npm run test:marketplace  # Marketplace rules/service fixtures
npm run build             # TypeScript check and production bundle
npm run lint              # Frontend ESLint checks

npx playwright install chromium
npm run test:browser      # Seeded browser checks with Auth/Firestore emulators
```

The basic browser command does not supply the separate backend's functions or Storage. Full post-media and marketplace flow checks use the combined runner described above.

**Known check failures:** `npm run build` currently reports an unused `editMessage` function in `lostnfound-website/src/pages/Messages/Messages.tsx`. `npm run lint` reports existing unused-code and React Hooks findings.

## Documentation

| Guide | Contents |
| --- | --- |
| [Application and launch notes](docs/launch.md) | Navigation, community features, preview setup, and integration notes |
| [Media and marketplace integration](docs/sprint5-media-marketplace.md) | Multiple attachments, interest alerts, transaction reports, and combined backend checks |
| [Marketplace design](docs/marketplace-v1.md) | Eligibility, listing lifecycle, backend ownership, and local fixtures |
| [Saved posts](docs/saved-posts.md) | Bookmark behavior, access rules, and verification |
| [User search](docs/user-search.md) | Shared-name directory, synchronization, and deployment |
| [Post media](docs/post-media.md) | Upload contracts and backend integration |
| [Legacy backend API](docs/backend.md) | Item reports, private recovery claims, and service methods |
| [Terms of service](docs/terms-of-service.md) | Community and marketplace terms |

Feature and deployment notes include historical branch details and validation results. The current source, package scripts, and integration limits above describe the repository as it stands; historical deployment notes are not confirmation of the live project's current configuration.

## Contributing

1. Pull the latest `main` and create a focused feature, fix, or documentation branch.
2. Coordinate changes to shared routes, Firebase rules, and callable contracts with the team.
3. Run the relevant checks and describe both passing checks and known failures in the pull request.
4. Request teammate review before merging; coordinate any required Firebase deployment separately.

Track work through [GitHub Issues](https://github.com/visionarymarc/lost-n-found/issues) and [pull requests](https://github.com/visionarymarc/lost-n-found/pulls).

## Team

**Marcus · Anthony · Fabian · Michael · Jose · Misha**

Built collaboratively for CSC 490 at Farmingdale State College, Fall 2026.
