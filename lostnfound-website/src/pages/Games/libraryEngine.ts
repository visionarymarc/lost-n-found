import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { LOST_ITEMS, DESK, START, canWalk, nearbyTarget, type ItemId } from './libraryMission'

export type Phase = 'ready' | 'playing' | 'paused' | 'complete'
export type GameSnapshot = {
  phase: Phase; collected: ItemId[]; nearby: ItemId | 'desk' | null
  seconds: number; x: number; z: number; heading: number; message: string; locked: boolean
}
export const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: 'ready', collected: [], nearby: null, seconds: 0, ...START, heading: 0, message: '', locked: false,
}
export type LibraryEngine = ReturnType<typeof createLibraryGame>

export function createLibraryGame(host: HTMLDivElement, onChange: (state: GameSnapshot) => void, onError: (message: string) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.domElement.setAttribute('aria-label', '3D library. Use W A S D or arrow keys to walk, click to capture the mouse, move mouse to look, E to collect, Escape to release and pause.')
  renderer.domElement.tabIndex = 0
  host.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#c8c9bb')
  scene.fog = new THREE.FogExp2('#b5b1a1', 0.012)
  const camera = new THREE.PerspectiveCamera(74, 1, 0.06, 100)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.04)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.32
  room.dispose(); pmrem.dispose()
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const ambientOcclusion = new SSAOPass(scene, camera, 1, 1, 16)
  ambientOcclusion.kernelRadius = 0.65
  ambientOcclusion.minDistance = 0.001
  ambientOcclusion.maxDistance = 0.08
  composer.addPass(ambientOcclusion)
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.12, 0.5, 1.5)
  composer.addPass(bloom)
  const outputPass = new OutputPass()
  composer.addPass(outputPass)
  const materials: THREE.Material[] = []
  const geometries: THREE.BufferGeometry[] = []
  const textures: THREE.Texture[] = []
  const mat = (color: string, roughness = 0.72, metalness = 0) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness })
    materials.push(material); return material
  }
  const wood = mat('#896848', 0.45), walnut = mat('#4b3527', 0.5), trim = mat('#ba9863', 0.4, 0.3)
  const plaster = mat('#d5ccb9'), green = mat('#204c43'), dark = mat('#243131'), cream = mat('#e8dfc4')
  const brass = mat('#d3ac61', 0.25, 0.72), leather = mat('#8b4937'), leaf = mat('#3f6544')
  const whiteLight = mat('#fff4d4'); whiteLight.emissive.set('#ffce79'); whiteLight.emissiveIntensity = 2
  const pane = mat('#9cc0cb', 0.3); pane.emissive.set('#b0d5e6'); pane.emissiveIntensity = 0.65
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1); geometries.push(boxGeometry)
  const sphereGeometry = new THREE.SphereGeometry(1, 16, 12); geometries.push(sphereGeometry)
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene) {
    const result = new THREE.Mesh(geometry, material)
    result.castShadow = true; result.receiveShadow = true; parent.add(result)
    return result
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const object = mesh(boxGeometry, material, parent); object.position.set(x, y, z); object.scale.set(w, h, d); return object
  }
  function roundBox(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.16); geometries.push(geometry)
    const object = mesh(geometry, material, parent); object.position.set(x, y, z); return object
  }
  function ball(x: number, y: number, z: number, r: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const object = mesh(sphereGeometry, material, parent); object.position.set(x, y, z); object.scale.setScalar(r); return object
  }
  function cylinder(x: number, y: number, z: number, top: number, bottom: number, h: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const geometry = new THREE.CylinderGeometry(top, bottom, h, 16); geometries.push(geometry)
    const object = mesh(geometry, material, parent); object.position.set(x, y, z); return object
  }
  function torus(x: number, y: number, z: number, r: number, tube: number, material: THREE.Material, parent: THREE.Object3D, arc = Math.PI * 2) {
    const geometry = new THREE.TorusGeometry(r, tube, 8, 24, arc); geometries.push(geometry)
    const object = mesh(geometry, material, parent); object.position.set(x, y, z); return object
  }
  function label(text: string, x: number, y: number, z: number, width: number, height: number, parent: THREE.Object3D = scene, bg = '#233e36', fg = '#eee0bc') {
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 256)
    ctx.strokeStyle = '#af955f'; ctx.lineWidth = 4; ctx.strokeRect(12, 12, 1000, 232)
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '500 66px Georgia'
    ctx.fillText(text, 512, 132, 950)
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture)
    const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }); materials.push(material)
    const geometry = new THREE.PlaneGeometry(width, height); geometries.push(geometry)
    const object = mesh(geometry, material, parent); object.position.set(x, y, z); return object
  }
  // Warm parquet, laid as boards with subtle grain rather than flat blocks of color.
  const floorCanvas = document.createElement('canvas'); floorCanvas.width = 512; floorCanvas.height = 512
  const context = floorCanvas.getContext('2d')!
  let seed = 43
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + (row % 2) * 128, y = row * 64
      const shade = 32 + random() * 12
      context.fillStyle = `hsl(29 29% ${shade}%)`; context.fillRect(x, y, 255, 63)
      for (let line = 0; line < 45; line++) {
        context.strokeStyle = `rgba(37,20,7,${random() * 0.16})`
        context.beginPath(); const gy = y + random() * 62; context.moveTo(x, gy); context.bezierCurveTo(x + 75, gy + 4, x + 170, gy - 3, x + 254, gy); context.stroke()
      }
    }
  }
  const floorMap = new THREE.CanvasTexture(floorCanvas); textures.push(floorMap)
  floorMap.colorSpace = THREE.SRGBColorSpace; floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping; floorMap.repeat.set(6, 7); floorMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const floorMaterial = mat('#ffffff', 0.43); floorMaterial.map = floorMap; floorMaterial.bumpMap = floorMap; floorMaterial.bumpScale = 0.018
  function surfaceTexture(kind: 'wood' | 'fabric' | 'plaster') {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#c4bba6'; ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 6000; i++) {
      const shade = 155 + Math.floor(random() * 65)
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`
      const x = random() * 256, y = random() * 256
      ctx.fillRect(x, y, kind === 'wood' ? 12 + random() * 70 : 1, kind === 'wood' ? 0.4 : 1)
    }
    if (kind === 'fabric') {
      ctx.strokeStyle = '#504e4930'; ctx.lineWidth = 0.6
      for (let i = 0; i < 256; i += 3) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke() }
    }
    const texture = new THREE.CanvasTexture(canvas); textures.push(texture)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 8
    return texture
  }
  const grain = surfaceTexture('wood'), fabric = surfaceTexture('fabric'), stucco = surfaceTexture('plaster')
  for (const material of [wood, walnut]) { material.bumpMap = grain; material.bumpScale = 0.025; material.roughnessMap = grain }
  green.bumpMap = fabric; green.bumpScale = 0.012; green.roughness = 0.92
  leather.bumpMap = stucco; leather.bumpScale = 0.012; leather.roughness = 0.5
  plaster.bumpMap = stucco; plaster.bumpScale = 0.018
  box(0, -0.15, 0, 30, 0.3, 34, floorMaterial)
  box(0, 0.012, -2, 5.2, 0.024, 23.5, green)
  for (const x of [-2.45, 2.45]) box(x, 0.03, -2, 0.045, 0.015, 23, trim)
  for (const z of [-13.5, 9.5]) box(0, 0.03, z, 4.9, 0.015, 0.045, trim)
  // Tall panelled walls and luminous divided windows.
  box(0, 4.2, -16.6, 30, 8.4, 0.4, plaster)
  box(0, 0.9, -16.3, 29.6, 1.8, 0.18, walnut)
  label('THE AURELIA LIBRARY', 0, 5.4, -16.35, 8.2, 1.8)
  label('A place for everything. A story in every corner.', 0, 3.65, -16.34, 7.1, 0.65, scene, '#ded1b4', '#524532')
  for (const side of [-1, 1]) {
    box(side * 14.8, 4.2, 0, 0.4, 8.4, 33.6, plaster)
    box(side * 14.52, 0.9, 0, 0.16, 1.8, 33.4, walnut)
    box(side * 14.4, 1.85, 0, 0.22, 0.12, 33.5, trim)
    for (const z of [-12, -5, 2, 9]) {
      box(side * 14.56, 4.3, z, 0.12, 4.2, 4.3, walnut)
      box(side * 14.45, 4.3, z, 0.1, 3.9, 4, pane)
      for (const dz of [-2, 0, 2]) box(side * 14.31, 4.3, z + dz, 0.18, 4.15, 0.09, trim)
      for (const y of [2.3, 4.3, 6.3]) box(side * 14.3, y, z, 0.19, 0.1, 4.15, trim)
      box(side * 14.1, 2.15, z, 0.65, 0.18, 4.6, wood)
    }
  }
  for (const x of [-13.8, -6, 6, 13.8]) {
    box(x, 7.8, 0, 0.28, 0.4, 33, walnut)
    box(x, 4.1, -16.1, 0.36, 8.2, 0.4, wood)
  }
  for (const z of [-14, -5, 4, 14]) box(0, 7.8, z, 29, 0.4, 0.3, walnut)
  const ceiling = box(0, 8.25, 0, 29.5, 0.18, 33, plaster)
  ceiling.castShadow = false // The environment provides the skylight's indirect illumination.
  box(0, 4.1, 16.6, 30, 8.2, 0.4, plaster)
  box(0, 0.9, 16.3, 29.5, 1.8, 0.18, walnut)
  for (const x of [-1.05, 1.05]) {
    box(x, 1.65, 16.17, 2, 3.3, 0.18, wood)
    for (const y of [0.8, 2.3]) box(x, y, 16.05, 1.65, 1.2, 0.08, walnut)
    cylinder(x * 0.2, 1.5, 15.96, 0.035, 0.035, 0.38, brass)
  }
  for (const side of [-1, 1]) for (let z = -15.5; z < 16; z += 1.5) {
    box(side * 14.39, 0.85, z, 0.035, 1.35, 0.045, trim)
    box(side * 14.39, 0.2, z, 0.04, 0.055, 1.5, trim)
    box(side * 14.39, 1.52, z, 0.04, 0.045, 1.5, trim)
  }
  const sunlight = new THREE.DirectionalLight('#ffe6b2', 2.7)
  sunlight.position.set(-12, 17, -8); sunlight.target.position.set(1, 0, 1)
  sunlight.castShadow = true; sunlight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunlight.shadow.camera, { left: -23, right: 23, top: 24, bottom: -24, near: 1, far: 65 })
  sunlight.shadow.normalBias = 0.035; sunlight.shadow.bias = -0.00015
  scene.add(sunlight, sunlight.target, new THREE.HemisphereLight('#dce9ee', '#66472f', 1.3))
  // Repeated books are instanced: thousands of spines, a small number of draw calls.
  const bookColors = ['#ad7047', '#314e4c', '#475e77', '#775366', '#a69466', '#843e36', '#d6c7a3', '#364334']
  const bookMatrices: THREE.Matrix4[][] = bookColors.map(() => [])
  const dummy = new THREE.Object3D()
  const shelfNames = ['LITERATURE', 'HISTORY', 'ART & DESIGN', 'SCIENCE', 'PHILOSOPHY', 'TRAVEL']
  let shelfIndex = 0
  for (const z of [5.5, -1, -7.5]) for (const x of [-8, 8]) {
    box(x, 1.85, z, 5.8, 3.7, 0.18, walnut)
    for (const dx of [-2.88, 0, 2.88]) box(x + dx, 1.85, z, 0.16, 3.7, 1.3, wood)
    for (const y of [0.18, 1.04, 1.9, 2.76, 3.62]) box(x, y, z, 6, 0.12, 1.45, wood)
    box(x, 3.78, z, 6.2, 0.2, 1.55, walnut)
    label(shelfNames[shelfIndex++], x, 3.38, z + 0.745, 2.3, 0.33)
    for (const side of [-1, 1]) for (let level = 0; level < 4; level++) {
      let dx = -2.7
      while (dx < 2.65) {
        const w = 0.12 + random() * 0.13, h = 0.45 + random() * 0.27
        dummy.position.set(x + dx, 0.26 + level * 0.86 + h / 2, z + side * 0.39)
        dummy.scale.set(w, h, 0.48); dummy.rotation.set(0, 0, (random() - 0.5) * 0.08); dummy.updateMatrix()
        bookMatrices[Math.floor(random() * bookColors.length)].push(dummy.matrix.clone()); dx += w + 0.035
      }
    }
  }
  bookMatrices.forEach((matrices, index) => {
    const cover = document.createElement('canvas'); cover.width = 128; cover.height = 256
    const ctx = cover.getContext('2d')!
    ctx.fillStyle = bookColors[index]; ctx.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 1800; i++) { ctx.fillStyle = `rgba(0,0,0,${random() * 0.08})`; ctx.fillRect(random() * 128, random() * 256, 2, 1) }
    ctx.strokeStyle = '#cfb77e'; ctx.lineWidth = 1.5; ctx.strokeRect(12, 15, 104, 226)
    for (const y of [28, 34, 210, 217]) { ctx.fillStyle = '#cbb178'; ctx.fillRect(0, y, 128, 3) }
    ctx.fillStyle = '#e7d7ab'; ctx.textAlign = 'center'; ctx.font = '14px Georgia'
    const titles = ['COLLECTED', 'THE WORLD', 'ESSAYS', 'NATURAL', 'STUDIES', 'A HISTORY', 'SELECTED', 'JOURNEYS']
    ctx.fillText(titles[index], 64, 80, 100); ctx.fillText(index % 2 ? 'VOLUME II' : 'VOLUME I', 64, 106, 96)
    const coverMap = new THREE.CanvasTexture(cover); coverMap.colorSpace = THREE.SRGBColorSpace; coverMap.anisotropy = 8; textures.push(coverMap)
    const bookMaterial = mat('#ffffff', 0.8); bookMaterial.map = coverMap; bookMaterial.bumpMap = coverMap; bookMaterial.bumpScale = 0.005
    const books = new THREE.InstancedMesh(boxGeometry, bookMaterial, matrices.length)
    matrices.forEach((matrix, i) => books.setMatrixAt(i, matrix))
    books.castShadow = true; books.receiveShadow = true; scene.add(books)
  })
  function lamp(x: number, y: number, z: number) {
    cylinder(x, y + 0.04, z, 0.22, 0.25, 0.08, brass)
    cylinder(x, y + 0.3, z, 0.028, 0.028, 0.6, brass)
    const shade = cylinder(x, y + 0.63, z, 0.27, 0.42, 0.24, green); shade.rotation.z = 0.15
    cylinder(x, y + 0.51, z, 0.34, 0.34, 0.018, whiteLight)
    const light = new THREE.PointLight('#ffe0a1', 4, 4, 2); light.position.set(x, y + 0.4, z); scene.add(light)
  }
  function chair(x: number, z: number, rotation: number) {
    const group = new THREE.Group(); scene.add(group); group.position.set(x, 0, z); group.rotation.y = rotation
    roundBox(0, 0.63, 0, 0.9, 0.22, 0.86, green, group)
    roundBox(0, 1.08, 0.38, 0.9, 0.8, 0.16, green, group)
    for (const dx of [-0.33, 0.33]) for (const dz of [-0.29, 0.29]) box(dx, 0.29, dz, 0.07, 0.58, 0.07, wood, group)
  }
  for (const x of [-9.6, 9.6]) {
    roundBox(x, 1.25, -12.2, 4.4, 0.22, 2, wood)
    for (const dx of [-1.8, 1.8]) for (const dz of [-0.7, 0.7]) box(x + dx, 0.6, -12.2 + dz, 0.13, 1.2, 0.13, walnut)
    lamp(x + 1.4, 1.37, -12.2)
    chair(x - 1, -13.9, Math.PI); chair(x + 1, -10.7, 0)
    box(x + 0.3, 1.38, -12, 0.7, 0.04, 0.5, cream).rotation.y = 0.2
  }
  for (const x of [-4.1, 4.1]) for (const z of [-7.5, -1, 5.5]) {
    box(x, 0.5, z, 0.8, 1, 0.8, walnut); box(x, 1.07, z, 1.1, 0.14, 1.1, wood)
  }
  for (const x of [-10.6, 10.6]) {
    roundBox(x, 0.66, 11.6, 3.8, 0.26, 1.1, leather)
    roundBox(x, 1.05, 12.1, 3.8, 0.9, 0.16, leather)
    for (const dx of [-1.6, 1.6]) box(x + dx, 0.29, 11.6, 0.14, 0.58, 0.8, walnut)
  }
  for (const x of [-12.8, 12.8]) for (const z of [-15, 8]) {
    cylinder(x, 0.4, z, 0.48, 0.32, 0.8, mat('#a46b4e'))
    cylinder(x, 1.3, z, 0.045, 0.07, 1.6, wood)
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4
      const object = ball(x + Math.sin(angle) * 0.38, 1.2 + i * 0.08, z + Math.cos(angle) * 0.38, 0.3, leaf)
      object.scale.set(0.27, 0.5, 0.15); object.rotation.set(0.5, angle, 0.7)
    }
  }
  // The mission's final destination.
  box(0, 0.65, DESK.z, 6.4, 1.3, 1.65, green)
  roundBox(0, 1.4, DESK.z, 6.8, 0.22, 2, wood)
  for (const x of [-3, -1, 1, 3]) box(x, 0.65, DESK.z - 0.84, 0.035, 1.05, 0.02, trim)
  const deskSign = label('RETURNS & LOST PROPERTY', 0, 0.85, DESK.z - 0.845, 3.9, 0.6)
  deskSign.rotation.y = Math.PI
  lamp(-2.5, 1.51, DESK.z)
  box(2.3, 1.55, DESK.z, 0.9, 0.08, 0.6, dark)
  box(2.3, 1.95, DESK.z + 0.1, 0.8, 0.6, 0.05, dark)
  cylinder(0, 1.56, DESK.z - 0.35, 0.14, 0.18, 0.1, brass)
  ball(0, 1.64, DESK.z - 0.35, 0.06, brass)
  const deskBeacon = new THREE.Group(); deskBeacon.position.set(0, 2.8, DESK.z); scene.add(deskBeacon)
  const beaconGeo = new THREE.OctahedronGeometry(0.18); geometries.push(beaconGeo)
  mesh(beaconGeo, brass, deskBeacon)
  label('MAIN DESK', 0, 3.4, DESK.z, 2.1, 0.45).rotation.y = Math.PI
  for (const z of [-10, -1, 8]) {
    cylinder(0, 6.8, z, 0.025, 0.025, 2, brass)
    const ring = torus(0, 5.9, z, 1.2, 0.055, brass, scene); ring.rotation.x = Math.PI / 2
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3
      cylinder(Math.cos(a) * 1.2, 5.95, z + Math.sin(a) * 1.2, 0.13, 0.18, 0.32, whiteLight)
    }
  }
  // Hand-built collectible models. Each reads as a different physical object.
  function makeItem(id: ItemId) {
    const group = new THREE.Group()
    if (id === 'keys') {
      torus(0, 0.13, 0, 0.16, 0.026, brass, group).rotation.x = Math.PI / 2
      for (const x of [-0.09, 0.08]) { box(x, 0.08, 0.25, 0.045, 0.04, 0.33, brass, group); box(x + 0.04, 0.08, 0.35, 0.12, 0.04, 0.04, brass, group) }
    } else if (id === 'headphones') {
      torus(0, 0.22, 0, 0.28, 0.046, dark, group, Math.PI)
      for (const x of [-0.28, 0.28]) roundBox(x, 0.18, 0, 0.15, 0.3, 0.22, leather, group)
    } else if (id === 'journal') {
      roundBox(0, 0.09, 0, 0.55, 0.15, 0.7, mat('#45799a'), group)
      box(0.01, 0.085, 0.01, 0.5, 0.09, 0.65, cream, group)
      box(0.15, 0.175, 0, 0.025, 0.01, 0.7, brass, group)
    } else if (id === 'glasses') {
      for (const x of [-0.15, 0.15]) torus(x, 0.1, 0, 0.13, 0.018, brass, group).rotation.x = -Math.PI / 2
      box(0, 0.1, 0, 0.08, 0.018, 0.018, brass, group)
      for (const x of [-0.28, 0.28]) box(x, 0.1, -0.17, 0.018, 0.018, 0.34, brass, group)
    } else if (id === 'phone') {
      roundBox(0, 0.055, 0, 0.32, 0.08, 0.62, dark, group)
      box(0, 0.1, 0, 0.28, 0.01, 0.54, mat('#72abc3', 0.18), group)
      box(0, 0.11, -0.2, 0.1, 0.008, 0.02, dark, group)
    } else if (id === 'wallet') {
      roundBox(0, 0.08, 0, 0.49, 0.14, 0.36, leather, group)
      box(0.12, 0.16, 0, 0.06, 0.02, 0.36, brass, group)
    } else if (id === 'bottle') {
      cylinder(0, 0.28, 0, 0.14, 0.14, 0.54, mat('#5f8f93', 0.26, 0.45), group)
      cylinder(0, 0.59, 0, 0.09, 0.1, 0.1, dark, group)
      torus(0, 0.69, 0, 0.07, 0.018, dark, group)
    } else if (id === 'backpack') {
      roundBox(0, 0.4, 0, 0.58, 0.78, 0.38, mat('#ca9f55'), group)
      roundBox(0, 0.27, 0.22, 0.43, 0.3, 0.12, leather, group)
      torus(0, 0.83, 0, 0.1, 0.035, leather, group, Math.PI)
      for (const x of [-0.19, 0.19]) box(x, 0.4, -0.21, 0.07, 0.6, 0.06, leather, group)
    } else if (id === 'umbrella') {
      cylinder(0, 0.6, 0, 0.025, 0.03, 1.2, brass, group)
      cylinder(0, 0.69, 0, 0.05, 0.16, 0.85, green, group)
      torus(0.08, 0.12, 0, 0.08, 0.028, walnut, group, Math.PI).rotation.z = Math.PI
      group.rotation.z = 0.25
    } else {
      for (let i = 0; i < 9; i++) box((i - 4) * 0.1, 0.05 + Math.sin(i) * 0.02, 0, 0.1, 0.07, 0.32, i % 2 ? cream : leather, group)
    }
    return group
  }
  const itemObjects = LOST_ITEMS.map(item => {
    const group = new THREE.Group(); group.position.set(item.x, item.y, item.z); scene.add(group)
    const model = makeItem(item.id); group.add(model)
    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#e5c17a', transparent: true, opacity: 0.65, depthWrite: false }); materials.push(ringMaterial)
    const ring = torus(0, 0.02, 0, 0.47, 0.012, ringMaterial, group); ring.rotation.x = Math.PI / 2
    const gemMaterial = mat('#f5d490', 0.25, 0.3); gemMaterial.emissive.set('#e8b85c'); gemMaterial.emissiveIntensity = 0.7
    const gem = mesh(beaconGeo, gemMaterial, group); gem.scale.setScalar(0.35); gem.position.y = item.id === 'backpack' || item.id === 'umbrella' ? 1.35 : 0.95
    return { id: item.id, group, model, ring, gem, gemHeight: gem.position.y }
  })
  // The camera lives at the player's eye position; no third-person avatar.
  const player = new THREE.Group(); player.position.set(START.x, 0, START.z)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const dustGeometry = new THREE.BufferGeometry(); geometries.push(dustGeometry)
  const dustPositions = new Float32Array(240 * 3)
  for (let i = 0; i < dustPositions.length; i += 3) { dustPositions[i] = (random() - 0.5) * 28; dustPositions[i + 1] = random() * 6; dustPositions[i + 2] = (random() - 0.5) * 32 }
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
  const dustMat = new THREE.PointsMaterial({ color: '#fff2c8', size: 0.035, transparent: true, opacity: 0.4, depthWrite: false }); materials.push(dustMat)
  const dust = new THREE.Points(dustGeometry, dustMat); scene.add(dust)

  let phase: Phase = 'ready', seconds = 0, heading = 0, pitch = 0, highQuality = true
  let disposed = false, lastTime = performance.now(), lastNotify = 0, animation = 0, step = 0, message = '', messageUntil = 0
  const collected = new Set<ItemId>(), pressed = new Set<string>()
  const touch = { x: 0, y: 0 }
  let sound = true, audio: AudioContext | null = null
  function chime(complete = false) {
    if (!sound) return
    try {
      audio ??= new AudioContext()
      void audio.resume().catch(() => {})
      const now = audio.currentTime
      ;(complete ? [523, 659, 784, 1047] : [659, 880]).forEach((frequency, index) => {
        const osc = audio!.createOscillator(), gain = audio!.createGain()
        osc.type = 'sine'; osc.frequency.value = frequency
        gain.gain.setValueAtTime(0, now + index * 0.09); gain.gain.linearRampToValueAtTime(0.065, now + index * 0.09 + 0.01); gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.09 + 0.5)
        osc.connect(gain); gain.connect(audio!.destination); osc.start(now + index * 0.09); osc.stop(now + index * 0.09 + 0.55)
      })
    } catch { /* Audio is optional; gameplay continues if the device blocks it. */ }
  }
  function snapshot() {
    onChange({ phase, seconds: Math.floor(seconds), collected: [...collected], nearby: nearbyTarget(player.position.x, player.position.z, collected), x: player.position.x, z: player.position.z, heading, message: performance.now() < messageUntil ? message : '', locked: document.pointerLockElement === renderer.domElement })
  }
  function releaseMouse() { if (document.pointerLockElement === renderer.domElement) document.exitPointerLock() }
  function pause() { if (phase === 'playing') { phase = 'paused'; pressed.clear(); touch.x = touch.y = 0; releaseMouse(); snapshot() } }
  function interact() {
    if (phase !== 'playing') return
    const target = nearbyTarget(player.position.x, player.position.z, collected)
    if (!target) return
    if (target === 'desk') {
      if (collected.size === LOST_ITEMS.length) { phase = 'complete'; pressed.clear(); touch.x = touch.y = 0; releaseMouse(); chime(true) }
      else { message = `${LOST_ITEMS.length - collected.size} items still out there. Check the aisles and reading areas.`; messageUntil = performance.now() + 4000 }
    } else {
      collected.add(target); itemObjects.find(item => item.id === target)!.group.visible = false
      message = collected.size === LOST_ITEMS.length ? 'All 10 found. Bring them to the main desk!' : `${LOST_ITEMS.find(item => item.id === target)!.name} safely collected.`
      messageUntil = performance.now() + 3000; chime()
    }
    snapshot()
  }
  function keyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.code === 'Escape' || event.code === 'Tab') { if (phase === 'playing') pause(); return }
    if (phase !== 'playing') return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(event.code)) {
      event.preventDefault(); pressed.add(event.code)
      if (event.code === 'KeyE' && !event.repeat) interact()
    }
  }
  function keyUp(event: KeyboardEvent) { pressed.delete(event.code) }
  let drag: { id: number; x: number; y: number } | null = null
  let requestingLock = false
  function lockError() {
    requestingLock = false
    if (disposed || phase !== 'playing') return
    message = 'Mouse capture is unavailable. Drag to look, or click the scene to try again.'
    messageUntil = performance.now() + 5000; snapshot()
  }
  function captureMouse() {
    if (document.pointerLockElement === renderer.domElement || requestingLock) return
    if (!renderer.domElement.requestPointerLock) { lockError(); return }
    requestingLock = true
    try {
      const request = renderer.domElement.requestPointerLock()
      // Older browsers return void; newer browsers return a Promise.
      if (request) void request.catch(lockError)
    } catch { lockError() }
  }
  function lockChanged() {
    requestingLock = false
    if (disposed) return
    const locked = document.pointerLockElement === renderer.domElement
    if (locked && phase !== 'playing') releaseMouse()
    else if (!locked && phase === 'playing') pause()
    snapshot()
  }
  function mouseLook(event: MouseEvent) {
    if (phase !== 'playing' || document.pointerLockElement !== renderer.domElement) return
    heading -= event.movementX * 0.002
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.002, -1.4, 1.4)
  }
  function pointerDown(event: PointerEvent) {
    if (phase !== 'playing') return
    renderer.domElement.focus({ preventScroll: true })
    if (event.pointerType === 'mouse') captureMouse()
    else renderer.domElement.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }
  function pointerMove(event: PointerEvent) {
    if (document.pointerLockElement === renderer.domElement || !drag || drag.id !== event.pointerId) return
    heading -= (event.clientX - drag.x) * 0.004
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - drag.y) * 0.004, -1.4, 1.4)
    drag.x = event.clientX; drag.y = event.clientY
  }
  function pointerUp() { drag = null }
  function focusOut(event: FocusEvent) { if (!host.parentElement?.contains(event.relatedTarget as Node)) { pressed.clear(); touch.x = touch.y = 0 } }
  function hidden() { if (document.hidden) pause() }
  function contextLost(event: Event) { event.preventDefault(); pause(); onError('The graphics connection was interrupted. Reload the game to continue.') }
  document.addEventListener('pointerlockchange', lockChanged); document.addEventListener('pointerlockerror', lockError)
  document.addEventListener('mousemove', mouseLook)
  const controlsHost = host.parentElement!
  controlsHost.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp)
  controlsHost.addEventListener('focusout', focusOut)
  window.addEventListener('blur', pause); document.addEventListener('visibilitychange', hidden)
  renderer.domElement.addEventListener('pointerdown', pointerDown); renderer.domElement.addEventListener('pointermove', pointerMove)
  renderer.domElement.addEventListener('pointerup', pointerUp); renderer.domElement.addEventListener('pointercancel', pointerUp)
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight)
    camera.aspect = width / height; camera.updateProjectionMatrix()
    renderer.setSize(width, height); composer.setSize(width, height)
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize()
  camera.rotation.order = 'YXZ'
  let bob = 0
  function frame(now: number) {
    if (disposed) return
    const elapsed = (now - lastTime) / 1000
    const dt = Math.min(elapsed, 0.1); lastTime = now
    if (phase === 'playing') {
      seconds += elapsed
      let dx = Number(pressed.has('KeyD') || pressed.has('ArrowRight')) - Number(pressed.has('KeyA') || pressed.has('ArrowLeft')) + touch.x
      let dz = Number(pressed.has('KeyS') || pressed.has('ArrowDown')) - Number(pressed.has('KeyW') || pressed.has('ArrowUp')) + touch.y
      const magnitude = Math.hypot(dx, dz)
      if (magnitude > 0) {
        dx /= Math.max(magnitude, 1); dz /= Math.max(magnitude, 1)
        const sprint = pressed.has('ShiftLeft') || pressed.has('ShiftRight')
        const speed = (sprint ? 6 : 3.6) * dt
        const vx = (dx * Math.cos(heading) + dz * Math.sin(heading)) * speed
        const vz = (-dx * Math.sin(heading) + dz * Math.cos(heading)) * speed
        if (canWalk(player.position.x + vx, player.position.z)) player.position.x += vx
        if (canWalk(player.position.x, player.position.z + vz)) player.position.z += vz
        step += dt * (sprint ? 12 : 8)
        bob = reducedMotion ? 0 : Math.sin(step) * 0.016
      } else {
        bob *= Math.exp(-12 * dt)
      }
    }
    camera.position.set(player.position.x, 1.68 + bob, player.position.z)
    camera.rotation.set(pitch, phase === 'ready' ? Math.sin(now * 0.00006) * 0.1 : heading, 0, 'YXZ')
    itemObjects.forEach((item, i) => {
      item.gem.position.y = item.gemHeight + Math.sin(now * 0.002 + i) * 0.12; item.gem.rotation.y = now * 0.001
      item.ring.scale.setScalar(1 + Math.sin(now * 0.002 + i) * 0.06)
    })
    deskBeacon.rotation.y = now * 0.001
    deskBeacon.scale.setScalar(collected.size === 10 ? 2 : 1)
    dust.rotation.y = Math.sin(now * 0.00005) * 0.02
    if (highQuality) composer.render(); else renderer.render(scene, camera)
    if (now - lastNotify > 120) { snapshot(); lastNotify = now }
    animation = requestAnimationFrame(frame)
  }
  animation = requestAnimationFrame(frame); snapshot()
  return {
    start() { phase = 'playing'; renderer.domElement.focus({ preventScroll: true }); if (!window.matchMedia('(pointer: coarse)').matches) captureMouse(); snapshot() },
    pause,
    restart() {
      collected.clear(); seconds = 0; message = ''; pressed.clear(); touch.x = touch.y = 0
      player.position.set(START.x, 0, START.z); player.rotation.y = 0; heading = 0; pitch = 0
      for (const item of itemObjects) item.group.visible = true
      phase = 'playing'; renderer.domElement.focus({ preventScroll: true }); if (!window.matchMedia('(pointer: coarse)').matches) captureMouse(); snapshot()
    },
    interact,
    setInput(x: number, y: number) { touch.x = x; touch.y = y },
    setSound(enabled: boolean) { sound = enabled },
    setQuality(high: boolean) {
      highQuality = high; renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.5 : 1))
      composer.setPixelRatio(renderer.getPixelRatio()); renderer.shadowMap.enabled = high; resize()
    },
    dispose() {
      disposed = true; releaseMouse(); cancelAnimationFrame(animation); observer.disconnect()
      document.removeEventListener('pointerlockchange', lockChanged); document.removeEventListener('pointerlockerror', lockError)
      document.removeEventListener('mousemove', mouseLook)
      controlsHost.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp)
      controlsHost.removeEventListener('focusout', focusOut)
      window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', hidden)
      renderer.domElement.removeEventListener('pointerdown', pointerDown); renderer.domElement.removeEventListener('pointermove', pointerMove)
      renderer.domElement.removeEventListener('pointerup', pointerUp); renderer.domElement.removeEventListener('pointercancel', pointerUp)
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      scene.traverse(object => { if (object instanceof THREE.InstancedMesh) object.dispose() })
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      for (const texture of textures) texture.dispose()
      environment.dispose(); ambientOcclusion.dispose(); bloom.dispose(); outputPass.dispose(); composer.dispose(); renderer.dispose()
      if (audio) void audio.close().catch(() => {})
      renderer.domElement.remove()
    },
  }
}
