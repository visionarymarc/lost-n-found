# Terms of Service (S5-US07)

This frontend feature requires explicit agreement on UserSignup, OrganizationSignup,
and Marketplace/TransferFoundPost. Signup uses general terms; transfer uses supplemental
marketplace terms. The shared TermsAgreement component reuses Modal, including native
keyboard navigation, Escape, and scrolling. TermsAgreement restores focus on close. Reading or closing
terms never accepts them. Existing field validation and loading states remain in place;
each submit handler also checks acceptance. TransferForm's existing user/org/post key
resets agreement when the transfer target changes.

Acceptance lives only in React state. It is neither a permanent consent record nor
server-enforced authorization. No backend, notification schema, security rules, payment,
or suspension changes are included.

## Shared catalog

`lostnfound-website/src/constants/termsOfService.ts` exports:

- `TermsRule`: readonly id, title, description, and enforceable fields.
- `GENERAL_TOS`: ten general rules, also applicable to administrators/moderators.
- `MARKETPLACE_TOS`: eight supplemental marketplace rules.
- `TOS_VERSION`: initially `1.0`.
- `GENERAL_TOS_ENFORCEMENT` and `MARKETPLACE_TOS_ENFORCEMENT`.
- `getTermsRuleById(id)`: searches both catalogs; returns undefined for unknown IDs.

Keep IDs permanent and never reuse retired IDs. Increment the version for published
wording or policy changes, including enforcement changes (minor for clarifications,
major for substantive obligations). Preserve historical notification snapshots.
MKT-01 is advisory (`enforceable: false`): failure to donate alone is not a violation.
No automatic payouts, donation tracking, or charity registration are implemented.

## Misha: suspension integration

Import from the shared catalog (adjust the relative path for your file):

```ts
import {
  GENERAL_TOS, MARKETPLACE_TOS, TOS_VERSION, getTermsRuleById,
  type TermsRule,
} from '../constants/termsOfService'

const violationOptions: readonly TermsRule[] = [...GENERAL_TOS, ...MARKETPLACE_TOS]
  .filter(rule => rule.enforceable)
// Populate your multi-select from violationOptions:
const options = violationOptions.map(rule => ({
  value: rule.id,
  label: `${rule.id} — ${rule.title}`,
  description: rule.description,
}))
const rule = getTermsRuleById('TOS-01')
const label = rule ? `${rule.id} — ${rule.title}` : 'Policy unavailable'
```

Proposed metadata only; these fields are not added to the existing notification schema:

```ts
const selectedIds = ['TOS-01', 'TOS-02']
const selectedRules = selectedIds.map(id => {
  const rule = getTermsRuleById(id)
  if (!rule?.enforceable) throw new Error(`Invalid violation: ${id}`)
  return rule
})
const metadata = {
  violation_ids: selectedIds,
  policy_version: TOS_VERSION,
  reason: 'Repeated submission of duplicate and misleading posts.',
  // Persist this snapshot when issuing the suspension, alongside its version.
  violation_snapshot: selectedRules.map(({ id, title, description }) => ({
    id, title, description,
  })),
}
const violationLines = metadata.violation_snapshot
  .map(rule => `${rule.id} — ${rule.title}`)
  .join('\n')
```

Suggested title: “Your organization membership has been suspended.” Display the
actual duration, selected violation lines, and optional additional reason in the message.
For example: “Your membership has been suspended for 72 hours due to the following
Terms of Service violations:” followed by those lines and the reason. Render as text,
not raw HTML. Misha's implementation owns duration, expiration, organization context,
delivery, and the authorized suspension operation.

Prefer the stored snapshot when rendering historical notifications. For legacy records
without snapshots, only use current catalog wording if the stored version matches;
otherwise show the ID with “Historical policy details unavailable.” Unknown IDs must
not crash rendering or silently become a different violation. Reject unknown/advisory
IDs for new suspension selections. The authorized backend must independently validate
permissions and applicable violation information; frontend filtering is not security.

Misha needs the catalog above and this document; the agreement component and signup
pages are not dependencies of his suspension UI. Prefer merging this reviewed feature
first, then updating his branch from main. If coordination requires earlier access,
after approval share a small catalog/docs-only commit for selective incorporation and
coordinate its later merge to avoid duplicate edits. Do not copy policy descriptions
into notification components or merge unrelated branches.

## Validation and manual checks

Run `npm run build`, `npm run lint`, and `npm test` from the repository root.
Run the focused catalog checks with `npx tsx --test tests/terms-of-service.test.ts`.
Run agreement browser checks with `npx playwright test tests/browser/terms-of-service.spec.ts`;
the configured dev server uses the demo Firebase project. These checks do not submit
registration or transfer operations to live Firebase.

1. Open `/signup` and `/org-signup`: agreement starts unchecked. Fill valid fields;
   submission stays disabled until checked, and disables again when unchecked.
2. Open terms with keyboard; check version, all ten rules and enforcement. Close with
   Escape, Close, and Done; verify focus returns and entered fields remain intact.
3. Using local emulator data, open an eligible owned found post's transfer route.
   Confirming the unclaimed item alone must not enable submission. Accept marketplace
   terms too; verify eight rules, advisory MKT-01, and marketplace enforcement.
4. Switch transfer targets: acceptance must reset. Check ineligible/other-user items
   still cannot transfer. Verify existing required title/description and confirmation.
5. Repeat at desktop and mobile widths in light/dark themes. Tab through the dialog,
   scroll to the end, and verify no horizontal overflow. Check inline feedback by
   dispatching a form submit without acceptance; no service call should occur.
6. Exercise successful registrations/transfers only with a configured local backend
   emulator; the frontend agreement does not alter their service payloads.
