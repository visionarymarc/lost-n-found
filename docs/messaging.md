# Messaging migration review

Branch: s4-post-media-backend. Pair with frontend s4us00-addmediatoposts.
Jose's origin/writedb chat creation and identity fixes were merged first; the
existing createItemChat name, request and deterministic conversation IDs remain.

## Functions

- createItemChat({organizationUid, postId}) returns {conversationId}. A transaction
  verifies the post, both active/non-banned memberships, and server-owned identity
  records before creating a chat. Existing participants can reopen their existing
  conversation after resolution. New chats cannot target resolved/transferred posts.
- listConversations({limit?, cursor?}) returns {conversations, cursor}. Both sender
  and recipient inboxes are combined server-side. Only the authenticated user's
  conversations are returned; cursors must also belong to that user.
- getConversation({conversationId}) returns whitelisted conversation fields.
- listChatMessages({conversationId, limit?, cursor?}) returns newest-first
  {messages, cursor}. Both list endpoints accept at most 50 records per page and
  use timestamp plus document-ID ordering so tied timestamps paginate correctly.
- sendChatMessage({conversationId, messageId, text}) verifies participation and
  writes the authenticated sender and server timestamp. Text is trimmed and must
  contain 1–5,000 characters. Same ID/sender/text is an idempotent retry; changed
  content or another sender is rejected. Browser identity/timestamps are ignored.

Existing item and marketplace chats retain their documents and IDs. There is no
migration/backfill. Existing participants retain access after an item is resolved
or membership changes, matching the previous participant-based conversation policy.
New conversations still require both active memberships. Private user fields such
as email are never returned. Message editing/deletion is not introduced.

## Frontend and rules

No messaging Firestore reads/writes remain in the frontend. Visible threads poll
callables every 3 seconds, inboxes every 15 seconds; sending refreshes immediately.
Hidden tabs pause, navigation unsubscribes, overlapping polls are avoided, and
late responses are ignored. Older pages remain available through Load earlier/
Load older buttons. This is near-real-time polling, not a persistent socket stream.
Uncertain sends keep the draft and message ID fixed until retry succeeds to avoid
accidental duplicates. Changing signed-in accounts remounts and clears chat state.

Frontend Firestore rules deny all direct conversation/message reads and writes;
functions use the Admin SDK and therefore enforce authorization themselves.

## Review and release

Nothing is pushed or deployed by this work. Review both branches before pushing.
Deploy createItemChat, listConversations, getConversation, listChatMessages and
sendChatMessage from this branch before switching the frontend. Coordinate the
frontend release and its Firestore rules; older cached clients that use direct
Firestore messaging will need to refresh. Keep the existing marketplace callable.
The frontend's existing messenger_id/created_at and poster_id/created_at indexes
support the inbox queries; include its firestore.indexes.json in deployment review.

From the frontend checkout:

```sh
POST_FUNCTIONS_ROOT=/absolute/path/to/backend node scripts/test-post-media.mjs
npm test
npm run build
```

The combined runner covers backend auth/membership, trusted identity, duplicates,
pagination, resolved posts, marketplace conversations, and a real two-browser chat
including a deliberately lost send response. It also reruns media integration and
Storage checks. Backend lint: npm run lint --prefix functions.
