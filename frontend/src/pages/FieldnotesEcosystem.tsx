import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'

export interface EcosystemDepartment {
  id: string
  name: string
  description: string
  href: string
}

const accents = ['#9bceb5', '#e8a458', '#83c3e2']

function makeMaterial(three: typeof import('three'), color: string, roughness = 0.64, metalness = 0.12) {
  return new three.MeshStandardMaterial({ color, roughness, metalness, emissive: color, emissiveIntensity: 0.035 })
}

function addMesh(
  three: typeof import('three'),
  parent: import('three').Object3D,
  geometry: import('three').BufferGeometry,
  material: import('three').Material,
  position: [number, number, number],
  rotation: [number, number, number] = [0, 0, 0],
) {
  const part = new three.Mesh(geometry, material)
  part.position.set(position[0], position[1], position[2])
  part.rotation.set(rotation[0], rotation[1], rotation[2])
  part.castShadow = true
  part.receiveShadow = true
  parent.add(part)
  return part
}

function makeBox(three: typeof import('three'), parent: import('three').Object3D, material: import('three').Material, position: [number, number, number], size: [number, number, number], rotation?: [number, number, number]) {
  return addMesh(three, parent, new three.BoxGeometry(size[0], size[1], size[2]), material, position, rotation)
}

function makeBall(three: typeof import('three'), parent: import('three').Object3D, material: import('three').Material, position: [number, number, number], radius: number, segments = 16) {
  return addMesh(three, parent, new three.SphereGeometry(radius, segments, Math.max(8, Math.floor(segments * 0.65))), material, position)
}

function buildDepartment(three: typeof import('three'), root: import('three').Group, index: number, position: [number, number, number]) {
  const accent = accents[index]
  const group = new three.Group()
  group.position.set(position[0], position[1], position[2])
  group.scale.setScalar(1.3)
  group.userData.departmentIndex = index
  group.userData.floatPhase = index * 1.8
  group.userData.baseY = position[1]
  group.userData.accentMaterials = []
  root.add(group)

  const dark = makeMaterial(three, '#172630', 0.58, 0.28)
  const face = makeMaterial(three, '#263944', 0.68, 0.18)
  const accentMaterial = makeMaterial(three, accent, 0.4, 0.25)
  const softAccent = makeMaterial(three, accent, 0.5, 0.14)
  const neutral = makeMaterial(three, '#91a7ad', 0.58, 0.24)
  group.userData.accentMaterials.push(accentMaterial, softAccent)

  const shadow = new three.Mesh(
    new three.CircleGeometry(1.05, 40),
    new three.MeshBasicMaterial({ color: '#02070a', transparent: true, opacity: 0.42, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.045
  group.add(shadow)

  addMesh(three, group, new three.CylinderGeometry(0.96, 1.04, 0.13, 10), dark, [0, 0.04, 0])
  const deck = addMesh(three, group, new three.CylinderGeometry(0.88, 0.9, 0.045, 10), face, [0, 0.13, 0])
  const rim = addMesh(three, group, new three.TorusGeometry(0.91, 0.018, 6, 44), accentMaterial, [0, 0.165, 0])
  rim.rotation.x = Math.PI / 2
  deck.userData.departmentIndex = index

  if (index === 0) {
    // Linux: a pair of physical server racks with service lights and terminal panels.
    for (let rack = 0; rack < 2; rack += 1) {
      const x = rack === 0 ? -0.27 : 0.27
      makeBox(three, group, dark, [x, 0.58, -0.02], [0.38, 0.76, 0.42])
      makeBox(three, group, face, [x, 0.58, 0.205], [0.31, 0.66, 0.025])
      for (let slot = 0; slot < 4; slot += 1) {
        const y = 0.32 + slot * 0.16
        makeBox(three, group, dark, [x, y, 0.225], [0.22, 0.075, 0.025])
        makeBall(three, group, accentMaterial, [x - 0.105, y, 0.246], 0.018, 8)
        makeBall(three, group, neutral, [x - 0.045, y, 0.246], 0.012, 8)
      }
    }
    makeBox(three, group, dark, [0, 1.03, 0.02], [0.72, 0.08, 0.46])
    makeBox(three, group, dark, [0, 1.25, -0.13], [0.52, 0.31, 0.07])
    makeBox(three, group, accentMaterial, [0, 1.25, -0.09], [0.37, 0.012, 0.012])
    makeBox(three, group, softAccent, [-0.09, 1.19, -0.09], [0.19, 0.012, 0.012])
  } else if (index === 1) {
    // AWS: a service cloud over connected compute nodes and a storage volume.
    const cloud = new three.Group()
    group.add(cloud)
    makeBall(three, cloud, softAccent, [-0.2, 0.86, -0.06], 0.24, 18)
    makeBall(three, cloud, accentMaterial, [0.03, 0.97, -0.04], 0.29, 18)
    makeBall(three, cloud, softAccent, [0.27, 0.85, -0.03], 0.2, 16)
    makeBox(three, group, dark, [-0.43, 0.38, -0.12], [0.28, 0.3, 0.28])
    makeBox(three, group, dark, [0, 0.39, -0.12], [0.32, 0.32, 0.3])
    makeBox(three, group, dark, [0.43, 0.38, -0.12], [0.28, 0.3, 0.28])
    makeBox(three, group, accentMaterial, [-0.43, 0.4, 0.035], [0.12, 0.016, 0.012])
    makeBox(three, group, softAccent, [0, 0.4, 0.04], [0.12, 0.016, 0.012])
    makeBox(three, group, accentMaterial, [0.43, 0.4, 0.035], [0.12, 0.016, 0.012])
    addMesh(three, group, new three.CylinderGeometry(0.13, 0.13, 0.4, 16), face, [0, 0.38, 0.36])
    addMesh(three, group, new three.CylinderGeometry(0.135, 0.135, 0.025, 16), accentMaterial, [0, 0.59, 0.36])
    for (const x of [-0.43, 0, 0.43]) {
      const wire = addMesh(three, group, new three.CylinderGeometry(0.009, 0.009, 0.24, 6), accentMaterial, [x * 0.66, 0.7, 0.16])
      wire.rotation.z = x * 0.55
    }
  } else {
    // Azure: virtual machines linked by a network ring and a distinct identity shield.
    const vmPositions: [number, number, number][] = [[-0.38, 0.46, -0.12], [0.02, 0.57, -0.12], [0.4, 0.46, -0.12]]
    vmPositions.forEach((vm, vmIndex) => {
      makeBox(three, group, dark, vm, [0.27, 0.31, 0.28], [0, vmIndex * 0.18, 0])
      makeBox(three, group, vmIndex === 1 ? accentMaterial : softAccent, [vm[0], vm[1] + 0.05, 0.035], [0.13, 0.018, 0.014])
    })
    addMesh(three, group, new three.TorusGeometry(0.59, 0.014, 6, 36), accentMaterial, [0, 0.42, 0])
    const identity = new three.Group()
    identity.position.set(0, 0.99, 0.23)
    group.add(identity)
    addMesh(three, identity, new three.CylinderGeometry(0.16, 0.16, 0.07, 6), softAccent, [0, 0, 0])
    addMesh(three, identity, new three.TorusGeometry(0.075, 0.014, 6, 20), accentMaterial, [0, 0.08, 0.03])
    makeBall(three, identity, accentMaterial, [0, -0.015, 0.07], 0.025, 8)
  }
  return group
}

export function FieldnotesEcosystem({ departments }: { departments: EcosystemDepartment[] }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [mobileFallback, setMobileFallback] = useState(false)
  const [renderFallback, setRenderFallback] = useState(false)
  const active = activeIndex === null ? null : departments[activeIndex]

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

        renderer = new three.WebGLRenderer({ alpha: true, antialias: window.devicePixelRatio <= 1.5, powerPreference: 'low-power' })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
        renderer.setSize(stage.clientWidth, stage.clientHeight)
        renderer.outputColorSpace = three.SRGBColorSpace
        renderer.shadowMap.enabled = false
        canvasHost.appendChild(renderer.domElement)
        const scene = new three.Scene()
        const camera = new three.PerspectiveCamera(34, stage.clientWidth / Math.max(stage.clientHeight, 1), 0.1, 40)
        camera.position.set(0, 4.05, 7.8)
        camera.lookAt(0, 0.35, 0)
        scene.add(new three.HemisphereLight('#cbe2ee', '#111a21', 2.0))
        const keyLight = new three.DirectionalLight('#eff7f7', 2.5)
        keyLight.position.set(-3, 7, 6)
        scene.add(keyLight)
        const rimLight = new three.PointLight('#79bdd0', 8, 14, 2)
        rimLight.position.set(3.4, 3.3, 1.4)
        scene.add(rimLight)

        const root = new three.Group()
        scene.add(root)
        addMesh(three, root, new three.CylinderGeometry(0.61, 0.7, 0.16, 10), makeMaterial(three, '#233640', 0.43, 0.4), [0, 0.82, 0])
        const hubRim = addMesh(three, root, new three.TorusGeometry(0.6, 0.018, 8, 56), makeMaterial(three, '#a7d5c7', 0.3, 0.45), [0, 0.92, 0])
        hubRim.rotation.x = Math.PI / 2
        const centerCore = addMesh(three, root, new three.IcosahedronGeometry(0.44, 1), makeMaterial(three, '#c9e2e0', 0.27, 0.55), [0, 1.33, 0])
        const coreRing = addMesh(three, root, new three.TorusGeometry(0.69, 0.018, 8, 64), makeMaterial(three, '#93d0c2', 0.3, 0.45), [0, 1.33, 0], [Math.PI / 2.8, 0.12, 0.28])
        const secondRing = addMesh(three, root, new three.TorusGeometry(0.82, 0.009, 6, 64), makeMaterial(three, '#80aac0', 0.38, 0.25), [0, 1.33, 0], [0.14, 0, 0])
        coreRing.userData.centralAccent = true
        secondRing.userData.centralAccent = true
        centerCore.userData.centralAccent = true
        const positions: [number, number, number][] = [[-2.65, 0, -1.2], [2.65, 0, -1.2], [0, -0.2, 1.75]]
        const envGroups = positions.map((position, index) => buildDepartment(three, root, index, position))
        const curves = positions.map((position, index) => {
          const start = new three.Vector3(0, 1.22, 0)
          const end = new three.Vector3(position[0] * 0.72, position[1] + 0.35, position[2] * 0.72)
          const mid = new three.Vector3(end.x * 0.46, 0.58, end.z * 0.46)
          const curve = new three.CatmullRomCurve3([start, mid, end])
          addMesh(three, root, new three.TubeGeometry(curve, 40, 0.018, 6, false), makeMaterial(three, '#66848c', 0.44, 0.2), [0, 0, 0])
          const dot = addMesh(three, root, new three.SphereGeometry(0.052, 10, 8), makeMaterial(three, accents[index], 0.3, 0.18), [0, 0, 0])
          return { curve, dot }
        })

        const raycaster = new three.Raycaster()
        const pointer = new three.Vector2()
        let hoveredIndex: number | null = null
        const findDepartment = (target: import('three').Object3D | null) => {
          let node = target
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
          const intersection = raycaster.intersectObjects(root.children, true).find((hit) => findDepartment(hit.object) !== null)
          const nextIndex = intersection ? findDepartment(intersection.object) : null
          if (nextIndex !== hoveredIndex) {
            hoveredIndex = nextIndex
            setActiveIndex(nextIndex)
            if (motionQuery.matches) renderFrame?.(0)
          }
          if (renderer) renderer.domElement.style.cursor = nextIndex === null ? 'grab' : 'pointer'
        }
        const leaveCanvas = () => {
          hoveredIndex = null
          setActiveIndex(null)
          if (renderer) renderer.domElement.style.cursor = 'grab'
        }
        const activateCanvas = (event: MouseEvent) => {
          const rect = renderer?.domElement.getBoundingClientRect()
          if (!rect) return
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          const intersection = raycaster.intersectObjects(root.children, true).find((hit) => findDepartment(hit.object) !== null)
          const index = intersection ? findDepartment(intersection.object) : null
          if (index !== null) window.location.href = departments[index].href
        }
        renderer.domElement.addEventListener('pointermove', updatePointer)
        renderer.domElement.addEventListener('pointerleave', leaveCanvas)
        renderer.domElement.addEventListener('click', activateCanvas)

        const clock = new three.Clock()
        let lookX = 0
        let lookY = 0
        const moveCamera = (event: PointerEvent) => {
          if (motionQuery.matches || mobileQuery.matches) return
          const rect = stage.getBoundingClientRect()
          lookX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.34
          lookY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.12
        }
        const resetCamera = () => { lookX = 0; lookY = 0 }
        stage.addEventListener('pointermove', moveCamera)
        stage.addEventListener('pointerleave', resetCamera)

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

        renderFrame = (time) => {
          if (!renderer) return
          const elapsed = motionQuery.matches ? 0 : (time || clock.getElapsedTime() * 1000) / 1000
          if (!motionQuery.matches) {
            camera.position.x += (lookX - camera.position.x * 0.035) * 0.012
            camera.position.y += (4.05 + lookY - camera.position.y) * 0.018
            camera.lookAt(0, 0.35, 0)
          }
          envGroups.forEach((group, index) => {
            const isActive = hoveredIndex === index
            const targetScale = isActive ? 1.38 : 1.3
            if (motionQuery.matches) {
              group.scale.setScalar(targetScale)
              group.position.y = group.userData.baseY
            } else {
              group.scale.x += (targetScale - group.scale.x) * 0.085
              group.scale.y += (targetScale - group.scale.y) * 0.085
              group.scale.z += (targetScale - group.scale.z) * 0.085
              group.position.y = group.userData.baseY + Math.sin(elapsed * 0.68 + group.userData.floatPhase) * 0.035
            }
            const materials = group.userData.accentMaterials as import('three').MeshStandardMaterial[]
            materials.forEach((material) => { material.emissiveIntensity = isActive ? 0.32 : 0.035 })
          })
          if (!motionQuery.matches) {
            curves.forEach(({ curve, dot }, index) => {
              dot.position.copy(curve.getPointAt((elapsed * 0.1 + index * 0.34) % 1))
            })
            coreRing.rotation.z = elapsed * 0.1
            secondRing.rotation.y = -elapsed * 0.08
          }
          renderer.render(scene, camera)
        }
        cleanupCanvas = () => {
          renderer?.domElement.removeEventListener('pointermove', updatePointer)
          renderer?.domElement.removeEventListener('pointerleave', leaveCanvas)
          renderer?.domElement.removeEventListener('click', activateCanvas)
          stage.removeEventListener('pointermove', moveCamera)
          stage.removeEventListener('pointerleave', resetCamera)
          scene.traverse((object) => {
            const mesh = object as import('three').Mesh
            if (mesh.geometry) mesh.geometry.dispose()
            if (mesh.material) {
              const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
              materials.forEach((material) => material.dispose())
            }
          })
          renderer?.dispose()
          renderer?.domElement.remove()
          canvasHost.remove()
          renderer = null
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
    const mediaChanged = () => syncLoop()
    mobileQuery.addEventListener('change', syncBreakpoint)
    motionQuery.addEventListener('change', mediaChanged)
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting)
        if (visible) initialize()
        syncLoop()
      }, { rootMargin: '120px' })
      intersectionObserver.observe(stage)
    } else {
      visible = true
      initialize()
    }

    return () => {
      disposed = true
      mobileQuery.removeEventListener('change', syncBreakpoint)
      motionQuery.removeEventListener('change', mediaChanged)
      intersectionObserver?.disconnect()
      resizeObserver?.disconnect()
      renderer?.setAnimationLoop(null)
      cleanupCanvas?.()
    }
  }, [departments])

  return <div className={'fn-ecosystem' + (mobileFallback || renderFallback ? ' is-static' : '')}>
    <div className="fn-ecosystem-stage" ref={stageRef} aria-label="Interactive Fieldnotes technology ecosystem">
      {!mobileFallback && !renderFallback && <div className="fn-ecosystem-canvas-placeholder" aria-hidden="true" />}
      {(mobileFallback || renderFallback) && <div className="fn-ecosystem-static" aria-hidden="true">
        <div className="fn-ecosystem-static-hub"><span>FIELDNOTES</span><small>Connected learning</small></div>
        <div className="fn-ecosystem-static-links"><i /><i /><i /></div>
        <div className="fn-ecosystem-static-nodes">{departments.map((department, index) => <span className={'fn-ecosystem-static-node fn-tone-' + index} key={department.id}><i />{department.name}</span>)}</div>
      </div>}
      <span className="fn-ecosystem-hub-label" aria-hidden="true"><b>Fieldnotes</b><small>knowledge hub</small></span>
    </div>
    <div className="fn-ecosystem-info" aria-live="polite">
      <div><span className="fn-ecosystem-kicker">{active ? 'Department / ' + active.id : 'Three connected environments'}</span><h3>{active ? active.name : 'One platform. Three systems.'}</h3><p>{active ? active.description : 'Explore Linux systems, AWS cloud infrastructure, and Microsoft Azure through the Fieldnotes learning paths.'}</p></div>
      {active && <a href={active.href}>Explore {active.name}<ArrowUpRight size={14} /></a>}
    </div>
    <nav className="fn-ecosystem-options" aria-label="Explore a department">
      {departments.map((department, index) => <a className={'fn-ecosystem-option fn-tone-' + index + (activeIndex === index ? ' is-active' : '')} href={department.href} key={department.id} onFocus={() => setActiveIndex(index)} onMouseEnter={() => setActiveIndex(index)} onMouseLeave={() => setActiveIndex(null)}><span>{department.id}</span><b>{department.name}</b><ArrowUpRight size={13} /></a>)}
    </nav>
  </div>
}
