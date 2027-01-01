// DA 40 Lycoming, 6.02.01 Rev 7, 21-00-00 pp. 1–4 and AFM 6.01.01-E
// §7.4. Coordinates and bend radii are illustration stations, in mm.
// Each nozzle owns a physical socket, a pivot and an independent opening.
import { archPoint, panelVent } from './exterior.js'
// EVA FTA N876BR shows the recesses on both sides (photo links in the
// explorer guide). AMM 21-00-00 p. 3 describes the additional pair.
export const forwardPair = true
export const outlets = []
for (const s of [-1, 1]) {
  const side = s < 0 ? 'L' : 'R'
  const add = (station, point, axis, name) =>
    outlets.push({ station, key: station + side, point, axis, name: name || (s < 0 ? 'Left' : 'Right') })
  add('panelAir', panelVent(s), [0, 0, 1])
  add('extraAir', [396 * s, 1021, 2025], [-0.18 * s, 0.34, 1])
  add('footAir', [359 * s, 887, 2100], [-0.17 * s, 1, -0.52])
  add('postAir', archPoint(s, 73, 89), [-1 * s, 0.16, -0.37])
  // Two fore/aft nozzles on the common overhead plenum.
  add('roofAir', [0, 1655, s < 0 ? 2926 : 3018], [0.42 * s, -1, 0.65], s < 0 ? 'Forward' : 'Aft')
}
export const optional = (id) => id === 'extraAir' || id === 'nacaL' || id === 'nacaR'
export const tracks = {
  fresh: '#52c5ff',
  extra: '#b1a2ff',
  heat: '#ffad64',
  exit: '#62e4be',
}
export function airControls() {
  const state = { ramDemo: false, cabinHeat: 0, defrost: 0, airTrace: true }
  for (const { key } of outlets) {
    state[key] = 1
    state[key + 'Aim'] = 0
    state[key + 'Turn'] = 0
  }
  return state
}

// Relative animation weights, not pressure or flow predictions. Ram air
// depends on the flight/wind state, never on electrical power or shaft RPM.
export function airState(s, i, fitted) {
  const ram = s.ramDemo || i.wind ? 1 : 0
  const a = { ram }
  for (const { key, station } of outlets) a[key] = optional(station) && !fitted ? 0 : ram * s[key]
  a.roof = Math.max(a.roofAirL, a.roofAirR)
  for (const side of ['L', 'R']) {
    a['arch' + side] = Math.max(a.roof, a['postAir' + side])
    a['side' + side] = Math.max(a['arch' + side], a['panelAir' + side])
    a['rib' + side] = Math.max(a['side' + side], a['footAir' + side])
  }
  a.cross = Math.max(a.footAirL, a.ribR)
  a.rightEnd = a.sideR
  a.wing = Math.max(a.ribL, a.ribR)
  // Only the right cowl circuit gets an illustrative ground-run slipstream.
  a.cowl = ram || (i.live ? 0.55 : 0)
  a.dump = a.cowl * (1 - s.cabinHeat)
  a.admit = a.cowl * s.cabinHeat
  a.floor = a.admit * (1 - s.defrost)
  a.screen = a.admit * s.defrost
  a.exit = Math.max(a.wing, a.extraAirL, a.extraAirR, a.admit)
  a.hot = !!i.live
  return a
}
