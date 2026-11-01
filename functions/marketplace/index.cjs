const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { onDocumentWritten } = require('firebase-functions/v2/firestore')
const { onSchedule } = require('firebase-functions/v2/scheduler')
const { onCall } = require('firebase-functions/v2/https')
const core = require('./marketplace.cjs')
initializeApp()
const options = { region: 'us-central1', maxInstances: 3 }
exports.setFoundPostExpiration = onDocumentWritten(
  { ...options, document: 'organizations/{orgId}/posts/{postId}', retry: true },
  (event) => {
    if (!event.data?.after.exists) return
    return core.initializeExpiration(getFirestore(), event.data.after.ref)
  },
)
exports.notifyExpiredFoundPosts = onSchedule(
  { ...options, schedule: 'every 60 minutes', timeZone: 'UTC', retryCount: 3 },
  () => core.processExpirations(getFirestore()),
)
exports.transferFoundPost = onCall(options, (request) =>
  core.transferFoundPost(getFirestore(), request.auth?.uid, request.data),
)
exports.closeMarketplaceListing = onCall(options, (request) =>
  core.closeListing(getFirestore(), request.auth?.uid, request.data),
)
exports.startMarketplaceChat = onCall(options, (request) =>
  core.startMarketplaceChat(getFirestore(), request.auth?.uid, request.data),
)
