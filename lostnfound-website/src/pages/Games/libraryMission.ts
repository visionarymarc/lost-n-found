export const LOST_ITEMS = [
  { id: 'keys', name: 'Brass keys', clue: 'Beside the literature shelves.', x: -4.1, y: 1.15, z: 5.5 },
  { id: 'headphones', name: 'Headphones', clue: 'At the end of the history aisle.', x: 4.1, y: 1.15, z: 5.5 },
  { id: 'journal', name: 'Blue journal', clue: 'Someone was studying the arts.', x: -4.1, y: 1.15, z: -1 },
  { id: 'glasses', name: 'Reading glasses', clue: 'Look near the science shelves.', x: 4.1, y: 1.15, z: -1 },
  { id: 'phone', name: 'Lost phone', clue: 'A quiet spot near philosophy.', x: -4.1, y: 1.15, z: -7.5 },
  { id: 'wallet', name: 'Leather wallet', clue: 'Check the travel section.', x: 4.1, y: 1.15, z: -7.5 },
  { id: 'bottle', name: 'Water bottle', clue: 'On a table in the west reading room.', x: -9.6, y: 1.38, z: -12.2 },
  { id: 'backpack', name: 'Canvas backpack', clue: 'Beside an east reading table.', x: 8, y: 0.05, z: -11.6 },
  { id: 'umbrella', name: 'Green umbrella', clue: 'By the west entrance bench.', x: -8, y: 0.07, z: 11.6 },
  { id: 'scarf', name: 'Striped scarf', clue: 'Left on the east entrance bench.', x: 10.6, y: 0.8, z: 11.6 },
] as const

export type ItemId = (typeof LOST_ITEMS)[number]['id']
export type Obstacle = { x: number; z: number; width: number; depth: number }
export const DESK = { x: 0, z: 11.8 }
export const START = { x: 0, z: 7.2 }
export const OBSTACLES: Obstacle[] = [
  ...[-8, 8].flatMap(x => [-7.5, -1, 5.5].map(z => ({ x, z, width: 5.8, depth: 1.3 }))),
  ...[-4.1, 4.1].flatMap(x => [-7.5, -1, 5.5].map(z => ({ x, z, width: 1.1, depth: 1.1 }))),
  ...[-9.6, 9.6].map(x => ({ x, z: -12.2, width: 4.4, depth: 2 })),
  ...[-10.6, 10.6].map(x => ({ x, z: 11.6, width: 3.8, depth: 1.1 })),
  { ...DESK, width: 6.6, depth: 1.8 },
  ...[-12.8, 12.8].flatMap(x => [-15, 8].map(z => ({ x, z, width: 1.1, depth: 1.1 }))),
]

export function canWalk(x: number, z: number) {
  const radius = 0.36
  if (Math.abs(x) > 13.8 || z < -15.5 || z > 15.5) return false
  return !OBSTACLES.some(obstacle => {
    const dx = Math.max(Math.abs(x - obstacle.x) - obstacle.width / 2, 0)
    const dz = Math.max(Math.abs(z - obstacle.z) - obstacle.depth / 2, 0)
    return dx * dx + dz * dz < radius * radius
  })
}

export function nearbyTarget(x: number, z: number, collected: ReadonlySet<ItemId>): ItemId | 'desk' | null {
  const nearest = LOST_ITEMS.filter(item => !collected.has(item.id))
    .map(item => ({ id: item.id, distance: Math.hypot(x - item.x, z - item.z) }))
    .sort((a, b) => a.distance - b.distance)[0]
  if (nearest && nearest.distance < 2.1) return nearest.id
  if (Math.hypot(x - DESK.x, z - DESK.z) < 3.4) return 'desk'
  return null
}

export const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
