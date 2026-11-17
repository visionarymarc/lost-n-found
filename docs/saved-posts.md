# S4-US05 — Saved Posts / Bookmarks

As an organization member, I want to save lost or found posts so that I can easily revisit possible matches and contact the author when I’m ready.

Matching feature: Users can save and unsave posts from Discover or the item details page and view them in a private Saved Posts page that persists across sessions.

## Behavior

- **Save post / Saved** appears on the shared post card in Discover, details, and Saved Posts.
- `/saved-posts` requires sign-in and is accessible from the sidebar and mobile dock.
- Bookmarks are ordered by their original save date, newest first, and synchronize across tabs. Repeated saves do not create duplicates or change the date.
- Saving and removing show pending/error states. The saved list changes after the server acknowledges a write.
- Each account has its own saved list. Signing out clears that account's bookmark state from the UI.
- The page renders 12 saved posts initially, with **Load more saved posts** for the rest. Lightweight bookmark references are subscribed together; source post and membership listeners are attached only for displayed entries.
- Source updates, including resolution, appear live. Removed posts and revoked/inactive/banned memberships show **Post unavailable**, with an option to remove the bookmark. Temporary read failures offer retry.
- The existing post detail, resolution, marketplace-link, and chat controls are reused.

## Data and rules

`users/{uid}/saved_posts/{bookmarkId}` contains only `organization_id`, `post_id`, and server-stamped `saved_at`. Titles, descriptions, images, and author information are never copied into bookmarks. The client derives a deterministic ID from the encoded community and post IDs and uses a transaction for idempotent saves.

Only the owner can read or delete a bookmark. Creation requires active, non-banned membership and an existing source post. Client updates and extra fields are denied. Unsave remains possible after the source post is deleted or community access is revoked.

The new rule block is in `firestore.rules`. Before a live release, merge **only the saved-posts block** into the current production rules and validate it there. The repository's root rules and the recorded production snapshot already differ; do not overwrite live rules wholesale. The block uses the existing `text` and `postMember` helpers. No additional composite index or Cloud Function is required. This feature does not deploy rules or alter the production snapshot.

## Local preview and checks

Start the local Auth/Firestore emulators and demo frontend using the existing launch guide. Demo users are `alice@example.test` and `bob@example.test`, both with password `LocalDemo123!`. Visit `http://localhost:5174`. Local emulator data lasts until the emulators stop; live Firestore bookmarks persist across sign-ins and devices.

With the emulators and demo server already running:

```bash
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx --test tests/saved-posts.test.ts
PLAYWRIGHT_REUSE_SERVER=true npx playwright test tests/browser/saved-posts.spec.ts
npm run build
```

The rules/service tests cover persistence, duplicate saves, community ID separation, account isolation, forbidden writes, membership restrictions, invalid records, and removal after access loss/deletion. Browser tests cover Discover/detail actions, tab synchronization, sign-out/sign-in persistence, account switching, live resolution/deletion/access changes, desktop/mobile layouts, and failed saves. They use separate local test accounts.

## Existing integration limits

The checked-in chat service sends identity fields that the root chat-creation rules reject. The bookmark browser test verifies navigation to an existing conversation using a fixture; it does not claim new chat creation works with the current local rules. This mismatch predates Saved Posts and needs a separate chat/rules fix. Existing repository-wide lint errors also predate this feature.

Validation against base commit `066a808`: the build, six saved-posts rules/service tests, six saved-posts browser tests, and lint for the new feature files pass. The full backend suite reports 43 passes and three failures; unchanged `main` reproduces the same three failures (37 passes out of 40). Repository-wide lint reports six errors and one warning, also reproduced from the unchanged files on `main`.
