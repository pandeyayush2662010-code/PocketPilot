export function animateCounts(root, formatMoney) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const targets = [...root.querySelectorAll('[data-count-to]')]
  if (motion.matches || !targets.length) return undefined

  const counters = targets.map(element => {
    const value = Number(element.dataset.countTo)
    if (element instanceof HTMLMeterElement) {
      return progress => { element.value = value * progress }
    }
    const integer = element.dataset.countFormat === 'number'
    const format = integer ? String : formatMoney
    const unit = integer ? 1 : 100
    const finalText = element.textContent
    return progress => {
      element.textContent = progress === 1 ? finalText : format(Math.trunc(value * progress / unit) * unit)
    }
  })
  const update = progress => {
    for (const count of counters) count(progress)
  }

  const duration = 1200
  const start = performance.now()
  let frame
  function tick(now) {
    const elapsed = Math.max(0, Math.min(1, (now - start) / duration))
    if (motion.matches || elapsed === 1) {
      update(1)
      return
    }
    update(1 - (1 - elapsed) ** 3)
    frame = requestAnimationFrame(tick)
  }
  update(0)
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    update(1)
  }
}
