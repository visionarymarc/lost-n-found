# Sprint 4 post media — steps 1–3

Implemented: optional local image selection/preview, shared media types, a resumable
Storage upload helper, and staging upload rules. One JPG/PNG/WebP image up to 5 MiB
is accepted by the picker. Video is reserved in the type but not enabled.

The form does not call the upload helper yet. A selected preview blocks submission
with an explanation; remove it to create a text-only post. No files upload simply
by selecting them. Existing `item_images: []` writes remain unchanged.

`uploadPostImage(storage, { organizationId, userId, postId, mediaId, file, onProgress })`
returns metadata with a Storage path, never a public download URL. Generate a media
ID once per selection. Successful uploads must be reused if the later post save
needs a retry; overwriting an existing object is intentionally forbidden.

Storage rules allow active, non-banned members to create files only in their own
organization/user path, before the post exists. Only the owner can read staging
objects. Client updates, deletion and listing are denied. Rules check declared MIME
type and byte size, not file signatures. Final backend validation, one-attachment
enforcement, member viewing access and orphan cleanup remain steps 4–7.

Future posts may include `item_media`; readers should use `post.item_media ?? []`.
No new Firestore reads/writes were added to this feature. Existing post services
still use Firestore until the planned Cloud Functions migration.

## Local validation

```sh
npm run build
npm run lint
npx firebase emulators:exec --project demo-lost-n-found --only firestore,storage "node --test tests/post-media.storage.mjs"
npx firebase emulators:exec --project demo-lost-n-found --only auth,firestore "npm run seed:emulators && npx playwright test tests/browser/post-media.spec.ts"
```

For interactive testing start the Storage emulator alongside Auth/Firestore/Functions
(`--only auth,firestore,functions,storage`). The demo Vite runner uses a demo bucket;
normal development requires `VITE_FIREBASE_STORAGE_BUCKET`. Nothing is deployed by
these changes. Before deployment, reconcile these rules with any existing bucket
rules and enable the Storage-to-Firestore rules permission when Firebase requests it.
