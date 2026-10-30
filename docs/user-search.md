# User search

The header searches shared names, including partial and accent-insensitive names. Results link to the person's posts in communities the viewer can access. A failed community query no longer hides successful people results.

Previously, an account only appeared after its owner saved a profile. The new `user-directory` Functions codebase watches `users/{uid}`, which the existing registration backend creates. It publishes only the first/last name, an empty photo, and an update timestamp to `public_profiles`. Existing custom names/photos are preserved. Deleted account records remove the directory entry; retried events read current database state. Private user documents remain inaccessible to other users.

This codebase is independent of `josedherna/lostnfound-cloudfunctions`. It does not modify registration, matching, membership, or role-management functions. Repository/PR/branch review found the prior search implementation on `revolutionary-branch`, with no competing teammate user-search implementation at the time of this change.

## Local verification

Use Node 24 and Java 21+, then run `npm ci`, `npm test`, `npm run test:directory`, `npm run test:browser`, `npm run build`, and `npm run lint`. Run emulator tests sequentially because they share ports. `npm run emulators` now includes the directory trigger.

## After review, enable in the shared Firebase project

1. Review/deploy this repository's Firestore rules and indexes with the backend owner, especially authenticated, bounded reads of `public_profiles`. Keep the existing private `users` rules.
2. Deploy only the new codebase with `npx firebase deploy --only functions:user-directory --project YOUR_PROJECT_ID`. Firebase's [codebase isolation](https://firebase.google.com/docs/functions/organize-functions#organize_functions_in_codebases) keeps this deployment separate from the other repository's default codebase.
3. Populate existing accounts using an authorized local environment with Application Default Credentials: `npm run directory:backfill -- --project YOUR_PROJECT_ID` counts accounts without writes; append `--write` to create missing entries. It processes 100 accounts per page, preserves existing profiles, and is safe to rerun. Never put Admin credentials in frontend environment variables.
4. Verify a new account becomes searchable without editing its profile, an existing account appears after migration, and other users cannot read its email/private record. The frontend's Firebase project must be the same project used for deployment.

Cloud deployment and the production migration require project access and are intentionally separate from a GitHub merge. No live accounts or production data were changed during development.
