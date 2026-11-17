# Marketplace deployment status — November 1, 2026

Project: `lostnfound-website`. Deployment was authorized by the user.

## Completed

- Refreshed live rules; their SHA-256 still matched the reviewed snapshot (`0424e7bdbf5a2ef7afb262c3a1ac2fa80af86b6e43426a1548b6a1cac5f0077c`).
- Published and verified the narrow Marketplace rules patch, preserving existing organization/location/user behavior. The exact published rules are in `firestore.production.rules` alongside this document.
- Verified the signed-in Marketplace page now loads without a permission error; there are zero listings.
- Added the expiration index without modifying the four existing indexes. Verified state: `READY`.
- Enabled Cloud Scheduler API during function deployment preparation.

Published ruleset: `50d50651-68ac-4f13-b092-c0f8f3cdc154`.
Previous ruleset: `681835e6-e860-417d-ac42-6b63bbeca5eb`.
Published rules SHA-256: `3c13c6891923789ab1f0d0cc94153ef981deb153f65e8e9de8172caa91f9d1ba`.

The root `firestore.rules` still differs from production. Do not deploy it wholesale; synchronize it with the production snapshot and test any intended differences first.

## Blocked: Cloud Functions

Firebase stopped before uploading the functions because service accounts lack required IAM roles. The CLI account has `resourcemanager.projects.getIamPolicy` but not `resourcemanager.projects.setIamPolicy`. A read of live IAM confirmed all three grants below are missing.

A project owner or administrator who can modify project IAM can run:

```bash
gcloud projects add-iam-policy-binding lostnfound-website --member=serviceAccount:service-128228525864@gcp-sa-pubsub.iam.gserviceaccount.com --role=roles/iam.serviceAccountTokenCreator

gcloud projects add-iam-policy-binding lostnfound-website --member=serviceAccount:128228525864-compute@developer.gserviceaccount.com --role=roles/run.invoker

gcloud projects add-iam-policy-binding lostnfound-website --member=serviceAccount:128228525864-compute@developer.gserviceaccount.com --role=roles/eventarc.eventReceiver
```

The Marketplace implementation has moved to the separate [lostnfound-cloudfunctions repository](https://github.com/josedherna/lostnfound-cloudfunctions), branch `codex/marketplace-functions` (commit `8b11537`). Jose should use that repo's `docs/marketplace.md` for the deployment command. This frontend repo no longer exports a Marketplace Functions codebase; do not deploy it from here.

Verify the index is READY, all five functions are active, and the hourly scheduler job exists afterward. The live transfer/notification/chat flows remain unverified until deployment completes and suitable test data is authorized.

No demo records, backfill, frontend hosting deployment, or real-post changes were performed.
