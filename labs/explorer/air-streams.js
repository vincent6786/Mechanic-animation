// Keep spacing and motion in aircraft millimetres. The two viewers project
// the same streamlines, even when the lesson switches to software rendering.
import { Vector3 } from 'three'

export function streamline(curve, offset = 0) {
  const length = curve.getLength()
  const n = Math.max(2, Math.ceil(length / 14))
  return { points: curve.getSpacedPoints(n), step: length / n, offset }
}

// A smooth light band travels along a continuous, softer strand. One circuit
// of the lesson clock (8 s) spans exactly ten wavelengths, including on scrub.
export function brightness(distance, time) {
  const phase = (distance - 375 * time) * (2 * Math.PI / 300)
  return (0.5 + 0.5 * Math.cos(phase)) ** 3
}

export function streamPainter(ink, camera, w, h, time, colors, size = 1, supply = 1) {
  const v = new Vector3()
  const pixels = []
  ink.lineJoin = 'round'
  ink.lineCap = 'butt'
  return ({ points, offset, step, jet }, kind, rate, key) => {
    const heater = ['cowl', 'admit', 'dump', 'floor', 'screen'].includes(key)
    const strength = rate * (heater ? supply : 1)
    if (!strength) return
    const width = size * (0.58 + 0.42 * strength) * (jet ? 1.35 : 1)
    const tint = colors[kind]
    const last = points.length - 1
    // Butt caps add up to a single strand at gradient boundaries. Rounded
    // caps would put a fixed bright spot at every join.
    ink.globalCompositeOperation = 'lighter'
    for (let j = 0; j <= last; j++) {
      v.copy(points[j]).multiplyScalar(0.001).project(camera)
      const p = (pixels[j] ??= {})
      p.visible = Math.abs(v.z) <= 1 && Number.isFinite(v.x + v.y)
      p.x = (1 + v.x) * w / 2
      p.y = (1 - v.y) * h / 2
      p.glow = brightness(offset + j * step, time)
      p.fade = jet ? 1 - (j / last) ** 2 : 1
    }
    // Short gradients follow bends. Never bridge a near-plane clip or a
    // hidden branch. A swivel changes the whole free jet, including its fade.
    for (let i = 0; i < last;) {
      const a = pixels[i]
      if (!a.visible || !pixels[i + 1].visible) {
        i++
        continue
      }
      let end = i + 1
      while (end < last && end - i < 8 && pixels[end + 1].visible) end++
      const b = pixels[end]
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 0.1) {
        const light = ink.createLinearGradient(a.x, a.y, b.x, b.y)
        const halo = ink.createLinearGradient(a.x, a.y, b.x, b.y)
        ink.beginPath()
        ink.moveTo(a.x, a.y)
        for (let j = i; j <= end; j++) {
          const p = pixels[j]
          const t = (j - i) / (end - i)
          if (j !== i) ink.lineTo(p.x, p.y)
          const alpha = (0.32 + 0.68 * p.glow) * p.fade
          halo.addColorStop(t, tint + Math.round(alpha * 77).toString(16).padStart(2, '0'))
          light.addColorStop(t, tint + Math.round(alpha * 240).toString(16).padStart(2, '0'))
        }
        ink.strokeStyle = halo
        ink.lineWidth = 6.4 * width
        ink.stroke()
        ink.strokeStyle = light
        ink.lineWidth = 2.6 * width
        ink.stroke()
      }
      i = end
    }
    ink.globalCompositeOperation = 'source-over'
  }
}
