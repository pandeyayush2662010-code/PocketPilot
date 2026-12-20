import { PerspectiveCamera, Scene, MathUtils } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'

// Frame dimensions and hardware share the same scroll position as the screens.
const devices = [
  {name:'phone', width:292, height:480, radius:44, base:0},
  {name:'tablet', width:510, height:390, radius:30, base:0},
  {name:'laptop', width:576, height:364, radius:18, base:36},
  {name:'monitor', width:586, height:422, radius:16, base:82}
]

export function mountTour(root) {
  const device = root.querySelector('.device')
  const screens = [...device.querySelectorAll('.screen')]
  const chapters = [...root.querySelectorAll('.chapter')]
  const intro = root.querySelector('.intro')
  const closing = root.querySelector('.closing')
  const slot = root.querySelector('.phone-slot')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new CSS3DRenderer()
  const camera = new PerspectiveCamera(32, 1, 1, 6000)
  const scene = new Scene()
  const phone = new CSS3DObject(device)
  device.style.pointerEvents = 'none'
  scene.add(phone)
  const layer = renderer.domElement
  layer.className = 'tour-layer'
  layer.setAttribute('aria-hidden', 'true')
  root.prepend(layer)
  layer.append(device)

  let layout
  let frame = 0
  let lastTime = 0
  let current = 0
  function measure() {
    const width = document.documentElement.clientWidth
    const height = window.innerHeight
    const stacked = matchMedia('(max-width:800px) and (orientation:portrait)').matches
    const sideBySide = getComputedStyle(slot.parentElement).display === 'grid'
    const box = slot.getBoundingClientRect()
    const initialHeight = box.height
    const initialTop = Math.min(box.top + scrollY, height - initialHeight - 16)
    const left = root.getBoundingClientRect().left + root.clientWidth * .235
    const fullHeight = Math.min(height * .73, root.clientWidth * .65, 680)
    const occupied = stacked ? initialHeight + 36 : 0
    const centers = chapters.map(section => {
      const rect = section.getBoundingClientRect()
      return rect.top + scrollY + rect.height / 2 - (height + occupied) / 2
    })
    layout = {width,height,stacked,sideBySide,initialTop,initialHeight,left,fullHeight,centers}
    renderer.setSize(width,height)
    camera.aspect = width / height
    camera.position.z = height / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)))
    camera.updateProjectionMatrix()
    current = targetScreen()
    schedule()
  }

  function targetScreen() {
    const {centers} = layout
    let previous = 0
    for (let i = 0; i < centers.length; i++) {
      const end = centers[i]
      if (scrollY < end) {
        const t = MathUtils.smoothstep(scrollY, previous + (end-previous)*.16, end - (end-previous)*.12)
        return i + t
      }
      previous = end
    }
    return screens.length - 1
  }

  function draw(now) {
    frame = 0
    const {width,height,stacked,sideBySide,initialTop,initialHeight,left,fullHeight,centers} = layout
    const target = targetScreen()
    const dt = Math.min((now-lastTime)/1000,.05)
    lastTime = now
    current = motion.matches ? Math.round(target) : MathUtils.damp(current,target,13,dt)
    if (Math.abs(current-target)<.0005) current = target

    const index = Math.min(Math.floor(current), devices.length - 2)
    const phase = current - index
    const a = devices[index]
    const b = devices[index + 1]
    const mix = key => MathUtils.lerp(a[key], b[key], phase)
    const deviceWidth = mix('width')
    const deviceHeight = mix('height')
    device.dataset.device = devices[Math.round(current)].name
    device.style.setProperty('--device-width', `${deviceWidth}px`)
    device.style.setProperty('--device-height', `${deviceHeight}px`)
    device.style.setProperty('--device-radius', `${mix('radius')}px`)
    device.style.setProperty('--base-height', `${mix('base')}px`)
    device.style.setProperty('--keyboard', Math.max(0, 1 - Math.abs(current - 2)))
    device.style.setProperty('--stand', Math.max(0, current - 2))
    device.style.setProperty('--speaker', Math.max(0, 1 - current))

    // Fit the hardware in its column so the widest device still clears the copy.
    const slide = stacked ? 0 : MathUtils.smoothstep(scrollY,0,centers[0]*.65)
    const laneWidth = stacked ? width - 42 : root.clientWidth * .43
    const fitHeight = MathUtils.lerp(initialHeight,fullHeight,slide)
    const scale = Math.min(fitHeight / deviceHeight, laneWidth / (deviceWidth * 1.07))
    const size = deviceHeight * scale
    const x = MathUtils.lerp(sideBySide ? left : width/2,left,slide)
    const top = MathUtils.lerp(Math.max(18,initialTop-scrollY) + (initialHeight-size)/2,(height-size)/2,slide)
    const bottom = top + size
    layer.style.transform = `translate3d(${x-width/2}px,${top+size/2-height/2}px,0)`
    phone.scale.setScalar(scale)
    phone.rotation.y = motion.matches ? 0 : Math.sin(phase*2*Math.PI)*.42
    phone.rotation.z = motion.matches ? 0 : -.035*Math.max(0,1-current)
    screens.forEach((screen,index) => {
      const distance = current-index
      screen.hidden = Math.abs(distance)>=1
      if (screen.hidden) return
      const angle = MathUtils.clamp(distance,-1,1)*90
      // Adjacent faces share an edge at half the inner screen width.
      const radius = (deviceWidth - 44) / 2
      screen.style.transform = `translateZ(-${radius}px) rotateY(${-angle}deg) translateZ(${radius}px)`
      screen.style.opacity = 1 - MathUtils.smoothstep(Math.abs(distance),.66,1)
    })
    renderer.render(scene,camera)

    // Clip scrolling text at the bottom of the pinned phone on narrow screens.
    for (const text of [intro,...chapters,closing]) {
      const clip = stacked || (text === intro && !sideBySide)
      const offset = clip ? Math.max(0,bottom + 12 - text.getBoundingClientRect().top) : 0
      text.style.clipPath = offset ? `inset(${offset}px 0 0)` : 'none'
      text.style.maskImage = offset ? `linear-gradient(transparent ${offset}px, black ${offset + 24}px)` : 'none'
    }
    if (current !== target) schedule()
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  observer.observe(slot)
  window.addEventListener('resize',measure)
  window.addEventListener('scroll',schedule,{passive:true})
  motion.addEventListener('change',schedule)
  measure()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('resize',measure)
    window.removeEventListener('scroll',schedule)
    motion.removeEventListener('change',schedule)
    layer.remove()
  }
}
