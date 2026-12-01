# Sprint 4 post media

## Implementation

The form accepts one optional JPG/PNG/WebP image (5 MiB) or MP4/WebM video
(25 MiB). Selection creates only a local preview; replacing/removing/unmounting
releases the preview URL. Videos use native controls and do not autoplay.

On submit, uploadPostMedia uploads to Firebase Storage, reports progress, retrieves
its download URL, then passes the post and attachment to Jose's createPost callable.
The post is written only after the function validates the upload. The function
stores canonical download URLs and Storage paths in item_media, and image URLs in
item_images for compatibility. PostCard and the detail page display the saved media;
older text-only posts continue to work. No video transcoding is included.

Downloads use shareable token URLs, as agreed with Jose. Anyone with the URL can
view the media, even though post discovery and direct SDK reads are restricted.

The form reuses its upload and post ID on retry. Once a save has been attempted,
fields stay fixed until confirmation (or a definitive validation/authorization
rejection), preventing an uncertain response from silently changing a saved post.
The backend validates an identical submission hash before accepting a retry.
An interrupted upload can be recovered from its stable media ID. The backend's
daily cleanup removes old unreferenced uploads using transaction locks to avoid
racing a saved post.

Organization lookup, post reads, counts, pagination, and resolution use main's
existing direct Firestore approach and security rules. Only post creation calls
`createPost`; media cleanup runs on its backend schedule. The frontend does not
require listPostOrganizations, listPosts, getPost, getPostCounts, or setPostResolved
to be deployed. Existing unrelated features retain their own backend dependencies.

## Jose's branches

Frontend origin/cleanup-2 was merged, including his createPost callable wrapper and
its existing moderator-notification changes. Backend origin/writedb was merged
into a branch based on current origin/main. The callable name, organizationUid,
postId, input fields and string return value remain compatible. The backend also
includes existing fix c2cafab for the marketplace created-event handler.

Backend work is on codex/s4-post-media. Its original main checkout had an unfinished
Git revert, so implementation was isolated in a managed worktree without altering
that operation. Merge/deploy both feature branches together.

## Configuration and deployment

Production VITE_FIREBASE_STORAGE_BUCKET and backend POST_MEDIA_BUCKET should both
be lostnfound-website.firebasestorage.app. The demo uses
 demo-lost-n-found.appspot.com with local emulators.

Deploy backend callables first, then coordinate the frontend and Firestore rule
changes: the rules deny direct post creation/deletion and permit author-only resolved-status updates. Storage rules allow active members
to create appropriately sized uploads in their own paths before a post exists;
updates/deletes/listing are denied. Rules need cross-service Firestore permissions.
Review and reconcile production rules rather than replacing unrelated team changes.
Nothing is automatically deployed by this branch.

## Validation

```sh
npm run build
npm run lint
npm test
POST_FUNCTIONS_ROOT=/absolute/path/to/backend-checkout node scripts/test-post-media.mjs
```

The combined runner starts local demo Auth/Firestore/Functions/Storage emulators.
It checks real backend authorization, canonical URLs, file signatures, idempotency,
pagination, video metadata and cleanup; four Storage rule cases; and browser
selection plus upload/save/refresh/retry behavior. The backend has separate lint
and marketplace trigger regression tests. Full frontend lint has existing errors
in existing/merged AppHeader, ProfileProvider, useOrganizationFeed, LoggedIn and
OrganizationInfo files; changed frontend files pass targeted lint. The broader Firestore regression
suite passes 38 of 39 tests: the existing messages service writes messenger/poster
identity fields that the conversation rules' hasOnly list rejects. This unrelated
chat schema mismatch is not changed here; post media integration tests pass separately.
