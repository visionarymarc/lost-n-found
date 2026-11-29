# Sprint 5 media and marketplace

Both repositories use `feature/s5-media-market`. The [backend review and deployment handoff](https://github.com/josedherna/lostnfound-cloudfunctions/blob/feature/s5-media-market/docs/sprint5-deployment.md) covers callable contracts, security and release order.

## Reporting and viewing items · S5-US02

`PostImagePicker` stages up to five attachments in selection order. A member can append files, remove one, and preview them before submission. The picker revokes browser object URLs on removal or unmount. Each JPG/PNG/WebP can be 5 MiB, each MP4/WebM 25 MiB. These are the existing per-file limits. Frontend limits live in `src/services/postMediaTypes.ts` under `lostnfound-website`.

`SubmitReport` calls the existing resumable `uploadPostMedia` once per attachment. Stable IDs let it recover previously uploaded files after a partial failure. It calls `createPost` only when every upload succeeds. The callable validates distinct owned paths, content signatures, sizes, membership and cleanup locks before publishing. An uncertain save reuses the post ID and ordered attachment fingerprint. The scheduled cleaner collects abandoned uploads after the existing grace period.

| Stored field | Readers |
|---|---|
| `item_media[]` with `kind, url, storagePath, contentType, sizeBytes` | Post cards, item details and new marketplace listings |
| `item_images[]` | Legacy image readers and the gallery’s fallback |

`PostAttachment` displays the primary attachment and a count. Open it for a larger viewer with previous/next buttons, arrow keys, Escape and native video controls. Item and listing details also offer inline navigation. The normalizer accepts existing single attachments, image lists and empty posts, and deduplicates the image mirror. Transfer copies published media references. Historical listings continue to link to their source post. Storage download tokens retain the project’s existing shareable-link behavior.

## Marketplace interest · S5-US07

On an unresolved, non-identification item detail, a member other than the author can toggle **Express Interest**. Each subscription uses the member’s UID as its document ID. Saved Posts, claims and the 90-day holding period keep their existing behavior.

Only an eligible found post can transfer. The existing matching system identifies candidates. There is no confirmed lost-to-found relationship. A lost-post subscription persists privately. To get a marketplace alert today, the member must also subscribe directly to the found post. A future confirmation workflow would need an authorized same-organization reference between the two post generations, plus who confirmed it and when. Candidate scores alone cannot authorize fan-out.

Transfer atomically creates the listing and a private delivery job. After commit the backend processes the first page. The hourly job resumes outstanding pages. A delivery transaction rechecks the subscription, source generation, listing availability and active membership. Deterministic notification IDs protect read state on retries. `Notifications.tsx` routes the alert to the listing through the same notification service and unread count used elsewhere.

## Transaction reports · S5-US11

The listing owner opens **Mark completed** and submits `TransactionReportForm`. Sale listings collect USD proceeds and optional charitable details. Free-item donations require no monetary input. Submission date is server-stamped. The seller supplies the transaction date, with today as the default. The backend derives the seller, organization, source and transaction type from the listing. A failed request leaves the form open for retry.

Amounts use integer cents, up to $999,999.99 per transaction. A positive sale amount is required for sales. Contributions require a charity name and cannot exceed proceeds. The Terms of Service encourage charity. The app has no managed charity directory or payment verification, so names and contributions are self-reported. Pledges are recorded separately from contributions reported as donated.

The existing close callable writes the report, closes the listing and increments one aggregate document in a transaction. Duplicate completion cannot add to totals. Withdrawal remains separate. Completed historical listings keep their existing status and contribute no invented figures.

`MarketplaceImpact` subscribes to one aggregate on each displayed organization. It renders loading, empty and error states and displays sales, free donations, proceeds and reported contributions. It receives no private seller details or notes.

## Firestore paths and access

In the table, `{org}` stands for `organizations/{orgId}`.

| Path | Contents and access |
|---|---|
| `{org}/posts/{postId}/interests/{uid}` | Server timestamp and source creation timestamp. Self-only document operations for active members, no client listing. A recreated post ID has a different generation. |
| `marketplace_interest_jobs/{listingPathHash}` | Admin-only job with organization, source generation, post ID, queue time and paging cursor. Removed when drained. |
| `users/{uid}/notifications/marketplace-interest-{listingPathHash}` | Standard private unread notification with organization, source and listing IDs. |
| `{org}/marketplace_reports/{listingId}` | Private report with server-derived identity, transaction type/date, USD sale and contribution cents, charity name, status, notes and creation timestamp. |
| `{org}/marketplace_stats/impact` | Counts of sold and donated items, reported proceeds and contributed cents. Active members get this document. The backend writes it. |

Firestore and Storage membership checks cover active temporary suspensions. Storage paths and per-file restrictions stay compatible. The trusted callable enforces the per-post count. Queries use existing single-field and document-ID indexes. No new dependency, environment variable, composite index or migration is required.

## Local verification

From the frontend root, with the corresponding backend branch checked out and its locked Functions dependencies installed:

```sh
npm run build
npm run lint
npm test
POST_FUNCTIONS_ROOT=/absolute/path/to/backend node scripts/test-post-media.mjs
POST_FUNCTIONS_ROOT=/absolute/path/to/backend node scripts/test-post-media.mjs --all-browser
```

The combined runner starts local Auth, Firestore, Storage and Functions for `demo-lost-n-found`. Its browser scenario uses two test users, plays a generated WebM, refreshes interest, ages only an emulator fixture, follows the notification, and retries completion after losing a committed response. The backend marketplace suite uses a separate project. Run the two emulator stacks sequentially because backend Auth and frontend Storage both use port 9199.

## Team integration

Review changes together in the post card, modal, notification type/rendering, marketplace callable wrappers, organization info and rules. Reconcile current deployment rules with the Sprint 5 additions before releasing. Parallel moderation, suspension, organization settings or messaging work may touch these files.

## Verification on the feature branches

| Check | Result |
|---|---|
| Frontend TypeScript and production build | `npm run build` passed. Commit `5130859` removed one unused type import and one unused validation result that blocked the untouched main build. The form continues validating on blur and submit. |
| Frontend lint | Six existing errors and two warnings remain. The original main baseline had eight errors and two warnings. |
| Frontend automated and Firestore tests | 49 of 51 passed. The same two messaging tests failed on main because their Node environment imports browser-only Vite Firebase configuration. |
| Storage and upload integration | All four Storage-rule cases passed. The real callable tests covered single, mixed and video-only bundles, partial rejection, ownership, signature validation, retry and cleanup. |
| Chromium regression suite | 21 of 27 passed. The six failures reproduced with the same assertions on clean snapshots of frontend `e37ae64` and backend `78aed75`. Three target the old “Profile settings” menu entry. The others expect a different profile heading, date label or Discover layout. |
| Two-user browser scenario | Passed with real emulator uploads, mobile-sized WebM playback, persisted interest, transfer, notification navigation, sale completion, lost-response retry and live aggregate display. |
| Backend | Lint passed, as did two trigger tests, ten marketplace tests, the marketplace and location callable flows, and three moderator-notification tests. |

Validation used local demo projects and Chromium, including mobile-sized views. Production and physical-device playback were outside this run. Claude Code was present and required login, so it contributed no code or review.
