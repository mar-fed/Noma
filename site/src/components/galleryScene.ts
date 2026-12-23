// Based on https://github.com/houmahani/codrops-depth-gallery (MIT).
// See public/depth-gallery-license.txt.
import {
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from 'three'

type Slide = {
  frame: HTMLElement
  bg: HTMLElement
  x: number
  y: number
  width: number
  height: number
  opacity: number
}

const gap = 5
const fov = 45

// Изображение уже выбрано браузером через srcset / picture. При повороте
// меняем текстуру только после загрузки нового варианта.
function surface(
  container: HTMLElement,
  geometry: PlaneGeometry,
  warm: (map: Texture<HTMLImageElement>) => void,
  schedule: () => void,
) {
  const image = container.querySelector('img')!
  const map = new Texture<HTMLImageElement>()
  map.colorSpace = SRGBColorSpace
  const material = new MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  const mesh = new Mesh(geometry, material)
  // naturalWidth у элемента с srcset учитывает плотность CSS. WebGL
  // требует размер декодированного файла, поэтому берём тот же URL без sizes.
  let pending: HTMLImageElement | undefined
  function load() {
    const url = image.currentSrc
    if (
      !url ||
      !image.naturalWidth ||
      pending?.src === url ||
      map.image?.src === url
    )
      return
    const raw = new Image()
    pending = raw
    raw.onload = () => {
      if (pending !== raw) return
      pending = undefined
      if (map.image) map.dispose()
      map.image = raw
      map.needsUpdate = true
      warm(map)
      schedule()
    }
    raw.onerror = () => {
      if (pending === raw) pending = undefined
    }
    raw.src = url
  }
  image.addEventListener('load', load)
  if (image.complete) load()
  function sync(aspect: number) {
    if (!map.image) return false
    const ratio = map.image.naturalWidth / map.image.naturalHeight
    map.repeat.set(Math.min(1, aspect / ratio), Math.min(1, ratio / aspect))
    map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2)
    return true
  }
  return {
    mesh,
    material,
    image,
    sync,
    dispose() {
      image.removeEventListener('load', load)
      pending = undefined
      map.dispose()
      material.dispose()
    },
  }
}

// Радиусы и время берём из того же PhotoMask, что и у Liquid Marble.
// Пятна вычисляются в координатах текстуры и движутся вместе с плоскостью.
function attachReveal(root: HTMLElement, material: MeshBasicMaterial) {
  const circles = [...root.querySelectorAll<SVGCircleElement>('mask circle')]
  const drops = circles.map(
    (c) => new Vector3(c.cx.baseVal.value, c.cy.baseVal.value, 0),
  )
  const enabled = { value: false }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDrops = { value: drops }
    shader.uniforms.uOpening = enabled
    shader.fragmentShader =
      `
      uniform vec3 uDrops[${drops.length}];
      uniform bool uOpening;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      if (uOpening) {
        vec2 point = vec2(vMapUv.x, 1.0-vMapUv.y)*vec2(250.0*666.0/826.0,250.0);
        float coverage=0.0;
        for(int i=0;i<${drops.length};++i){
          vec3 drop=uDrops[i];
          float d=distance(point,drop.xy)-drop.z;
          float alpha=smoothstep(-16.0,16.0,-d)*smoothstep(0.0,8.0,drop.z);
          coverage+=alpha*(1.0-coverage);
        }
        diffuseColor.a*=smoothstep(10.0/24.0,11.0/24.0,coverage);
      }
    `,
      )
  }
  return (opening: boolean) => {
    enabled.value = opening
    if (!opening) return
    circles.forEach((circle, i) => {
      const transform = getComputedStyle(circle).transform
      const scale =
        transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a
      drops[i].z = circle.r.baseVal.value * scale
    })
  }
}

export function createGalleryScene(
  root: HTMLElement,
  slides: Slide[],
  schedule: () => void,
) {
  const canvas = root.querySelector('canvas')!
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.autoClear = false
  renderer.setClearColor(0x0b0b0d)
  const camera = new PerspectiveCamera(fov, 1, 0.1, 100)
  const stage = new Scene()
  const background = new Scene()
  const screen = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  screen.position.z = 1
  const geometry = new PlaneGeometry(1, 1)
  // Загружаем по одной текстуре в кадр до начала перехода, чтобы
  // первая отрисовка новой работы не задерживала анимацию текста.
  const queue = new Set<Texture<HTMLImageElement>>()
  let upload = 0
  function uploadNext() {
    upload = 0
    const map = queue.values().next().value
    if (!map) return
    queue.delete(map)
    if (!renderer.getContext().isContextLost()) renderer.initTexture(map)
    if (queue.size) upload = requestAnimationFrame(uploadNext)
  }
  function warm(map: Texture<HTMLImageElement>) {
    queue.add(map)
    if (!upload) upload = requestAnimationFrame(uploadNext)
  }
  const planes = slides.map((s, i) => {
    const work = surface(s.frame, geometry, warm, schedule)
    const bg = surface(s.bg, geometry, warm, schedule)
    bg.mesh.scale.set(2, 2, 1)
    bg.mesh.renderOrder = i
    work.mesh.renderOrder = -i
    background.add(bg.mesh)
    stage.add(work.mesh)
    return { work, bg }
  })
  const reveal = attachReveal(root, planes[0].work.material)
  let unit = 0
  function resize(width: number, height: number) {
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    unit = (2 * gap * Math.tan((fov * Math.PI) / 360)) / height
  }
  function render(
    pos: number,
    px: number,
    py: number,
    tilt: number,
    drift: number,
  ) {
    if (!unit || renderer.getContext().isContextLost()) return false
    camera.position.z = gap * (1 - pos)
    const opening = root.dataset.photo === 'opening'
    reveal(opening)
    for (const [i, { work, bg }] of planes.entries()) {
      const s = slides[i]
      const alpha = s.opacity
      bg.material.opacity = Math.min(1, Math.max(0, 1 + pos - i))
      bg.mesh.visible = i === Math.floor(pos) || i === Math.ceil(pos)
      if (bg.mesh.visible && !bg.sync(camera.aspect)) return false
      work.mesh.visible =
        alpha > 0.0001 && pos < i + 1 && (i !== 0 || !!root.dataset.photo)
      if (!work.mesh.visible) continue
      if (!work.sync(s.width / s.height)) return false
      const influence = alpha * (1 + i * 0.05)
      const pulse = tilt * alpha
      const scale = unit * (1 + 0.03 * pulse)
      work.mesh.position.set(
        s.x * unit + px * 0.16 * influence,
        -s.y * unit - py * 0.08 * influence + drift * 0.05,
        -i * gap,
      )
      work.mesh.rotation.set(py * 0.045 * pulse, px * 0.045 * pulse, 0)
      work.mesh.scale.set(s.width * scale, s.height * scale, 1)
      work.material.opacity =
        alpha *
        (opening && i === 0 ? Number(getComputedStyle(work.image).opacity) : 1)
    }
    renderer.clear()
    renderer.render(background, screen)
    renderer.render(stage, camera)
    return true
  }
  const lost = () => {
    root.removeAttribute('data-webgl')
    schedule()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', schedule)
  return {
    resize,
    render,
    dispose() {
      root.removeAttribute('data-webgl')
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', schedule)
      for (const { work, bg } of planes) {
        work.dispose()
        bg.dispose()
      }
      cancelAnimationFrame(upload)
      queue.clear()
      geometry.dispose()
      renderer.dispose()
    },
  }
}
