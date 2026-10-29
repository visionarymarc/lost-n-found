const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { onDocumentWritten } = require('firebase-functions/v2/firestore')
const { ensureDirectoryEntry } = require('./directory.cjs')

initializeApp()

exports.syncSearchDirectory = onDocumentWritten({
  document: 'users/{uid}',
  region: 'us-central1',
  maxInstances: 3,
  retry: true,
}, event => ensureDirectoryEntry(getFirestore(), event.params.uid))
