# Community experience and launch notes

The application now has a complete navigation path from the public landing page to a personal profile, community feed, item details, and a dedicated chats inbox. These changes are local source changes; they do not deploy or modify the live Firebase project.

## Implemented

- Responsive landing, login, discovery, profile, chats, community contacts, and help pages, with desktop and mobile navigation.
- `/profile`: a standalone page with one Edit profile button for name, bio, school, workplace, location, profile picture, banner image, and ambient website lighting. The editor previews image changes and the site background color before saving; Cancel confirms before discarding edits. A realtime profile subscription keeps saved details and the header avatar current across tabs and reloads. Statistics use aggregate queries. Their buttons filter an inline personal feed by all, active, or resolved posts, or show the user’s communities. The default view shows the user’s own posts across active memberships, with server-side status filtering and pagination.
- Organization administrators can upload, preview, replace, or remove a logo from Organization Management → Organization photo. JPG, PNG, and WebP files up to 5 MB are fitted without cropping into a transparent 320×320 image, then stored in the organization’s `logoURL` field with a 160,000-character limit. Members see the logo in community cards, profile communities, search results, and the management picker. Local and production rules validate the image and require active administrator access; organization photos do not require a Storage bucket.
- The public landing page includes an interactive example board with Lost/Found filters, finite entrance animations, and reduced-motion support. Example listings are labeled and do not expose private community posts.
- `/account`: a separate account-security page for email verification and password resets, reached from the user menu. Logout remains in that menu.
- Profile and banner images accept JPG, PNG, and WebP up to 5 MB. They are center-cropped in the browser to 320×320 and 1440×400 respectively, with bounded encoded sizes of 160,000 and 480,000 characters. Originals and metadata are not uploaded. These images use Firestore, so no Storage bucket is needed for profile customization. Only the name and avatar are shared; the banner, website lighting color, and other details remain private. Color presets and a custom picker preview lighting on backgrounds, surfaces, navigation, and highlights across the site in both themes; uploaded banners retain their original colors. Existing profiles receive defaults for the optional `bannerURL` and `ambientColor` fields. Both the local rules and the production rules reference include owner-only validation for these fields; production rules must be deployed separately before live use. The profile’s status-filtered feed also needs the `author_id` / `resolved` / `creation_date` index in `firestore.indexes.json`; `logoURL` is excluded from indexing.
- `/loggedin`: real organization posts with author/type/category/status/community filters, search within loaded posts, pagination, and refresh. Choose “My posts” or open `/loggedin?author=me` for personal post history. The wider layout keeps navigation near the window edge and places lost/found posting actions in the main banner, without repeated header/sidebar promotions or shortcut cards.
- `/items/:organizationId/:postId`: shareable, membership-protected item details. Authors can mark posts resolved or reopen them. Other members can start a conversation about an active post.
- `/messages` and `/messages/:conversationId`: participant-only, realtime conversations with retained history, earlier-message loading, per-conversation drafts during send retries, and idempotent message creation. Starting the same item conversation reopens it instead of creating a duplicate. Drafts are not retained after leaving the conversation or reloading.
- Password-reset and verification email actions, password visibility, login return destinations, a 404 page, offline notice, page-error fallback, and accessible form/dialog states.
- Lazy-loaded pages and separate Firebase bundles. Firebase Hosting configuration supports SPA routes, immutable hashed assets, and basic security headers.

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

## Header search and appearance

The header includes a persistent light/night switch (between notifications and the user menu). It follows the system appearance until a choice is saved in this browser. Search supports shared user names and your active organizations and item posts, with category filters and links to matching records. Private profile fields and organizations outside your memberships are not searchable.

Search reads the shared `public_profiles` directory in pages of at most 100 and all permitted post pages, then matches names and item text in the browser. This suits the current campus-sized dataset; a larger directory should use a dedicated search index. The updated Firestore rules must be deployed with the app to enable signed-in directory searches; private profiles remain owner-only.

## Interface and motion

- Motion for React (`motion/react`, formerly Framer Motion) animates page entrances, feed cards, navigation indicators, menus, and dialogs. Feed filtering updates immediately, without measuring and animating the layout of every card or retaining outgoing cards during an exit animation.
- Wheel and touch scrolling use the browser's native scrolling. Chats and dialogs contain scrolling, route navigation resets scroll position, and section links account for the sticky header. Lenis was removed to avoid wheel interception and a continuous animation loop on every route.
- React Bits GradientText and SpotlightCard are installed as source in `src/components/react-bits`, with the upstream license, pinned source revision, and local adaptation notes. The heading gradient is static by default to avoid continuous repainting. Spotlight effects respond to interaction and respect reduced motion.
- The system reduced-motion setting is respected at startup and when changed while the app is open. Both themes and the mobile navigation dock use the same design tokens. Ctrl/Command + K focuses header search, except while a dialog is open.
- Browser coverage includes scrolling, section links, keyboard search, dialog scroll containment, mobile navigation, and reduced-motion changes in addition to the existing account and community workflows.

Local Chromium profiling of production builds at 1440×1000 (three runs, after entrance animations settled) recorded 240–242 animation-frame callbacks and 120–121 gradient updates per two idle seconds before these changes, versus zero afterward. A 600px wheel input reached 600px by the 100ms sample with native scrolling; previously it reached about 341px at 100ms and 585px at 500ms. These measurements cover rendering and scrolling, not network or Firebase latency. The browser suite checks that idle animation work stops and wheel events remain native.

The HTML establishes CSS layer order before stylesheets load, including Tailwind's properties layer. This keeps the production build's extracted route styles from placing component styles below the base reset.
