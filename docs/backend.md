# Firebase backend

This guide covers the legacy item/claim service. See [the launch guide](launch.md)
for current profiles, organization posts, private chats, and local demo setup.

The backend uses the existing Firebase Auth and Cloud Firestore stack. Firestore
rules enforce authorization and validation independently of the React application.
`lostnfound-website/src/services/index.ts` exposes the typed service for the UI.
There is no separate HTTP server to run.

## Setup

Use Node.js 22.12+ or 24 LTS and Java 21+ (required by the Firestore emulator).
Run `npm ci` at the repository root; this installs the website workspace and test
tools. The root `package-lock.json` is the workspace lockfile.

For local development, copy `lostnfound-website/.env.example` to
`lostnfound-website/.env` if you do not already have an environment file. Its demo
settings connect to emulators and require no real Firebase project. Run:

```bash
npm run emulators
npm run seed:emulators
npm --workspace lostnfound-website run dev
```

The seed command creates organization `campus` and two local email/password users:
`alice@example.test` and `bob@example.test`, both with password `LocalDemo123!`.
It refuses to seed a non-local or non-demo project. Emulator data is temporary.
The current UI includes profiles, posts, and private chats. To run the demo
without changing an existing environment file, use `npm run dev:demo` on port
5174. To exercise the backend independently, run `npm test`.

For a real Firebase project, put the web app configuration in the ignored `.env`
and set `VITE_FIREBASE_USE_EMULATORS=false`. Enable the desired Firebase Auth
providers and create a Firestore database. Vite embeds `VITE_*` values in the
browser bundle, so never put service-account private keys there. Restart Vite
after changing the environment. Never commit local credentials.

Before using this backend against a real database, an authorized project
maintainer must deploy the rules and indexes:

```bash
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
```

Deployment is a separate action from pushing code. Wait for indexes to finish
building before querying. No production deployment is performed by tests.

## Organization access and data model

| Path                                                        | Purpose                                                         |
| ----------------------------------------------------------- | --------------------------------------------------------------- |
| `organizations/{orgId}`                                     | Organization metadata, e.g. `{ name: "Campus" }`                |
| `organizations/{orgId}/organization_members/{authUid}`     | Administrator-provisioned membership with `user_id`, `active`, and `role` |
| `organizations/{orgId}/items/{itemId}`                      | Lost/found report                                               |
| `organizations/{orgId}/items/{itemId}/claims/{claimantUid}` | Private recovery evidence and decision                          |

A trusted administrator creates organization and membership documents through
the Firebase console or an Admin SDK. Use the user's actual Firebase Auth UID.
The presence of a membership document grants access; the `role` field is currently
descriptive, not a client-side administration capability. Clients cannot create,
change, or delete memberships. Users receive their organization's ID from the
administrator. The UI discovers active memberships; self-service joining is not implemented.

Only organization members can read reports. Only the author can edit or archive
an open report. Reports contain a type (`lost` or `found`), title, description,
category, location, event timestamp, author UID, server timestamps, status, and
accepted claim ID. Allowed categories are `electronics`, `clothing`, `keys`,
`bags`, `identification`, and `other`. Public report text is visible to all members;
use private claims for identifying details. No contact information is added to
report metadata.

## Frontend integration

Wait for `useAuth()` from `src/context/auth.ts` to finish loading and show a
signed-in user, then obtain a service for that user:

```ts
import { getLostFoundService } from "./services";

const backend = getLostFoundService();
const itemId = await backend.createItem("campus", {
  type: "found",
  title: "Blue backpack",
  description: "Found near the library entrance.",
  category: "bags",
  location: "Library",
  occurredAt: new Date("2026-01-01"),
});

const page = await backend.listItems("campus", {
  type: "found",
  status: "open",
  pageSize: 20,
});
const nextPage = page.cursor
  ? await backend.listItems("campus", {
      type: "found",
      status: "open",
      pageSize: 20,
      cursor: page.cursor,
    })
  : undefined;
```

Recreate the service after switching users. Firebase Auth and rules determine the
real permissions; supplying a different UID to the underlying service does not
grant that user's privileges. Service calls reject on errors; handle validation
messages and Firebase errors such as `permission-denied` in the UI.

| Method                                   | Behavior                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| `getOrganization(orgId)`                 | Read a known organization if a member                                    |
| `createItem(orgId, input)`               | Create an open report; returns its ID                                    |
| `getItem(orgId, itemId)`                 | Read a report or return `null` if absent                                 |
| `listItems(orgId, options)`              | Newest first; optional type/status filters, 1–100 results per page       |
| `updateItem(orgId, itemId, details)`     | Replace editable details on an open report; type/author stay immutable   |
| `archiveItem(orgId, itemId)`             | Close an open report without a recovery claim                            |
| `submitClaim(orgId, itemId, message)`    | Submit recovery evidence; one claim per user per report                  |
| `getMyClaim(orgId, itemId)`              | Read the signed-in user's claim or `null`                                |
| `listClaims(orgId, itemId)`              | Report author reads all claims                                           |
| `withdrawClaim(orgId, itemId)`           | Claimant withdraws a pending claim                                       |
| `rejectClaim(orgId, itemId, claimantId)` | Report author rejects a pending claim                                    |
| `acceptClaim(orgId, itemId, claimantId)` | Report author accepts a pending claim and resolves the report atomically |

Pass all editable details to `updateItem` (title, description, category, location,
occurredAt). A cursor belongs to its original organization; retain the same filters
between pages. A full final page may return a cursor followed by an empty page.

## Recovery workflow

For a found report, a potential owner submits identifying evidence; for a lost
report, a finder submits return details. Users cannot claim their own report.
Only the claimant and report author can read the claim message. Coordinate return
through that initial message or the organization's existing process. The newer
post workflow supports private ongoing chats; notifications are not implemented.

The report author accepts the claim after confirming the return. The report and
claim are updated together using a transaction, with rules also requiring both
writes. Competing approvals can accept only one claimant. Pending claims may be
withdrawn by their author or rejected by the report author while the report is open.
All resolved or archived reports are immutable. Other pending claims remain as
history after closure and cannot be acted on; the UI should show the parent report's
closed state. Withdrawn/rejected claims cannot be resubmitted in this first version.
Hard deletion is disabled to retain the recovery history.

## Verification

```bash
npm test
npm run build
npm run lint
```

Tests start a local Firestore emulator using `demo-lost-n-found`, install the rules,
seed isolated organizations, and test the actual SDK service against those rules.
They cover access separation, membership escalation, invalid and forged writes,
report editing, pagination, private claims, terminal states, atomic approvals,
concurrent claims, and membership revocation. Real credentials are not used.
The emulator does not enforce composite indexes; all supported filter combinations
are included in `firestore.indexes.json` for deployment.

Rules and emulator guidance: [Firebase rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions)
and [Firebase rule tests](https://firebase.google.com/docs/firestore/security/test-rules-emulator).

## Remaining scope

Item-photo attachments, notifications, self-service membership approval, and an
unclaimed-item marketplace are not included. Profile photos and community UI are
implemented; see the launch guide. Marketplace eligibility, holding
periods, and donation handling still require team decisions. There are no sale
collections or sale writes permitted by these rules; identification documents are
not offered for resale.

## Dependency follow-up

The production dependency audit (`npm audit --omit=dev`) reports zero advisories
after the gRPC override. The full audit still reports development-tooling
advisories. Review compatible upstream updates; do not use forced major-version
downgrades without checking API compatibility. See the launch guide for details.
