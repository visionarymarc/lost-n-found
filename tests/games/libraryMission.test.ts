import test from 'node:test'
import assert from 'node:assert/strict'
import { LOST_ITEMS, DESK, START, OBSTACLES, canWalk, nearbyTarget } from '../../lostnfound-website/src/pages/Games/libraryMission.ts'

test('the mission has ten distinct objects and they cannot be collected twice', () => {
  assert.equal(LOST_ITEMS.length, 10)
  assert.equal(new Set(LOST_ITEMS.map(item => item.id)).size, 10)
  const item = LOST_ITEMS[0]
  assert.equal(nearbyTarget(item.x, item.z, new Set()), item.id)
  assert.notEqual(nearbyTarget(item.x, item.z, new Set([item.id])), item.id)
  assert.equal(nearbyTarget(0, -15, new Set()), null)
  assert.equal(nearbyTarget(DESK.x, DESK.z - 2, new Set()), 'desk')
})

test('walls and furniture block walking while the starting point is clear', () => {
  assert.ok(canWalk(START.x, START.z))
  for (const obstacle of OBSTACLES) assert.equal(canWalk(obstacle.x, obstacle.z), false)
  for (const [x, z] of [[14,0],[-14,0],[0,16],[0,-16]]) assert.equal(canWalk(x, z), false)
})

test('every object and the return desk can be reached from the start without crossing furniture', () => {
  // Flood the walkable half-meter grid, independently of the rendering or UI.
  const queue: [number, number][] = [[0, 7]]
  const seen = new Set(['0,7'])
  const reachable = new Set<string>()
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head]
    const target = nearbyTarget(x, z, new Set())
    if (target) reachable.add(target)
    for (const [dx, dz] of [[0.5,0],[-0.5,0],[0,0.5],[0,-0.5]]) {
      const nx = x + dx, nz = z + dz, key = `${nx},${nz}`
      if (seen.has(key) || !canWalk(nx, nz)) continue
      seen.add(key); queue.push([nx, nz])
    }
  }
  for (const item of LOST_ITEMS) assert.ok(reachable.has(item.id), `${item.name} must have a reachable collection point`)
  assert.ok(reachable.has('desk'))
})
