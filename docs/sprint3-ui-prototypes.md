# Sprint 3 UI prototypes

## Branch and scope

- Branch: `feature/sprint3-ui-prototypes`.
- Based on committed `feature/s2-us02-lost-found-reports` at `1c18fae`.
- This branch therefore depends on the unmerged S2-US02 work, including its submission UI. It is not based directly on `main`.
- The working tree was clean before branch creation. No existing work was discarded.
- Nothing was committed, pushed, merged, or submitted as a pull request.
- The only existing source file changed by this task is `lostnfound-website/src/App.tsx`, which registers eight new preview routes. Existing route definitions and production navigation remain unchanged.
- No dependencies, Firebase configuration, services, authentication, database rules, indexes, functions, or production pages were changed.

## Running the demo

From the repository root, run `npm run dev --workspace lostnfound-website` and open `/preview` on the local Vite server. The normal application's local environment configuration is still needed because its existing entry point initializes Firebase. The preview components themselves do not import or call Firebase, production services, authentication hooks, or storage APIs.

All pages display **UI Preview / Mock Data**. Interactions use component-local React state and reset on leaving a page or reloading. No real claims, messages, membership changes, moderation, donations, password changes, payments, or ownership transfers occur. State is deliberately not synchronized between separate prototype pages.

## Routes and page files

All page files below are in `lostnfound-website/src/pages/Preview/`.

| Route | File | Interactive behavior |
| --- | --- | --- |
| `/preview` | `PreviewGallery.tsx` | Seven feature cards grouped into three categories; navigation to every prototype |
| `/preview/my-posts` | `MyPostsPreview.tsx` | All/Lost/Found and status filters, edit/save/cancel, resolve, archive/reopen, empty-state toggle |
| `/preview/post-details` | `PostDetailsPreview.tsx` | Sample selector, linked post IDs, lost/found information, claim and contact dialogs, closed-report state |
| `/preview/explore` | `ExplorePreview.tsx` | Search, type/category/status filters, newest/oldest sorting, reset and no-results state |
| `/preview/organizations` | `OrganizationsPreview.tsx` | Search, memberships, public join, restricted access request/cancellation, no-memberships example |
| `/preview/admin` | `AdminPreview.tsx` | Member approval/rejection/removal, moderation approval/rejection, queue empty state, editable organization settings |
| `/preview/marketplace` | `MarketplacePreview.tsx` | Search, source/category filters, details, interest feedback, donation form adding a local listing |
| `/preview/profile` | `ProfilePreview.tsx` | Profile edit/save/cancel, avatar placeholder choices, mock password validation, notification preferences, new-account state |

## Shared files and components

- `components/PreviewUI.tsx`: `PreviewLayout`, `Badge`, `EmptyState`, `ItemArt`, `PostCard`, `FilterTabs`, `Select`, `Search`, `Notice`, `Stats`, `Modal`, and `MessageDialog`.
- `data/mockData.ts`: typed fictional posts, organizations, listings, feature definitions, categories, and date formatting.
- `preview.css`: preview-specific, class-scoped styles and responsive breakpoints; existing theme variables supply the palette and fonts.
- Reuses existing global `Card`, `FormField`, and `Logo`, plus the existing `FeedIcon` component without changing them.
- This document is also new: `docs/sprint3-ui-prototypes.md`.

## Validation completed

- `npm run build`: passed (TypeScript and Vite). Vite reports a non-failing JavaScript chunk-size warning; the application bundle is approximately 975 kB before gzip.
- `npm run lint`: passed without errors or warnings.
- `git diff --check`: passed.
- All eight preview routes rendered in the browser.
- All seven gallery links and all seven return-to-gallery links exercised at desktop and mobile widths.
- Layout checks at 1440px and 390px: no page-level horizontal overflow. Gallery, profile, and admin screenshots visually reviewed. The member table scrolls horizontally within its labeled, keyboard-focusable region on mobile.
- Browser interaction checks: report filtering, editing, resolving, archiving, and empty state; claim submission and contact feedback; lost-post claim exclusion; search/no-results, combined category/status filtering and sorting; public join and restricted request; member approval/removal, moderation approval/rejection and cleared queue; settings save; marketplace filtering/details/interest/donation/search; profile save/cancel, avatar choice, notification save, mismatched and matching mock password values, and new-account state.
- Dialog keyboard checks: Tab and Shift+Tab cycle within dialogs; Escape closes them; focus returns to the initiating control (or the main region if that control was removed). Blank/padding-only claim messages are rejected with field validation.
- Browser console: no errors or warnings observed during preview checks.
- Production smoke checks while signed out: `/`, `/org-signup`, `/signup`, and `/login` rendered; `/loggedin`, `/info`, and `/report/new` retained their redirects to `/login`. No real login, submission, or backend write was performed.

## Intentional limitations

- Mock data is local to each mounted page and is not persisted or shared across routes.
- Item images are accessible illustration placeholders. Change Photo selects an avatar style; actual file uploads are not implemented.
- Admin access and membership restrictions are visual demonstrations, not authorization controls.
- Password values are fictional form inputs used only for UI validation and are never stored or transmitted.
- Validation used the available desktop browser at simulated desktop/mobile widths, not a physical mobile device or a full cross-browser/accessibility audit.
- Authenticated production flows and backend operations were not exercised, as they are outside this frontend-only task.
