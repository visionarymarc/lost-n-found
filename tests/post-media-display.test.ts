import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayAttachments, type PostMedia } from '../lostnfound-website/src/services/postMediaTypes.ts'

test('old and mixed post media render in original order without duplicating image mirrors', () => {
  const image: PostMedia = { kind: 'image', url: 'image', storagePath: 'a', contentType: 'image/png', sizeBytes: 20 }
  const video: PostMedia = { kind: 'video', url: 'video', storagePath: 'b', contentType: 'video/webm', sizeBytes: 80 }
  assert.deepEqual(displayAttachments({}), [])
  assert.deepEqual(displayAttachments({ item_media: video }), [video])
  assert.deepEqual(displayAttachments({ item_images: 'older' }), [{ kind: 'image', url: 'older' }])
  assert.deepEqual(displayAttachments({ item_images: ['one', 'two'] }).map(a => a.url), ['one', 'two'])
  assert.deepEqual(displayAttachments({ item_media: [video, image], item_images: ['image'] }), [video, image])
})
