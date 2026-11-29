import type { Firestore } from 'firebase-admin/firestore'

export type DirectoryEntryResult =
  | 'deleted'
  | 'preserved'
  | 'skipped'
  | 'created'

export function ensureDirectoryEntry(
  db: Firestore,
  uid: string,
): Promise<DirectoryEntryResult>
