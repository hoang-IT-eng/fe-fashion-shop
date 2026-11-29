import { useEffect, useRef, useState } from 'react'
import { useThemeStore } from '../../store/useThemeStore'

interface MysteryVaultSceneProps {
  unsealed?: boolean
  tierSlug?: string
}

/**
 * Sculpted 3D Nocturne Mystery Vault Chest:
 * - Arched barrel-vaulted lid hinged at the back (zero sticking-out straps)
 * - Procedural smoked-walnut wood grain + brushed antique brass PBR maps
 * - Procedural studio PMREM environment for authentic metallic highlights
 * - Keyhole escutcheon, hinged lid hasp, corner reinforcements, side ring handles
 * - Theme-aware gallery backdrop (Atelier Light & Nocturne Dark)
 * - Keeps the painted fallback visible until WebGL renders its first frame
 */
export default function MysteryVaultScene({
  unsealed = false,
  tierSlug = 'inner-circle-chest',
}: MysteryVaultSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const unsealedRef = useRef(unsealed)
  unsealedRef.current = unsealed
  const theme = useThemeStore(s => s.theme)
  const [canvasReady, setCanvasReady] = useState(false)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    setCanvasReady(false)

    if (import.meta.env.MODE === 'test' || (typeof navigator !== 'undefined' && navigator.webdriver)) {
      return
    }

    let disposed = false
    let frameId = 0
    let cleanupFn: (() => void) | undefined

    void import('../../lib/threeVault')
      .then(THREE => {
        if (disposed || !mountRef.current) return
        try {
          const size = () =>
            [Math.max(container.clientWidth, 300), Math.max(container.clientHeight, 260)] as const
          let [width, height] = size()

          const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: 'default',
          })
          renderer.outputColorSpace = THREE.SRGBColorSpace
          renderer.toneMapping = THREE.ACESFilmicToneMapping
          renderer.toneMappingExposure = 1.12
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
          renderer.setSize(width, height)
          renderer.domElement.style.width = '100%'
          renderer.domElement.style.height = '100%'
          renderer.domElement.style.display = 'block'

          container.innerHTML = ''
          container.appendChild(renderer.domElement)

          const onContextLost = (ev: Event) => {
            ev.preventDefault()
            setCanvasReady(false)
          }
          renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

          const scene = new THREE.Scene()
          const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50)
          camera.position.set(0, 1.18, 5.15)
          camera.lookAt(0, -0.02, 0)

          const disposables: { dispose: () => void }[] = []
          const track = <T extends { dispose: () => void }>(item: T) => {
            disposables.push(item)
            return item
          }

          // --- Procedural studio PMREM environment for crisp brass & lacquer reflections ---
          const pmrem = new THREE.PMREMGenerator(renderer)
          const envScene = new THREE.Scene()
          envScene.background = new THREE.Color(0x16110e)
          const addEnvPanel = (
            color: number,
            pos: [number, number, number],
            scale: [number, number, number]
          ) => {
            const g = new THREE.PlaneGeometry(1, 1)
            const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
            const panel = new THREE.Mesh(g, m)
            panel.position.set(...pos)
            panel.scale.set(...scale)
            panel.lookAt(0, 0, 0)
            envScene.add(panel)
            return () => {
              g.dispose()
              m.dispose()
            }
          }
          const envCleanups = [
            addEnvPanel(0xfff1dc, [0, 6, 2], [9, 5, 1]),
            addEnvPanel(0xf5c88c, [-6, 2.5, 4], [5, 4, 1]),
            addEnvPanel(0xd8a066, [6, 2.5, -3], [5, 4, 1]),
            addEnvPanel(0x523624, [0, -5, 0], [10, 10, 1]),
          ]
          const envTarget = pmrem.fromScene(envScene, 0.04)
          scene.environment = envTarget.texture
          envCleanups.forEach(fn => fn())
          pmrem.dispose()
          track(envTarget)

          // --- Procedural smoked-walnut wood & brushed-brass CanvasTextures ---
          const makeWoodTextures = () => {
            const c = document.createElement('canvas')
            c.width = 512
            c.height = 512
            const ctx = c.getContext('2d')!
            const grad = ctx.createLinearGradient(0, 0, 0, 512)
            grad.addColorStop(0, '#3b2416')
            grad.addColorStop(0.5, '#4b2e1c')
            grad.addColorStop(1, '#341e12')
            ctx.fillStyle = grad
            ctx.fillRect(0, 0, 512, 512)

            // Fine wood grain fibers
            for (let y = 0; y < 512; y += 2) {
              const wave = Math.sin(y * 0.045) * 8 + Math.sin(y * 0.13) * 3
              const alpha = 0.04 + ((y * 19) % 11) * 0.009
              ctx.strokeStyle = y % 4 === 0 ? `rgba(20,10,5,${alpha * 1.4})` : `rgba(116,74,44,${alpha})`
              ctx.lineWidth = 1 + (y % 3 === 0 ? 0.6 : 0)
              ctx.beginPath()
              ctx.moveTo(0, y)
              ctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.7, 512, y)
              ctx.stroke()
            }
            // Subtle plank seams
            ctx.strokeStyle = 'rgba(14, 7, 4, 0.55)'
            ctx.lineWidth = 2
            for (const py of [128, 256, 384]) {
              ctx.beginPath()
              ctx.moveTo(0, py)
              ctx.lineTo(512, py)
              ctx.stroke()
            }
            const colorTex = track(new THREE.CanvasTexture(c))
            colorTex.colorSpace = THREE.SRGBColorSpace
            colorTex.wrapS = THREE.RepeatWrapping
            colorTex.wrapT = THREE.RepeatWrapping

            const bumpTex = track(new THREE.CanvasTexture(c))
            bumpTex.wrapS = THREE.RepeatWrapping
            bumpTex.wrapT = THREE.RepeatWrapping
            return { colorTex, bumpTex }
          }

          const makeBrassBump = () => {
            const c = document.createElement('canvas')
            c.width = 256
            c.height = 256
            const ctx = c.getContext('2d')!
            ctx.fillStyle = '#808080'
            ctx.fillRect(0, 0, 256, 256)
            for (let y = 0; y < 256; y++) {
              const v = 110 + ((y * 37) % 36)
              ctx.fillStyle = `rgb(${v},${v},${v})`
              ctx.fillRect(0, y, 256, 1)
            }
            const tex = track(new THREE.CanvasTexture(c))
            tex.wrapS = THREE.RepeatWrapping
            tex.wrapT = THREE.RepeatWrapping
            return tex
          }

          const makeShadowTex = () => {
            const c = document.createElement('canvas')
            c.width = 256
            c.height = 256
            const ctx = c.getContext('2d')!
            const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122)
            g.addColorStop(0, 'rgba(10, 6, 4, 0.46)')
            g.addColorStop(0.55, 'rgba(10, 6, 4, 0.18)')
            g.addColorStop(1, 'rgba(10, 6, 4, 0)')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, 256, 256)
            return track(new THREE.CanvasTexture(c))
          }

          const { colorTex: woodColor, bumpTex: woodBump } = makeWoodTextures()
          const brassBump = makeBrassBump()
          const shadowTex = makeShadowTex()

          // --- Balanced museum lighting ---
          scene.add(new THREE.HemisphereLight(0xfff0d9, 0x26170f, 0.9))
          scene.add(new THREE.AmbientLight(0x6e4e38, 0.35))

          const keyLight = new THREE.DirectionalLight(0xffe7c6, 2.3)
          keyLight.position.set(-3.4, 4.6, 4.2)
          scene.add(keyLight)

          const rimLight = new THREE.DirectionalLight(0xf2b574, 1.8)
          rimLight.position.set(3.8, 2.8, -3.5)
          scene.add(rimLight)

          const fillLight = new THREE.DirectionalLight(0xdcc2a4, 0.85)
          fillLight.position.set(2.8, 1.4, 3.6)
          scene.add(fillLight)

          const emberLight = new THREE.PointLight(0xffa74d, 1.2, 7, 1.6)
          emberLight.position.set(0, 0.25, 0.15)
          scene.add(emberLight)

          // --- Materials ---
          const brassHex =
            tierSlug === 'grail-vault'
              ? 0xe2b86d
              : tierSlug === 'initiate-box'
                ? 0xbba282
                : 0xcf9b58

          const woodMat = track(
            new THREE.MeshStandardMaterial({
              map: woodColor,
              bumpMap: woodBump,
              bumpScale: 0.025,
              roughness: 0.52,
              metalness: 0.08,
              envMapIntensity: 0.85,
            })
          )
          const darkWoodMat = track(
            new THREE.MeshStandardMaterial({
              color: 0x22130b,
              bumpMap: woodBump,
              bumpScale: 0.018,
              roughness: 0.62,
              metalness: 0.06,
              envMapIntensity: 0.7,
            })
          )
          const brassMat = track(
            new THREE.MeshStandardMaterial({
              color: brassHex,
              bumpMap: brassBump,
              bumpScale: 0.012,
              metalness: 0.86,
              roughness: 0.28,
              envMapIntensity: 1.35,
            })
          )
          const keyholeMat = track(
            new THREE.MeshStandardMaterial({
              color: 0x0b0806,
              roughness: 0.9,
              metalness: 0.1,
            })
          )
          const glowMat = track(
            new THREE.MeshBasicMaterial({
              color: 0xffb35c,
              transparent: true,
              opacity: 0.22,
            })
          )

          // --- Chest assembly ---
          const chest = new THREE.Group()
          chest.rotation.y = -0.26
          scene.add(chest)

          // Soft contact shadow under the chest
          const shadowPlane = new THREE.Mesh(
            track(new THREE.PlaneGeometry(3.6, 2.5)),
            track(
              new THREE.MeshBasicMaterial({
                map: shadowTex,
                transparent: true,
                depthWrite: false,
              })
            )
          )
          shadowPlane.rotation.x = -Math.PI / 2
          shadowPlane.position.y = -0.96
          chest.add(shadowPlane)

          // Core dimensions
          const W = 2.26
          const H = 1.02
          const D = 1.42
          const R = D / 2 // 0.71
          const ARCH_SCALE = 0.68 // refined barrel vault height (~0.48)

          // Lower body box (bottom at -0.82, top at +0.20)
          const bodyY = -0.31
          const base = new THREE.Mesh(track(new THREE.BoxGeometry(W, H, D)), woodMat)
          base.position.y = bodyY
          chest.add(base)

          // Molded plinth & 4 brass corner feet
          const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(W + 0.12, 0.11, D + 0.12)), darkWoodMat)
          plinth.position.y = -0.83
          chest.add(plinth)

          const footGeo = track(new THREE.BoxGeometry(0.22, 0.09, 0.22))
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const foot = new THREE.Mesh(footGeo, brassMat)
              foot.position.set(sx * (W / 2 - 0.04), -0.89, sz * (D / 2 - 0.04))
              chest.add(foot)
            }
          }

          // Recessed front/back carved inset panels for architectural depth
          const insetGeo = track(new THREE.BoxGeometry(1.16, 0.64, 0.03))
          for (const sz of [-1, 1]) {
            const panel = new THREE.Mesh(insetGeo, darkWoodMat)
            panel.position.set(0, bodyY - 0.03, sz * (D / 2 + 0.002))
            chest.add(panel)
          }

          // Vertical brass corner pillars
          const cornerGeo = track(new THREE.BoxGeometry(0.11, H + 0.02, 0.11))
          for (const sx of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const corner = new THREE.Mesh(cornerGeo, brassMat)
              corner.position.set(sx * (W / 2 - 0.02), bodyY, sz * (D / 2 - 0.02))
              chest.add(corner)
            }
          }

          // Two main vertical brass straps on lower body (aligned cleanly with lid arches)
          const strapPositions = [-0.66, 0.66]
          const bodyStrapGeo = track(new THREE.BoxGeometry(0.14, H + 0.02, D + 0.055))
          const rivetGeo = track(new THREE.SphereGeometry(0.024, 8, 8))
          for (const x of strapPositions) {
            const strap = new THREE.Mesh(bodyStrapGeo, brassMat)
            strap.position.set(x, bodyY, 0)
            chest.add(strap)
            for (const ry of [-0.62, -0.32, 0.0]) {
              for (const sz of [-1, 1]) {
                const rivet = new THREE.Mesh(rivetGeo, brassMat)
                rivet.position.set(x, ry, sz * (D / 2 + 0.034))
                chest.add(rivet)
              }
            }
          }

          // Upper brass collar around the chest opening
          const collar = new THREE.Mesh(track(new THREE.BoxGeometry(W + 0.08, 0.075, D + 0.08)), brassMat)
          collar.position.y = 0.185
          chest.add(collar)

          // Glowing ember interior
          const innerGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(W - 0.18, D - 0.18)), glowMat)
          innerGlow.rotation.x = -Math.PI / 2
          innerGlow.position.y = 0.21
          chest.add(innerGlow)

          // Side drop-ring handles
          const handlePlateGeo = track(new THREE.BoxGeometry(0.04, 0.2, 0.3))
          const handleRingGeo = track(new THREE.TorusGeometry(0.13, 0.024, 10, 24))
          for (const sx of [-1, 1]) {
            const plate = new THREE.Mesh(handlePlateGeo, brassMat)
            plate.position.set(sx * (W / 2 + 0.018), bodyY + 0.02, 0)
            chest.add(plate)
            const ring = new THREE.Mesh(handleRingGeo, brassMat)
            ring.rotation.y = Math.PI / 2
            ring.rotation.x = sx * 0.15
            ring.position.set(sx * (W / 2 + 0.055), bodyY - 0.09, 0)
            chest.add(ring)
          }

          // Sculpted keyhole escutcheon on front of base
          const escutcheon = new THREE.Group()
          escutcheon.position.set(0, 0.02, D / 2 + 0.045)
          chest.add(escutcheon)

          const shieldMain = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 0.34, 0.04)), brassMat)
          escutcheon.add(shieldMain)
          const shieldBevel = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.26, 0.055)), brassMat)
          escutcheon.add(shieldBevel)
          const keyholeTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 14)), keyholeMat)
          keyholeTop.rotation.x = Math.PI / 2
          keyholeTop.position.set(0, 0.03, 0.016)
          escutcheon.add(keyholeTop)
          const keyholeSlot = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.1, 0.04)), keyholeMat)
          keyholeSlot.position.set(0, -0.035, 0.016)
          escutcheon.add(keyholeSlot)

          // --- Arched / Barrel-Vaulted Lid (hinged at back edge z = -D/2) ---
          const lidPivot = new THREE.Group()
          lidPivot.position.set(0, 0.22, -D / 2)
          chest.add(lidPivot)

          // Lid base rim
          const lidRim = new THREE.Mesh(track(new THREE.BoxGeometry(W + 0.08, 0.06, D + 0.08)), brassMat)
          lidRim.position.set(0, 0.02, D / 2)
          lidPivot.add(lidRim)

          // Barrel-vaulted wooden arch: CylinderGeometry rotated around Z by +PI/2 so theta [0..PI] arches upward (+Y)
          const lidArchGeo = track(new THREE.CylinderGeometry(R, R, W, 32, 1, false, 0, Math.PI))
          const lidArch = new THREE.Mesh(lidArchGeo, woodMat)
          lidArch.scale.set(ARCH_SCALE, 1, 1)
          lidArch.rotation.z = Math.PI / 2
          lidArch.position.set(0, 0.035, D / 2)
          lidPivot.add(lidArch)

          // Underside dark liner so opening the lid never reveals hollow geometry
          const lidUnder = new THREE.Mesh(track(new THREE.PlaneGeometry(W, D)), darkWoodMat)
          lidUnder.rotation.x = Math.PI / 2
          lidUnder.position.set(0, 0.03, D / 2)
          lidPivot.add(lidUnder)

          // Flush curved brass bands hugging the barrel arch (both main straps + end edge trim)
          const makeArchBand = (xPos: number, bandWidth: number) => {
            const bandGeo = track(
              new THREE.CylinderGeometry(R + 0.026, R + 0.026, bandWidth, 32, 1, true, 0, Math.PI)
            )
            const band = new THREE.Mesh(bandGeo, brassMat)
            band.scale.set(ARCH_SCALE, 1, 1)
            band.rotation.z = Math.PI / 2
            band.position.set(xPos, 0.035, D / 2)
            lidPivot.add(band)
          }
          makeArchBand(-0.66, 0.145)
          makeArchBand(0.66, 0.145)
          makeArchBand(-W / 2 + 0.045, 0.1)
          makeArchBand(W / 2 - 0.045, 0.1)

          // Hinged brass clasp/hasp on front center of lid
          const hasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.17, 0.24, 0.055)), brassMat)
          hasp.position.set(0, 0.06, D + 0.05)
          lidPivot.add(hasp)
          const haspPin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 14)), brassMat)
          haspPin.rotation.x = Math.PI / 2
          haspPin.position.set(0, 0.04, D + 0.068)
          lidPivot.add(haspPin)

          // --- Ambient & unseal golden ember motes ---
          const N = 90
          const pos = new Float32Array(N * 3)
          const speed = new Float32Array(N)
          const resetSpark = (i: number, y = Math.random() * 2.2) => {
            pos[i * 3] = (Math.random() - 0.5) * 1.9
            pos[i * 3 + 1] = 0.12 + y
            pos[i * 3 + 2] = (Math.random() - 0.5) * 1.0
            speed[i] = 0.003 + Math.random() * 0.007
          }
          for (let i = 0; i < N; i++) resetSpark(i)
          const sparkGeo = track(new THREE.BufferGeometry())
          sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
          const sparkMat = track(
            new THREE.PointsMaterial({
              color: 0xe8a85c,
              size: 0.045,
              transparent: true,
              opacity: 0.22,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            })
          )
          const sparks = new THREE.Points(sparkGeo, sparkMat)
          chest.add(sparks)

          // --- Pointer parallax & resize/visibility observers ---
          let pointerX = 0
          let pointerY = 0
          const onMove = (e: PointerEvent) => {
            pointerX = (e.clientX / window.innerWidth - 0.5) * 0.75
            pointerY = (e.clientY / window.innerHeight - 0.5) * 0.18
          }
          window.addEventListener('pointermove', onMove, { passive: true })

          const onResize = () => {
            ;[width, height] = size()
            renderer.setSize(width, height)
            camera.aspect = width / height
            camera.updateProjectionMatrix()
          }
          const ro = new ResizeObserver(onResize)
          ro.observe(container)

          let visible = true
          const io = new IntersectionObserver(
            ([e]) => {
              visible = e.isIntersecting
              if (visible && !frameId) frameId = requestAnimationFrame(animate)
            },
            { threshold: 0.01 }
          )
          io.observe(container)

          let t = 0
          let markedReady = false
          const animate = () => {
            frameId = 0
            if (disposed || !visible || document.hidden) return
            t += 0.016
            const open = unsealedRef.current
            const targetRotY = -0.24 + Math.sin(t * 0.38) * 0.22 + pointerX * 0.45
            chest.rotation.y += (targetRotY - chest.rotation.y) * 0.045
            chest.rotation.x += (pointerY * 0.25 - chest.rotation.x) * 0.045
            chest.position.y = Math.sin(t * 0.95) * 0.032

            lidPivot.rotation.x += ((open ? -0.96 : 0) - lidPivot.rotation.x) * 0.06
            emberLight.intensity += ((open ? 5.6 : 1.1) - emberLight.intensity) * 0.06
            glowMat.opacity += ((open ? 0.92 : 0.16) - glowMat.opacity) * 0.06
            sparkMat.opacity += ((open ? 0.85 : 0.22) - sparkMat.opacity) * 0.04

            for (let i = 0; i < N; i++) {
              pos[i * 3 + 1] += speed[i]
              pos[i * 3] += Math.sin(t * 1.8 + i) * 0.0012
              if (pos[i * 3 + 1] > 2.4) resetSpark(i, 0)
            }
            sparkGeo.attributes.position.needsUpdate = true

            renderer.render(scene, camera)
            if (!markedReady) {
              markedReady = true
              setCanvasReady(true)
            }
            frameId = requestAnimationFrame(animate)
          }

          const onVis = () => {
            if (!document.hidden && visible && !frameId) frameId = requestAnimationFrame(animate)
          }
          document.addEventListener('visibilitychange', onVis)
          animate()

          cleanupFn = () => {
            renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
            window.removeEventListener('pointermove', onMove)
            document.removeEventListener('visibilitychange', onVis)
            ro.disconnect()
            io.disconnect()
            cancelAnimationFrame(frameId)
            disposables.forEach(d => d.dispose())
            renderer.dispose()
          }
        } catch {
          setCanvasReady(false)
        }
      })
      .catch(() => setCanvasReady(false))

    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      cleanupFn?.()
    }
  }, [tierSlug])

  const stageBackdrop =
    theme === 'light'
      ? 'bg-[radial-gradient(ellipse_78%_68%_at_50%_54%,rgba(253,249,242,0.96),rgba(232,223,208,0.98)_78%)]'
      : 'bg-[radial-gradient(ellipse_75%_65%_at_50%_58%,rgba(224,158,92,0.24),rgba(11,9,8,0.96)_75%)]'

  return (
    <div className={`relative h-[300px] w-full overflow-hidden rounded md:h-[360px] ${stageBackdrop}`}>
      {/* Fallback painted chest stays visible until WebGL renders its first frame or on context loss */}
      <img
        src="/images/enigma/mystery-chest.jpg"
        alt="The sealed Nocturne chest"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          canvasReady ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      />
      <div ref={mountRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  )
}
