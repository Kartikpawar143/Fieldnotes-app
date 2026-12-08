import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'

export interface EcosystemDepartment {
  id: string
  name: string
  description: string
  href: string
}

type Three = typeof import('three')
type Group = import('three').Group
type Material = import('three').Material
type PointLight = import('three').PointLight

const accents = ['#83b7c4', '#c8a46a', '#78b8d3']

function standard(three: Three, color: string, roughness = 0.52, metalness = 0.62) {
  return new three.MeshStandardMaterial({ color, roughness, metalness })
}

function lit(three: Three, color: string) {
  return new three.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.075, roughness: 0.38, metalness: 0.22 })
}

function addBox(
  three: Three,
  parent: import('three').Object3D,
  material: Material,
  position: [number, number, number],
  size: [number, number, number],
  castShadow = false,
) {
  const mesh = new three.Mesh(new three.BoxGeometry(size[0], size[1], size[2]), material)
  mesh.position.set(position[0], position[1], position[2])
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addCable(three: Three, parent: Group, points: [number, number, number][], color: string, radius = 0.018) {
  const curve = new three.CatmullRomCurve3(points.map(([x, y, z]) => new three.Vector3(x, y, z)))
  const material = new three.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.08,
    roughness: 0.36,
    metalness: 0.48,
    transparent: true,
    opacity: 0.76,
  })
  const cable = new three.Mesh(new three.TubeGeometry(curve, 48, radius, 6, false), material)
  cable.receiveShadow = true
  parent.add(cable)
  const packet = new three.Mesh(new three.BoxGeometry(0.095, 0.042, 0.048), lit(three, color))
  packet.castShadow = false
  parent.add(packet)
  return { curve, packet, material }
}

function addRack(
  three: Three,
  parent: Group,
  x: number,
  z: number,
  body: Material,
  panel: Material,
  trim: Material,
  led: Material,
  accentMaterials: Material[],
) {
  const front = z + 0.405
  const shell = addBox(three, parent, body, [x, 1.14, z], [0.86, 2.2, 0.76], true)
  shell.userData.rackShell = true
  addBox(three, parent, panel, [x, 1.17, front], [0.77, 2.06, 0.055], true)
  for (const side of [-1, 1]) {
    addBox(three, parent, trim, [x + side * 0.405, 1.16, front + 0.034], [0.045, 2.16, 0.05])
    addBox(three, parent, body, [x + side * 0.43, 1.12, z], [0.025, 2.12, 0.67])
    addBox(three, parent, body, [x + side * 0.27, 0.08, z + 0.21], [0.12, 0.16, 0.22])
  }
  addBox(three, parent, trim, [x, 2.24, front + 0.02], [0.84, 0.06, 0.08])
  addBox(three, parent, body, [x, 0.08, z], [0.84, 0.14, 0.78])

  for (let unit = 0; unit < 6; unit += 1) {
    const y = 0.39 + unit * 0.31
    addBox(three, parent, body, [x, y, front + 0.041], [0.67, 0.245, 0.047])
    addBox(three, parent, panel, [x, y + 0.055, front + 0.069], [0.62, 0.115, 0.018])
    addBox(three, parent, trim, [x - 0.19, y + 0.055, front + 0.081], [0.19, 0.012, 0.008])
    for (let vent = 0; vent < 5; vent += 1) {
      addBox(three, parent, trim, [x + 0.045 + vent * 0.038, y - 0.018, front + 0.082], [0.022, 0.008, 0.008])
    }
    addBox(three, parent, led, [x + 0.245, y + 0.055, front + 0.084], [0.025, 0.025, 0.014])
    addBox(three, parent, trim, [x + 0.2, y + 0.055, front + 0.082], [0.016, 0.016, 0.012])
  }
  accentMaterials.push(led)
}

function addStorageArray(three: Three, parent: Group, x: number, z: number, panel: Material, trim: Material, led: Material) {
  const front = z + 0.11
  addBox(three, parent, panel, [x, 0.53, z], [1.22, 0.58, 0.34], true)
  addBox(three, parent, trim, [x, 0.82, front], [1.19, 0.035, 0.055])
  for (let drive = 0; drive < 6; drive += 1) {
    const dx = x - 0.49 + drive * 0.196
    addBox(three, parent, standard(three, '#10191e', 0.48, 0.45), [dx, 0.54, front + 0.034], [0.155, 0.36, 0.055])
    addBox(three, parent, trim, [dx, 0.61, front + 0.066], [0.08, 0.012, 0.008])
    addBox(three, parent, led, [dx + 0.055, 0.43, front + 0.068], [0.014, 0.014, 0.01])
  }
}

function addAzureIdentity(three: Three, parent: Group, material: Material, led: Material, accentMaterials: Material[]) {
  const shield = new three.Shape()
  shield.moveTo(0, 0.43)
  shield.lineTo(0.36, 0.25)
  shield.lineTo(0.31, -0.13)
  shield.quadraticCurveTo(0.24, -0.34, 0, -0.46)
  shield.quadraticCurveTo(-0.24, -0.34, -0.31, -0.13)
  shield.lineTo(-0.36, 0.25)
  shield.closePath()
  const shieldMesh = new three.Mesh(
    new three.ExtrudeGeometry(shield, { depth: 0.09, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.018, bevelThickness: 0.018 }),
    material,
  )
  shieldMesh.position.set(0, 1.68, 0.76)
  shieldMesh.castShadow = true
  parent.add(shieldMesh)
  addBox(three, parent, led, [0, 1.66, 0.88], [0.055, 0.27, 0.03])
  const keyRing = new three.Mesh(new three.TorusGeometry(0.11, 0.018, 7, 24), led)
  keyRing.position.set(0, 1.84, 0.9)
  parent.add(keyRing)
  accentMaterials.push(material, led)
}

function buildEnvironment(three: Three, root: Group, index: number, position: [number, number, number]) {
  const accent = accents[index]
  const group = new three.Group()
  group.position.set(position[0], position[1], position[2])
  if (index === 2) group.scale.setScalar(1.08)
  group.userData.departmentIndex = index
  group.userData.accentMaterials = [] as Material[]
  root.add(group)

  const body = standard(three, '#293b42', 0.48, 0.4)
  const panel = standard(three, '#263a42', 0.44, 0.36)
  const trim = standard(three, '#60777e', 0.38, 0.56)
  const accentMaterial = standard(three, accent, 0.38, 0.54)
  const led = lit(three, accent)
  const accentMaterials = group.userData.accentMaterials as Material[]
  accentMaterials.push(accentMaterial, led)

  const areaLight = new three.PointLight(accent, 3.4, 6.2, 1.7)
  areaLight.position.set(0, 2.1, 2.25)
  group.add(areaLight)
  group.userData.areaLight = areaLight

  if (index === 0) {
    // Linux: a contiguous row of full-height racks, with visible trays, vents, and status hardware.
    for (const rackX of [-1.02, 0, 1.02]) addRack(three, group, rackX, -0.12, body, panel, trim, led, accentMaterials)
    addBox(three, group, body, [0, 2.32, -0.2], [3.15, 0.12, 0.94], true)
    addBox(three, group, trim, [0, 2.39, 0.25], [2.76, 0.035, 0.035])
  } else if (index === 1) {
    // AWS: compute racks, an exposed network switch, and a front-facing storage shelf.
    addRack(three, group, -0.83, -0.24, body, panel, trim, led, accentMaterials)
    addRack(three, group, 0.83, -0.24, body, panel, trim, led, accentMaterials)
    addBox(three, group, body, [0, 2.18, -0.28], [2.45, 0.1, 0.76], true)
    addBox(three, group, panel, [0, 0.98, 0.42], [1.55, 0.4, 0.32], true)
    addBox(three, group, trim, [0, 1.15, 0.59], [1.5, 0.045, 0.045])
    for (let port = 0; port < 10; port += 1) {
      const px = -0.66 + port * 0.146
      addBox(three, group, standard(three, '#10191e', 0.52, 0.4), [px, 0.98, 0.606], [0.105, 0.13, 0.035])
      addBox(three, group, led, [px, 0.9, 0.629], [0.018, 0.015, 0.01])
    }
    addStorageArray(three, group, 0, 0.73, panel, trim, led)
    // Three raised service nodes make the virtual network legible without a literal cloud icon.
    for (let node = 0; node < 3; node += 1) {
      const x = -0.72 + node * 0.72
      addBox(three, group, body, [x, 1.62, 0.58], [0.48, 0.42, 0.34], true)
      addBox(three, group, accentMaterial, [x, 1.77, 0.77], [0.31, 0.018, 0.018])
      addBox(three, group, trim, [x, 1.55, 0.77], [0.22, 0.014, 0.014])
    }
  } else {
    // Azure: virtual machines, a shared fabric shelf, and an identity boundary.
    addRack(three, group, -0.86, -0.22, body, panel, trim, led, accentMaterials)
    addRack(three, group, 0.86, -0.22, body, panel, trim, led, accentMaterials)
    addBox(three, group, body, [0, 1.12, 0.56], [2.25, 0.1, 0.44], true)
    addBox(three, group, trim, [0, 1.18, 0.79], [2.02, 0.035, 0.03])
    for (let vm = 0; vm < 3; vm += 1) {
      const x = -0.58 + vm * 0.58
      addBox(three, group, panel, [x, 0.72, 0.68], [0.46, 0.58, 0.36], true)
      addBox(three, group, accentMaterial, [x, 0.91, 0.875], [0.29, 0.025, 0.025])
      addBox(three, group, led, [x + 0.14, 0.62, 0.886], [0.025, 0.025, 0.012])
    }
    addAzureIdentity(three, group, accentMaterial, led, accentMaterials)
  }
  return group
}

function buildFieldnotesHub(three: Three, root: Group) {
  const hub = new three.Group()
  hub.position.set(0, 1.6, 0.5)
  root.add(hub)

  const frame = standard(three, '#253940', 0.3, 0.82)
  const glass = new three.MeshPhysicalMaterial({ color: '#648b98', roughness: 0.23, metalness: 0.38, transparent: true, opacity: 0.34, transmission: 0.12, thickness: 0.18 })
  const cyan = lit(three, '#a2cbd0')
  addBox(three, hub, frame, [0, 1.22, 0.58], [0.06, 1.68, 0.08])
  addBox(three, hub, frame, [-0.65, 1.22, 0.58], [0.055, 1.68, 0.08])
  addBox(three, hub, frame, [0.65, 1.22, 0.58], [0.055, 1.68, 0.08])
  addBox(three, hub, frame, [0, 2.06, 0.58], [1.35, 0.06, 0.08])
  addBox(three, hub, frame, [0, 0.39, 0.58], [1.35, 0.06, 0.08])
  addBox(three, hub, glass, [0, 1.22, 0.52], [1.22, 1.48, 0.06])

  const brandBars = [0.25, 0.43, 0.62]
  brandBars.forEach((height, index) => {
    addBox(three, hub, cyan, [-0.18 + index * 0.18, 1.18 + height / 2, 0.62], [0.052, height, 0.055])
  })
  const suspension = standard(three, '#637b81', 0.42, 0.54)
  for (const side of [-1, 1]) {
    const curve = new three.CatmullRomCurve3([
      new three.Vector3(side * 0.9, 3.08, -1.5),
      new three.Vector3(side * 0.76, 3.36, -0.38),
      new three.Vector3(side * 0.65, 3.66, 1.08),
    ])
    root.add(new three.Mesh(new three.TubeGeometry(curve, 28, 0.018, 6, false), suspension))
  }
  return hub
}

export function FieldnotesEcosystem({ departments }: { departments: EcosystemDepartment[] }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const activeIndexRef = useRef<number | null>(null)
  const renderOnceRef = useRef<(() => void) | null>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [mobileFallback, setMobileFallback] = useState(false)
  const [renderFallback, setRenderFallback] = useState(false)
  const active = activeIndex === null ? null : departments[activeIndex]

  const chooseEnvironment = (index: number | null) => {
    activeIndexRef.current = index
    setActiveIndex(index)
    renderOnceRef.current?.()
  }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const mobileQuery = window.matchMedia('(max-width: 620px)')
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let loaded = false
    let disposed = false
    let visible = false
    let renderer: import('three').WebGLRenderer | null = null
    let resizeObserver: ResizeObserver | null = null
    let intersectionObserver: IntersectionObserver | null = null
    let cleanupCanvas: (() => void) | null = null
    let renderFrame: ((time: number) => void) | null = null
    setMobileFallback(mobileQuery.matches)

    const syncLoop = () => {
      if (!renderer || !renderFrame) return
      if (!visible || mobileQuery.matches || disposed) {
        renderer.setAnimationLoop(null)
        return
      }
      if (motionQuery.matches) {
        renderFrame(0)
        renderer.setAnimationLoop(null)
      } else {
        renderer.setAnimationLoop(renderFrame)
      }
    }

    const initialize = async () => {
      if (loaded || disposed || mobileQuery.matches) return
      loaded = true
      try {
        const three = await import('three')
        if (disposed || !stageRef.current || mobileQuery.matches) {
          loaded = false
          return
        }

        const canvasHost = document.createElement('div')
        canvasHost.className = 'fn-ecosystem-canvas'
        canvasHost.setAttribute('aria-hidden', 'true')
        stage.prepend(canvasHost)
        renderer = new three.WebGLRenderer({ antialias: window.devicePixelRatio <= 1.5, powerPreference: 'low-power' })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
        renderer.setSize(stage.clientWidth, stage.clientHeight, false)
        renderer.outputColorSpace = three.SRGBColorSpace
        renderer.toneMapping = three.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.15
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = three.PCFSoftShadowMap
        renderer.shadowMap.autoUpdate = false
        canvasHost.appendChild(renderer.domElement)

        const scene = new three.Scene()
        const background = new three.Color('#0d151b')
        scene.background = background
        scene.fog = new three.FogExp2(background, 0.022)
        const camera = new three.PerspectiveCamera(36, stage.clientWidth / Math.max(stage.clientHeight, 1), 0.1, 48)
        camera.position.set(0, 4.15, 8.5)
        camera.lookAt(0, 1.45, 0.25)

        scene.add(new three.HemisphereLight('#cadfe2', '#080e12', 2.25))
        scene.add(new three.AmbientLight('#89a0a4', 0.48))
        const keyLight = new three.DirectionalLight('#e3f0ed', 4.1)
        keyLight.position.set(-4.4, 7.5, 6.5)
        keyLight.castShadow = true
        keyLight.shadow.mapSize.set(1024, 1024)
        keyLight.shadow.camera.left = -7
        keyLight.shadow.camera.right = 7
        keyLight.shadow.camera.top = 7
        keyLight.shadow.camera.bottom = -3
        keyLight.shadow.bias = -0.0002
        keyLight.shadow.normalBias = 0.025
        keyLight.shadow.radius = 3
        scene.add(keyLight)
        const coolFill = new three.PointLight('#69aeca', 17, 16, 2)
        coolFill.position.set(4.3, 4.2, 1.1)
        scene.add(coolFill)
        const warmFill = new three.PointLight('#b99b70', 8, 13, 2)
        warmFill.position.set(-4.6, 2.9, -2.1)
        scene.add(warmFill)

        const world = new three.Group()
        scene.add(world)
        const floor = new three.Mesh(new three.PlaneGeometry(18, 12), standard(three, '#17242a', 0.78, 0.18))
        floor.rotation.x = -Math.PI / 2
        floor.position.set(0, -0.045, 0.2)
        floor.receiveShadow = true
        world.add(floor)
        const grid = new three.GridHelper(17, 34, '#263c44', '#1b2a31')
        grid.position.set(0, -0.025, 0.2)
        const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]
        gridMaterials.forEach((material) => {
          material.transparent = true
          material.opacity = 0.22
          material.depthWrite = false
        })
        world.add(grid)

        const frameMaterial = standard(three, '#1a282e', 0.46, 0.74)
        addBox(three, world, frameMaterial, [0, 3.08, -1.5], [8.7, 0.1, 0.14], true)
        addBox(three, world, frameMaterial, [-4.28, 1.56, -1.5], [0.11, 3.05, 0.14], true)
        addBox(three, world, frameMaterial, [4.28, 1.56, -1.5], [0.11, 3.05, 0.14], true)
        addBox(three, world, frameMaterial, [0, 2.78, -1.48], [7.5, 0.035, 0.035])

        const locations: [number, number, number][] = [[-3.02, 0, -0.36], [3.02, 0, -0.36], [0, 0, -2.1]]
        const environments = locations.map((location, index) => buildEnvironment(three, world, index, location))
        buildFieldnotesHub(three, world)
        const routes = [
          addCable(three, world, [[0, 0.08, 0.84], [-0.65, 0.08, 0.56], [-1.5, 0.08, -0.08], [-2.2, 0.08, -0.18]], '#79b9c7', 0.019),
          addCable(three, world, [[0, 0.08, 0.84], [0.65, 0.08, 0.56], [1.5, 0.08, -0.08], [2.2, 0.08, -0.18]], '#bda06e', 0.019),
          addCable(three, world, [[0, 0.08, 0.84], [0, 0.08, 0.2], [0, 0.08, -0.9], [0, 0.08, -1.72]], '#72b5d0', 0.021),
        ]
        const routeNodes = locations.map((location, index) => {
          const node = new three.Mesh(new three.BoxGeometry(0.11, 0.08, 0.11), lit(three, accents[index]))
          node.position.set(location[0] * 0.7, 0.13, location[2] * 0.7)
          node.castShadow = true
          node.userData.departmentIndex = index
          world.add(node)
          return node
        })

        const raycaster = new three.Raycaster()
        const pointer = new three.Vector2()
        let lookX = 0
        let lookY = 0
        let previousHover: number | null = null
        let elapsedSeconds = 0
        const clock = new three.Clock()
        const findDepartment = (object: import('three').Object3D | null) => {
          let node = object
          while (node) {
            if (typeof node.userData.departmentIndex === 'number') return node.userData.departmentIndex as number
            node = node.parent
          }
          return null
        }
        const updatePointer = (event: PointerEvent) => {
          const rect = renderer?.domElement.getBoundingClientRect()
          if (!rect) return
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          const hit = raycaster.intersectObjects(world.children, true).find((result) => findDepartment(result.object) !== null)
          const index = hit ? findDepartment(hit.object) : null
          if (index !== previousHover) {
            previousHover = index
            activeIndexRef.current = index
            setActiveIndex(index)
            if (renderer) renderer.shadowMap.needsUpdate = true
            if (motionQuery.matches) renderFrame?.(0)
          }
          if (renderer) renderer.domElement.style.cursor = index === null ? 'grab' : 'pointer'
          if (!motionQuery.matches) {
            const stageRect = stage.getBoundingClientRect()
            lookX = ((event.clientX - stageRect.left) / stageRect.width - 0.5) * 0.24
            lookY = ((event.clientY - stageRect.top) / stageRect.height - 0.5) * 0.08
          }
        }
        const clearPointer = () => {
          previousHover = null
          activeIndexRef.current = null
          setActiveIndex(null)
          if (renderer) renderer.domElement.style.cursor = 'grab'
          if (motionQuery.matches) renderFrame?.(0)
        }
        const activateEnvironment = (event: MouseEvent) => {
          const rect = renderer?.domElement.getBoundingClientRect()
          if (!rect) return
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          const hit = raycaster.intersectObjects(world.children, true).find((result) => findDepartment(result.object) !== null)
          const index = hit ? findDepartment(hit.object) : null
          if (index !== null) window.location.href = departments[index].href
        }
        const moveStage = () => { lookX = 0; lookY = 0 }
        renderer.domElement.addEventListener('pointermove', updatePointer)
        renderer.domElement.addEventListener('pointerleave', clearPointer)
        renderer.domElement.addEventListener('click', activateEnvironment)
        stage.addEventListener('pointerleave', moveStage)

        const resize = () => {
          if (!renderer) return
          const width = stage.clientWidth
          const height = stage.clientHeight
          if (!width || !height) return
          renderer.setSize(width, height, false)
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
          camera.aspect = width / height
          camera.updateProjectionMatrix()
          syncLoop()
        }
        resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(stage)

        renderFrame = (_time) => {
          if (!renderer) return
          if (!motionQuery.matches) {
            const delta = Math.min(clock.getDelta(), 0.05)
            elapsedSeconds += delta
            camera.position.x += (lookX - camera.position.x * 0.018) * 0.018
              camera.position.y += (4.15 + lookY - camera.position.y) * 0.015
            camera.lookAt(0, 1.45, 0.25)
          }
          environments.forEach((environment, index) => {
            const selected = activeIndexRef.current === index
            const target = selected ? 1.018 : 1
            const routeNode = routeNodes[index]
            if (motionQuery.matches) environment.scale.setScalar(target)
            else {
              environment.scale.x += (target - environment.scale.x) * 0.085
              environment.scale.y += (target - environment.scale.y) * 0.085
              environment.scale.z += (target - environment.scale.z) * 0.085
              routeNode.scale.x += ((selected ? 1.35 : 1) - routeNode.scale.x) * 0.085
              routeNode.scale.y += ((selected ? 1.35 : 1) - routeNode.scale.y) * 0.085
              routeNode.scale.z += ((selected ? 1.35 : 1) - routeNode.scale.z) * 0.085
            }
            if (motionQuery.matches) routeNode.scale.setScalar(selected ? 1.35 : 1)
            const areaLight = environment.userData.areaLight as PointLight
            areaLight.intensity = selected ? 2.4 : 0.9
            const materials = environment.userData.accentMaterials as import('three').MeshStandardMaterial[]
            materials.forEach((material) => { material.emissiveIntensity = selected ? 0.27 : 0.075 })
          })
          if (!motionQuery.matches) {
            routes.forEach(({ curve, packet }, index) => {
              packet.position.copy(curve.getPointAt((elapsedSeconds / 9 + index * 0.34) % 1))
            })
          }
          renderer.render(scene, camera)
        }
        renderOnceRef.current = () => renderFrame?.(0)
        renderer.shadowMap.needsUpdate = true
        cleanupCanvas = () => {
          renderer?.domElement.removeEventListener('pointermove', updatePointer)
          renderer?.domElement.removeEventListener('pointerleave', clearPointer)
          renderer?.domElement.removeEventListener('click', activateEnvironment)
          stage.removeEventListener('pointerleave', moveStage)
          scene.traverse((object) => {
            const renderable = object as import('three').Mesh
            if (renderable.geometry) renderable.geometry.dispose()
            if (renderable.material) {
              const materials = Array.isArray(renderable.material) ? renderable.material : [renderable.material]
              materials.forEach((material) => material.dispose())
            }
          })
          renderer?.dispose()
          renderer?.domElement.remove()
          canvasHost.remove()
          renderer = null
          renderOnceRef.current = null
        }
        syncLoop()
      } catch {
        if (!disposed) setRenderFallback(true)
      }
    }

    const syncBreakpoint = () => {
      setMobileFallback(mobileQuery.matches)
      if (mobileQuery.matches) {
        renderer?.setAnimationLoop(null)
        resizeObserver?.disconnect()
        resizeObserver = null
        cleanupCanvas?.()
        cleanupCanvas = null
        renderFrame = null
        loaded = false
      } else if (visible) initialize()
      syncLoop()
    }
    const syncMotion = () => syncLoop()
    mobileQuery.addEventListener('change', syncBreakpoint)
    motionQuery.addEventListener('change', syncMotion)
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting)
        if (visible) initialize()
        syncLoop()
      }, { rootMargin: '140px' })
      intersectionObserver.observe(stage)
    } else {
      visible = true
      initialize()
    }

    return () => {
      disposed = true
      mobileQuery.removeEventListener('change', syncBreakpoint)
      motionQuery.removeEventListener('change', syncMotion)
      intersectionObserver?.disconnect()
      resizeObserver?.disconnect()
      renderer?.setAnimationLoop(null)
      cleanupCanvas?.()
    }
  }, [departments])

  return <div
    className={'fn-ecosystem' + (mobileFallback || renderFallback ? ' is-static' : '')}
    onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) chooseEnvironment(null) }}
    onBlurCapture={(event) => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) chooseEnvironment(null) }}
  >
    <div className="fn-ecosystem-stage" ref={stageRef} role="img" aria-label="Interactive 3D scene connecting Linux, AWS Cloud, and Microsoft Azure through the Fieldnotes hub">
      {(mobileFallback || renderFallback) && <div className="fn-ecosystem-static" aria-hidden="true">
        <div className="fn-ecosystem-static-hub"><span>FIELDNOTES</span><small>Connected learning</small></div>
        <div className="fn-ecosystem-static-links"><i /><i /><i /></div>
        <div className="fn-ecosystem-static-nodes">{departments.map((department, index) => <span className={'fn-ecosystem-static-node fn-tone-' + index} key={department.id}><i />{department.name}</span>)}</div>
      </div>}
      {!mobileFallback && !renderFallback && <span className="fn-ecosystem-hub-label" aria-hidden="true"><b>Fieldnotes</b><small>shared technology hub</small></span>}
    </div>
    <div className="fn-ecosystem-info" aria-live="polite">
      <div><span className="fn-ecosystem-kicker">{active ? 'Department / ' + active.id : 'Three connected environments'}</span><h3>{active ? active.name : 'One platform. Three systems.'}</h3><p>{active ? active.description : 'Explore Linux systems, AWS cloud infrastructure, and Microsoft Azure through the Fieldnotes learning paths.'}</p></div>
      {active && <a href={active.href}>Explore {active.name}<ArrowUpRight size={14} /></a>}
    </div>
    <nav className="fn-ecosystem-options" aria-label="Explore a department">
      {departments.map((department, index) => <a
        className={'fn-ecosystem-option fn-tone-' + index + (activeIndex === index ? ' is-active' : '')}
        href={department.href}
        key={department.id}
        onFocus={() => chooseEnvironment(index)}
        onMouseEnter={() => chooseEnvironment(index)}
        onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          window.location.assign(department.href)
        }}
      ><span>{department.id}</span><b>{department.name}</b><ArrowUpRight size={13} /></a>)}
    </nav>
  </div>
}
