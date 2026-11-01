# Marketplace v1

## Branch and integration

`codex/marketplace-v1` starts from `origin/main` at `1baedd9` (November 1, 2026), including PR #17's redesigned Discover/profile/chat experience and PR #18's organization joining, organization-scoped feed, and author display fixes. It does not import the older preview branch or unmerged organization-management work.

Shared-file edits are limited to route/navigation entries, notification rendering, post eligibility/link display, chat listing links, emulator connectivity, and security rules. Marketplace has its own Functions codebase, service, pages and tests. Check `App.tsx` and `AppShell.tsx` when merging organization-management later; both branches touch navigation.

## V1 decisions

- Hold found posts for **90 elapsed days from server-stamped creation_date**, not the user-entered found date. The constant lives in `functions/marketplace/marketplace.cjs`.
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

- `npm run build`
- `npm run test:marketplace` — Firestore tests for expiration, retries, eligibility, duplicate transfers, privacy, author-only closure and chat.
- `npm run test:marketplace-flow` — real Functions emulator trigger and authenticated callable endpoints, including notification, transfer, chat and completion. Uses only demo data. Scheduling is invoked directly because local emulators do not run the production hourly schedule.
- `npm test` — full regression suite. Three existing failures were reproduced on an untouched archive of main: organization lookup fixtures omit the newly required role, and two tests call createPost without its new identity arguments. They are not Marketplace regressions.
- Full `npm run lint` has existing hook errors in useOrganizationFeed, LoggedIn and OrganizationInfo. Lint on all changed Marketplace-related TypeScript files passes.

## Deployment checklist (not executed)

1. Review and deploy the new Firestore composite index for the posts collection group (`marketplace_state`, `marketplace_expires_at`), plus the updated rules.
2. Deploy the separate `marketplace` Functions codebase in the intended Firebase project. Scheduled functions require the project's Cloud Scheduler/billing setup. Keep the existing user-directory codebase.
3. Run the explicit backfill once for existing found posts, with the correct `GCLOUD_PROJECT` and authorized Admin credentials: `npm run marketplace:backfill`. This paginates existing posts, derives dates from their original creation time, and does not transfer anything. Older qualifying reports may become immediately eligible on the next scheduled scan.
4. Deploy the frontend and check a member account, an ineligible report, a due report, notification delivery and a private chat.

No production deployment, backfill or notifications were performed by this task. Existing remotely deployed functions/rules may differ from the repository; reconcile them before deploying.

References: [scheduled functions](https://firebase.google.com/docs/functions/schedule-functions), [callable functions](https://firebase.google.com/docs/functions/callable).

### Validation results for this branch

- Build passed; all changed TypeScript files passed ESLint.
- Full emulator suite: **44 passed, 3 failed**; the same 3 failures reproduced on untouched `origin/main`. All **10 Marketplace tests passed**.
- `npm run test:marketplace-flow` passed using the real Firestore trigger and callable HTTP endpoints (not mocked functions).
- Browser checks passed: login redirect, community listing load, donation filtering, public-profile view, opening chat with the correct author and listing link, expiration notification, prefilled transfer form, successful transfer with owner controls, and blocking an unexpired post.
- Desktop layout visually reviewed. The mobile dock was adjusted to five navigation entries; no physical-device verification was performed.

For a local preview: start `npm run emulators` and `npm run dev:demo`, then run `npm run seed:emulators` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run seed:marketplace`. Sign in with the existing local Alice demo account. The optional seed provides one eligible report, one waiting report, and Bob's sale/donation listings, and refuses to run without the loopback Firestore emulator.
