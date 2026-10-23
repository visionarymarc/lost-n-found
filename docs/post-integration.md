# Text-only post integration

The form at `/report/new` now uses post terminology. The existing URL remains valid.

## Supported now

- Reuse the shared organization service for both the selector and organization-info page.
- Discover the signed-in user's `organization_members` records by `user_id`.
- Offer only memberships with `active: true` and without `banned: true`.
- Display the parent organization's `organization_name` and retain its document ID as the selection.
- Create `organizations/{organizationId}/posts/{postId}`.
- Store `author_id` from Firebase Auth, server-generated `creation_date`, and `resolved: false`.
- Map title, description, and category to `post_title`, `post_body`, and `item_category`.
- Store `item_images: []` until image uploads are implemented.
- Preserve existing form data in proposed additions: `item_type`, `item_location`, and `occurred_at` (local calendar date converted to a timestamp).
- Disable submission during saving and after success. Use a stable document ID across retries to avoid duplicate documents within the same organization.

## Required before live use

The local rules and index changes must be reviewed against the team's latest backend and deployed separately. This task does not deploy them. Current production rules may reject organization discovery or post creation until aligned. The selector handles this as a load error and disables submission.

Organizations and memberships must already be provisioned by the trusted backend using the schema above. This form does not create memberships, migrate legacy `items`, or expose all organizations to nonmembers. No eligible memberships produces an empty-state message.

The PDF is a design proposal. Confirm the three added item fields with the team. Expiration policy and denormalized author names/profile images remain deferred; do not invent an expiration date or duplicate profile data without a defined synchronization policy. The current rules accept only the implemented subset and must evolve when those fields are added.

The existing sample community feed is unchanged and does not display newly saved posts. Editing, resolving, uploading images, moderation reports, and feed integration are separate work. Existing item/claim services and rules are retained for compatibility.

## Validation

Run `npm run build`, `npm run lint`, and `npm test`. Tests use the demo Firestore emulator and cover membership discovery, post creation, identity spoofing, inactive/banned/nonmember access, invalid payloads, and legacy item behavior.
