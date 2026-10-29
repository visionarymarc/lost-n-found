const { FieldValue } = require('firebase-admin/firestore')

// Read current records inside the transaction: delayed/retried events must not
// recreate a deleted account or overwrite a user's chosen public profile.
async function ensureDirectoryEntry(db, uid) {
  const userRef = db.doc(`users/${uid}`)
  const publicRef = db.doc(`public_profiles/${uid}`)
  return db.runTransaction(async transaction => {
    const [account, shared] = await transaction.getAll(userRef, publicRef)
    if (!account.exists) {
      if (shared.exists) transaction.delete(publicRef)
      return 'deleted'
    }
    if (shared.exists) return 'preserved'
    const data = account.data()
    const displayName = [data.first_name, data.last_name]
      .filter(value => typeof value === 'string')
      .map(value => value.trim()).filter(Boolean).join(' ').slice(0, 80)
    if (!displayName) return 'skipped'
    transaction.create(publicRef, {
      displayName,
      photoURL: '',
      updatedAt: FieldValue.serverTimestamp(),
    })
    return 'created'
  })
}

module.exports = { ensureDirectoryEntry }
