# Marketplace v1

## Branch and integration

`codex/marketplace-v1` starts from `origin/main` at `1baedd9` (November 1, 2026), including PR #17's redesigned Discover/profile/chat experience and PR #18's organization joining, organization-scoped feed, and author display fixes. It does not import the older preview branch or unmerged organization-management work.

Shared-file edits are limited to route/navigation entries, notification rendering, post eligibility/link display, chat listing links, emulator connectivity, and security rules. Marketplace has its own frontend service, pages and rules tests. Its Cloud Functions now live in the separate [lostnfound-cloudfunctions repository](https://github.com/josedherna/lostnfound-cloudfunctions), under `functions/organizations/marketplace`. Check `App.tsx` and `AppShell.tsx` when merging organization-management later; both branches touch navigation.

## V1 decisions

- Hold found posts for **90 elapsed days from server-stamped creation_date**, not the user-entered found date. The constant lives in the backend repo at `functions/organizations/marketplace/marketplace.js`.
- Only unresolved **found** posts can be transferred, by their author with active, non-banned community membership. Identification documents remain excluded, matching the existing repository plan.
- The hourly scheduler creates one in-app eligibility notification per source post. Delivery can follow expiration by up to approximately an hour, plus any service delays. The author chooses whether to proceed; nothing is automatically sold or donated.
- Listing fields: title, description (including known defects), inherited category, condition (`like-new`, `good`, `fair`, `needs-repair`), type (`sale`, `donation`), availability (`available`, `completed`, `withdrawn`), author, source-post reference and timestamps.
- Donation means free. Sale price, payment and collection arrangements are agreed in chat. No checkout, escrow, stored payment data, ratings or identity-verification claims.
- Public-profile view shows only the already shared name/photo; private profile/account data is not exposed.
- Completing or withdrawing removes a listing from available results. Existing chats remain accessible. Closed listings cannot reopen in v1.
- A transfer retains the original report as resolved history. It cannot be reopened or transferred again. The listing ID equals the source post ID within its community, preventing duplicate transfers.

## User flow and routes

1. Create a normal found report. The Firestore trigger assigns its expiration date.
2. On Discover / My posts, the author can see the eligibility date and open Marketplace options.
3. After expiration, Notifications offers **Review marketplace options**.
4. `/marketplace/new/:organizationId/:postId` pre-fills the source title/description. Choose condition and sale/donation, confirm the item remains unclaimed, then transfer.
5. `/marketplace` follows Discover's community model and visual components. Search title/description, filter type/category/condition, or view your listings including closed ones. Reads 24 listings at a time; filters search loaded results and the UI discloses this. Refresh and Load more are available.
6. `/marketplace/:organizationId/:listingId` shows listing details, public profile, original report and Chat with author. The author instead sees Complete/Withdraw.
7. Chat uses the existing private messaging inbox and links back to the listing. Opening a chat sends no message automatically.

## Backend and security

`setFoundPostExpiration` re-reads the source in a transaction, preserving an assigned date on retries. Resolved reports pause eligibility; reopening an untransferred report keeps the original date. It ignores deleted/lost/excluded/transferred posts.

`notifyExpiredFoundPosts` scans indexed due posts hourly, in batches of 100, with a 1,000-record cap per run. It rechecks each source and atomically updates eligibility plus a deterministic notification. Remaining records are picked up on the next run. It is safe to retry or overlap.

Callable functions `transferFoundPost`, `closeMarketplaceListing` and `startMarketplaceChat` validate authentication, membership and ownership/availability on the server. Transfer rechecks the expiration with server time even if the notification job has not yet run. Conversations have deterministic IDs scoped to listing/community/participants, and display names come from public_profiles rather than client-supplied identities.

Firestore rules allow member reads but no direct client listing writes. Expiration and transfer fields cannot be supplied on client post creation or edited later. Transferred source posts cannot reopen. Client notification edits remain limited to read status.

The checked-in post writer on main sends first_name, last_name and profile_picture, while its rules rejected those fields. This branch permits these optional fields with length/avatar validation so the existing report form can start the Marketplace workflow. They do not confer ownership or authorization.

## Local validation

- `npm run build` — frontend production build.
- `npm run test:marketplace` — frontend Firestore-rule and messaging/post-service tests using static backend-result fixtures. No Cloud Functions source is imported.
- `npm test` — full frontend/rules regression suite. Prior full-suite validation reproduced three baseline failures on untouched main (organization lookup fixtures and post-writer arguments).

Run backend behavior and full trigger/callable flow tests from the separate backend repo using `npm run test:marketplace` and `npm run test:marketplace-flow`. That branch passed full lint, eight backend tests, and the emulator flow before this cleanup. See its `docs/marketplace.md` for setup and the scoped deployment command.

This repo's `npm run emulators` no longer starts Marketplace functions. The old Marketplace seed, flow-test and backfill commands were removed with the backend implementation. Ordinary frontend/demo scripts remain available, but a full Marketplace workflow requires the separate backend or its deployed functions.

## Deployment ownership

Deploy Marketplace functions only from [lostnfound-cloudfunctions](https://github.com/josedherna/lostnfound-cloudfunctions). The backend was copied to branch `codex/marketplace-functions`, commit `8b11537`, and pushed by the user. This frontend cleanup does not deploy or delete live functions.

Frontend callable names and region are unchanged. This repo retains the Marketplace UI, client services, rules/index definitions, and rules tests. The unrelated user-directory Functions codebase remains here.

The merged production rules and expiration index were deployed earlier; the index is READY. Marketplace function deployment was blocked by service-account IAM permissions and is handed off to Jose. See [deployment status](deployment/marketplace-deployment-status.md). The root rules still differ from production: preserve the live snapshot before any rules deployment.

Any existing-post backfill is an explicitly approved operation from the backend repo, not part of deployment. It can make old reports eligible and lead to notifications on the next scheduled scan.

Historical browser checks before separation passed listing load/filtering, public profile, chat author/link, notification, transfer, owner controls, and blocking unexpired posts with the emulator backend. No physical-device verification was performed.

## Static Marketplace preview

Start `npx firebase emulators:start --project demo-lost-n-found --only auth,firestore` and `npm run dev:demo` in separate terminals. Then run:

```bash
npm run seed:emulators
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run seed:marketplace-preview
```

Open http://127.0.0.1:5174/marketplace and sign in with `alice@example.test` / `LocalDemo123!`. Select Demo Campus. Three fictional Bob listings support browsing, filters, detail pages, and profile viewing. The seed uses fixed IDs and can be rerun. It writes only to the loopback emulator and hardcoded demo project. It does not implement or test expiration, transfer, closure, or chat creation; those require the separate backend's functions connected to the same emulator project.

## Found-post transfer fixtures

With the local Auth/Firestore emulators running and demo users seeded:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run seed:marketplace-found
```

Creates four untransferred, unresolved Alice reports in Demo Campus: backpack (120 days), speaker (91 days), jacket (30 days), headphones (1 day). The first two meet the 90-day threshold; the latter two initially have 60 and 89 days remaining. Ages are measured when first seeded, and then advance normally. Fixed IDs make reruns preserve existing records and completed demo transfers. A fresh emulator database gives a fresh demonstration.

This is a fixture script: it supplies creation and expiration timestamps directly and leaves state `waiting`. It does not test the expiration trigger, create listings, or synthesize notifications. The separate backend's expiration processor can notify the two expired reports; its transfer callable still enforces ownership, membership and expiration when Alice submits the form. Run those functions on the same `demo-lost-n-found` project at port 5001 for the full transfer demo. Without that backend, only viewing dates and opening the forms can be demonstrated.

Sign in as `alice@example.test` / `LocalDemo123!`, then select **Your found posts** from Marketplace.
