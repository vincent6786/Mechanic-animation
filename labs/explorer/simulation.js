import { airControls } from './airpaths.js'
import { setup, engage, tick, read } from '../compartment/controls.js'
export const fresh = (mode) => Object.assign(setup(mode), airControls(), { caster: 0, landing: false, taxi: false, strobe: false })
export const flapStops = [0, 20 / 42, 1]
export const exposed = (s) => s.door > 0 || s.canopy > 0
export function start(s) {
  if (exposed(s) || s.flight || s.rpm || !s.bat || s.mag === 'OFF') return false
  return engage(s)
}
export function sample(s, dt) {
  if (dt) tick(s, dt)
  const info = read(s, 'bay', true)
  const { i } = info
  if (s.start && !i.starter) s.start = false
  if (!i.rot && !s.flight && !i.starter)
    info.why = i.boost
      ? 'Electric pump on. Mechanical delivery has stopped. Metered fuel depends on the selected supply, mixture and air path.'
      : 'The shaft is stationary. Select Ground run for a running example, or Ready to crank and hold the starter.'
  return info
}
export const pinLocked = (s) => s.flight || s.rpm > 0 || s.start
export const awake = (s, i, routes, v) =>
  !!(
    (v === 'ventilation' && s.airTrace && s.ramDemo) ||
    i.rot ||
    i.starter ||
    i.wind ||
    s.oilP ||
    (i.essential && Math.abs(s.flaps - s.flapTarget) > 0.0001) ||
    (routes && ((v === 'fuel' && i.meter) || (v === 'avionics' && i.pfd) || (v === 'power' && i.essential)))
  )
export const percent = (x) => Math.round(100 * x) + '%'
export function readout(v, s, d) {
  const { i, g } = d
  if (v === 'controls')
    return (
      'Flaps ' +
      Math.round(s.flaps * 42) +
      '° · ' +
      (Math.abs(s.flaps - s.flapTarget) > 0.001
        ? i.essential
          ? 'In transit'
          : 'Stopped without power'
        : 'At selected position') +
      '. Stick, trim and pedals remain mechanical.'
    )
  if (v === 'gear')
    return (
      (s.flight ? 'Unloaded gear.' : 'Static ground load.') +
      ' Left brake ' +
      percent(s.brakeL) +
      ' · Right brake ' +
      percent(s.brakeR) +
      '. Caster is set independently.'
    )
  if (v === 'fuel')
    return (
      (i.supply ? (s.tank === 'L' ? 'Left supply' : 'Right supply') : 'No supply') +
      ' · ' +
      (i.mechanical ? 'Engine pump turning' : 'Engine pump inactive') +
      ' · ' +
      (i.boost ? 'Electric pump on' : 'Electric pump off') +
      '. ' +
      (i.meter
        ? 'Fuel metered to the ports.'
        : i.pressure
          ? 'Pressure available. No metered flow.'
          : 'No modeled delivery pressure.')
    )
  if (v === 'power')
    return (
      (i.gen ? 'Alternator online' : i.essential ? 'Battery supplying the bus' : 'Bus unpowered') +
      ' · ' +
      g.volts.toFixed(1) +
      ' V. ' +
      (i.rot ? 'Belt turning. ' : 'Belt stopped. ') +
      (i.live ? 'Ignition is self-powered.' : '')
    )
  if (v === 'air')
    return (
      'Pitot heat ' +
      (i.pitotHeat ? 'powered' : s.pitot ? 'unavailable' : 'off') +
      '. ' +
      (i.pfd && !s.adc ? 'ADC data available.' : i.pfd ? 'Air data lost.' : 'Display off.') +
      ' The horn is pneumatic.'
    )
  if (v === 'avionics')
    return (
      (i.pfd ? 'PFD online' : 'PFD dark') +
      ' · ' +
      (i.mfd ? 'MFD online' : 'MFD dark') +
      '. ' +
      (i.pfd || i.mfd
        ? (s.adc ? 'ADC data lost. ' : '') +
          (s.ahrs ? 'AHRS data lost. ' : '') +
          (i.rev ? 'Reversionary example. ' : '') +
          (i.av ? 'Avionics bus on.' : 'Avionics bus off.')
        : 'Select battery power to energize the panel.')
    )
  if (v === 'cabin')
    return pinLocked(s)
      ? 'Access controls are locked in this demonstration. Choose Ready to crank or Cold & dark to inspect the doors.'
      : exposed(s)
        ? 'Close both openings before using the starter.'
        : 'Use the sliders to inspect each opening.'
  return d.why
}
