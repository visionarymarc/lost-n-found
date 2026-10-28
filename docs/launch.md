# Community experience and launch notes

The application now has a complete navigation path from the public landing page to a personal profile, community feed, item details, and a dedicated chats inbox. These changes are local source changes; they do not deploy or modify the live Firebase project.

## Implemented

- Responsive landing, login, discovery, profile, chats, community contacts, and help pages, with desktop and mobile navigation.
- `/profile`: display name, photo upload/removal, biography, school, workplace, location, accurate post counts, and paginated personal posts. Changes survive reloads.
- Photos accept JPG, PNG, and WebP up to 5 MB, are center-cropped to 320×320 in the browser, and saved as bounded avatar data in Firestore. Originals and their metadata are not uploaded. No Storage bucket is needed for profile photos.
- `/loggedin`: real organization posts with type/category/status/community filters, search within loaded posts, pagination, and refresh. It no longer displays hard-coded sample posts.
- `/items/:organizationId/:postId`: shareable, membership-protected item details. Authors can mark posts resolved or reopen them. Other members can start a conversation about an active post.
- `/messages` and `/messages/:conversationId`: participant-only, realtime conversations with retained history, earlier-message loading, per-conversation drafts during send retries, and idempotent message creation. Starting the same item conversation reopens it instead of creating a duplicate. Drafts are not retained after leaving the conversation or reloading.
- Password-reset and verification email actions, password visibility, login return destinations, a 404 page, offline notice, page-error fallback, and accessible form/dialog states.
- Lazy-loaded pages and separate Firebase bundles. Firebase Hosting configuration supports SPA routes, immutable hashed assets, and basic security headers.
- `/games`: The Library After Hours, a standalone 3D library mission. Explore in first person with WASD/arrows and Shift to sprint. Click Enter or the canvas to capture/hide the mouse and use unrestricted mouse-look; Escape releases the mouse and pauses. Touch devices retain drag-to-look and movement buttons. Press E to collect/report, I for the satchel, and H for hints. High graphics includes ambient occlusion, textured book bindings, wood grain/bump maps, fabric detail, and warm lighting. Find all 10 distinct belongings and report them at the main desk to complete the mission. Includes touch controls, a map with optional hints, inventory, pause/resume, fullscreen, high/balanced graphics, optional collection sounds, and a best completion time saved in this browser. The Three.js scene and its materials/models are generated locally; no third-party game assets or external game services are needed. WebGL2 and graphics acceleration are required. In-progress missions reset when leaving/reloading the page; the game does not write to Firebase.

## Local preview

Use Node 24 (see `.nvmrc`) and Java 21+. Install with `npm ci` from the repository root.

Run these in separate terminals, in order:

```bash
npm run emulators
```

```bash
npm run seed:emulators
npm run dev:demo
```

Open `http://localhost:5174`. The demo script overrides process environment variables without modifying an existing `.env`. It uses only `demo-lost-n-found` and localhost emulators.

| Local account | Password |
| --- | --- |
| `alice@example.test` | `LocalDemo123!` |
| `bob@example.test` | `LocalDemo123!` |

Use separate browser profiles or an incognito window to try a conversation between the two accounts. Alice can message Bob about the demo headphones from Discover. The seed command also creates sample profiles and four actual emulator posts. Reseeding overwrites those demo profiles and posts; it does not erase unrelated local posts. Emulator data is temporary and is lost when the emulators stop. The demo banner distinguishes this environment from the live project.

`npm --workspace lostnfound-website run dev` continues to use the existing environment file and normally runs on port 5173. Demo credentials do not grant access to the live project.

## Data and access

| Collection | Access and purpose |
| --- | --- |
| `users/{uid}` | Legacy account data; the new local rules allow only the owner to fetch it. Clients cannot alter account/admin fields or list the user directory. |
| `profiles/{uid}` | Owner-only profile details. Strict field, type, length, timestamp, and avatar validation. |
| `public_profiles/{uid}` | Display name and photo only; authenticated users may fetch a known ID. Directory listing and other users' writes are denied. |
| `organizations/{orgId}/posts/{postId}` | Active, non-banned members can read/create. Only the author can change the `resolved` boolean; all other fields remain immutable. |
| `user_messages/{id}` | Only the sender and recipient can read a conversation. New conversations require active members of the same organization and a matching unresolved post authored by the recipient. Participant IDs and conversation metadata cannot be changed. |
| `user_messages/{id}/messages/{messageId}` | Participants can read and create validated messages under their own UID. Editing, deleting, and impersonating another sender are denied. |

The private and public portions of profile updates are committed together. Avatar fields have indexing disabled. Existing accounts acquire a public name/photo when they save a profile; until then they appear as “Community member” to other users. This avoids exposing private legacy user documents or denormalizing profile details into posts.

Post history/counts include only organizations where the current account has active, non-banned membership. School/workplace text does not grant membership. Existing conversations remain accessible to their two participants after the related post is resolved or membership changes, preserving recovery coordination and history.

## Checks

Stop any manually running demo emulators and the port-5174 server before these commands; the test runners manage their own services. Backend and browser tests both use emulator ports, so run them sequentially.

```bash
npm run build
npm run lint
npm run test:games
npm test
npx playwright install chromium  # first setup only
npm run test:browser
npm audit --omit=dev
```

Backend tests cover existing reports/claims plus profile isolation and validation, post pagination/counts/author permissions, private conversations, immutable participants, message validation, sender spoofing, and retry idempotency. Browser tests exercise guest redirects, desktop/mobile layouts, profile/photo persistence, invalid uploads, cancelled edits, post creation/resolution, two-account realtime messaging, and no-membership/denied-access states. Failure traces and screenshots go to ignored `test-results/`.

The gRPC override upgrades Firebase's pinned Node transport within the same major version to address the advisories identified by `npm audit`; it is covered by emulator integration tests. Review it when updating Firebase upstream. The production dependency audit currently reports zero vulnerabilities. The full audit still reports advisories in development tooling; those are separate from the browser runtime and should be reviewed during toolchain maintenance.

## Before live launch

1. Compare and merge `firestore.rules` with the team's actual deployed rules before deploying. The repository previously did not include rules for user documents or messaging. Deploying an incomplete ruleset could affect other team features; do not assume the local file contains every live rule.
2. Deploy the reviewed profile, public-profile, conversation, message, and post-update rules and indexes from `firestore.indexes.json`. Wait for indexes to become ready. Until this is done, the live app may show access/load errors for the new features.
3. Verify the existing `registerUser` and `registerOrganization` callable Cloud Functions in the real project. Their implementations are not in this repository and are not emulated by the demo. This update preserves those integrations rather than inventing local membership/admin privileges.
4. Confirm Email/Password Auth is enabled, the hosting domain is authorized, email templates/reset links work, and organization memberships are provisioned by the trusted backend. Profile text does not perform onboarding.
5. Build with the intended live Firebase `.env` values and `VITE_FIREBASE_USE_EMULATORS=false`. Preview the build and test signup, login, membership, profile persistence, item discovery, and a two-account conversation against a staging project before publishing.
6. Publish the reviewed build to the chosen hosting environment. `firebase.json` contains Firebase Hosting setup, but no deployment has been performed by this change. For another host, configure SPA fallback to `index.html`.

No payments, marketplace, push/email message notifications, read receipts, item-photo attachments, moderation console, or self-service membership approval are claimed by this update. Profiles support photos; posts remain text-only. Operational monitoring, backup/retention policy, abuse controls, and the existing server functions still need the project team's launch review.
