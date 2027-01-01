import { views, parts, labs, tasks, installed } from './atlas.js'
import { flapStops, percent, readout, start, pinLocked, exposed } from './simulation.js'
import { outlets, airState } from './airpaths.js'
import { icon } from './icons.js'
import { colors } from './labels.js'
const linkBase = location.protocol === 'file:' ? 'https://mechanic-animation-da40-180.vercel.app/' : './'
export const url = (where) => linkBase + where
const label = (path) => labs[path.split('/')[0]]
const link = (path) => '<a class="lab" href="' + url('#lab/' + path) + '">' + label(path) + icon('arrow') + '</a>'
const block = (name, body) => '<div class="block"><h4>' + name + '</h4>' + body + '</div>'
const tags = {
  walk: 'Steps, windows & air inlets',
  engine: 'Cowling, drive & ignition',
  ventilation: 'Intakes, vents & cabin heat',
  cabin: 'Doors, seats & displays',
  controls: 'Linkages & surfaces',
  fuel: 'Tanks to injection ports',
  air: 'Probe, ADC & stall horn',
  avionics: 'Sensors, units & signal paths',
  power: 'Battery, alternator & lights',
  gear: 'Caster, legs & brakes',
  structure: 'Wing layers & T-tail',
}
// Points ticked at the walk-around during this visit.
const ticked = new Set()
const lengths = { canopy: 'Opening', door: 'Opening', caster: 'Angle' }
const bipolar = { roll: ['Left', 'Right'], pitch: ['Fwd', 'Aft'], yaw: ['Left', 'Right'], trim: ['Down', 'Up'] }
const displays = (k, n) => {
  if (k.endsWith('Aim') || k.endsWith('Turn')) return Math.round(n * 24) + '°'
  if (k === 'caster') return n + '°'
  if (k === 'mix' && !n) return 'Cutoff'
  if (bipolar[k]) return n === 0 ? 'Neutral' : bipolar[k][n > 0 ? 1 : 0] + ' ' + percent(Math.abs(n))
  return percent(n)
}
// The power behind each antenna: GIA 1 is on the essential bus, GIA 2 on the avionics bus.
const radios = {
  com1: (i) =>
    i.essential ? 'GIA 1 has power. COM 1 works, with the avionics master on or off.' : 'No battery power. COM 1 is off.',
  com2: (i) =>
    i.av ? 'GIA 2 has power. COM 2 works.' : 'Avionics bus off. GIA 2 has no power, so COM 2 is off.',
  gps: (i) =>
    i.av
      ? 'Both GIA units have power. Both GPS receivers work.'
      : i.essential
        ? 'Only GIA 1 has power. One GPS receiver works.'
        : 'No battery power. Both GPS receivers are off.',
}
export function inspector(root, actions) {
  let sync = [],
    s,
    flags,
    id,
    view
  function slide(k, name, min = 0, max = 1, step = 0.01) {
    sync.push(() => {
      const slider = root.querySelector('[data-adjust="' + k + '"]'),
        n = k === 'amount' ? flags.amount : s[k]
      if (+slider.value !== n) slider.value = n
      if (lengths[k]) slider.disabled = k !== 'caster' ? pinLocked(s) : s.flight
      slider.previousElementSibling.value = displays(k, n)
    })
    return (
      '<label class="slide"><span class="dot" style="--color:' +
      (colors[k] || { roll: colors.ailL, yaw: colors.rudder, pitch: colors.elevator }[k] || '#6095ac') +
      '">' +
      name +
      '</span><output></output><input aria-label="' +
      name +
      '" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" data-adjust="' +
      k +
      '"></label>'
    )
  }
  function sw(k, name) {
    sync.push(() => {
      const input = root.querySelector('[data-toggle="' + k + '"]')
      input.checked = k in flags ? flags[k] : !!s[k]
    })
    return '<label class="switch">' + name + '<input type="checkbox" role="switch" data-toggle="' + k + '"></label>'
  }
  function select(k, name, labels, values = labels) {
    sync.push(() =>
      root
        .querySelectorAll('[data-key="' + k + '"]')
        .forEach((b, j) => b.setAttribute('aria-pressed', s[k] === values[j])),
    )
    return (
      '<span class="setting">' +
      name +
      '</span><div class="segments">' +
      labels
        .map((t, i) => '<button data-key="' + k + '" data-value="' + values[i] + '">' + t + '</button>')
        .join('') +
      '</div>'
    )
  }
  const battery = () => sw('bat', 'Battery master')
  const mixture = () => slide('mix', 'Mixture')
  function airInputs() {
    const valves = outlets.filter((o) => o.station === id)
    const toggle = !id || id === 'extraAir' ? sw('vents', 'Forward NACA pair · optional') : ''
    const main = (!s.flight ? sw('ramDemo', 'Ram-air demo') : '') + sw('airTrace', 'Flow arrows')
    const adjust = valves
      .map(
        ({ key, name }) =>
          slide(key, name + ' opening') +
          slide(key + 'Aim', name + ' tilt', -1) +
          slide(key + 'Turn', name + ' swivel', -1),
      )
      .join('')
    const heat = id === 'heatAir' ? slide('cabinHeat', 'Cabin heat') + slide('defrost', 'Floor → defrost') : ''
    if (id === 'extraAir')
      sync.push(() => {
        for (const el of root.querySelectorAll('[data-adjust^="extraAir"]')) el.disabled = !flags.vents
      })
    return (
      (id === 'extraAir' ? toggle : '') +
      main +
      adjust +
      heat +
      (!id
        ? toggle +
          '<button class="secondary" data-air="close">Close all fresh vents</button>' +
          '<button class="secondary" data-air="open">Open all fresh vents</button>'
        : '')
    )
  }
  function inputs() {
    if (view === 'ventilation') return airInputs()
    if (view === 'walk') {
      if (!id)
        return (
          sw('vents', 'Forward NACA pair') +
          sw('rightWindow', 'Right emergency window') +
          sw('fair', 'Wheel fairings')
        )
      if (id.startsWith('naca') || id === 'stub') return sw('vents', 'Forward NACA pair')
      if (id === 'dvR') return sw('rightWindow', 'Right emergency window')
      if (id === 'stepL' || id === 'stepR') return sw('fair', 'Wheel fairings')
      if (id === 'fixed') return slide('door', 'Left rear door')
      return ''
    }
    const route = ['air', 'power', 'fuel', 'avionics'].includes(view) ? sw('routes', 'Show connections') : ''
    if (view === 'controls' || (view === 'structure' && ['tail', 'fin'].includes(id))) {
      const axis = ['roll', 'pitch', 'yaw', 'trim']
      const labels = { roll: 'Roll', pitch: 'Pitch', yaw: 'Rudder', trim: 'Trim' }
      const first = { trim: 'trim', elevator: 'pitch', rudder: 'yaw' }[id]
      if (first) axis.unshift(...axis.splice(axis.indexOf(first), 1))
      const surfaces =
        axis.map((a) => slide(a, labels[a], -1)).join('') +
        '<button class="secondary" data-act="center">Center controls</button>'
      const flap = select('flapTarget', 'Flap selector', ['UP', 'T/O', 'LDG'], flapStops) + battery()
      return ['flapR', 'actuator'].includes(id) ? flap + surfaces : surfaces + flap
    }
    if (view === 'fuel')
      return (
        select('tank', 'Fuel selector', ['LEFT', 'RIGHT', 'OFF'], ['L', 'R', 'OFF']) +
        sw('pump', 'Electric fuel pump') +
        battery() +
        mixture() +
        sw('mechanical', 'Engine pump failure') +
        sw('empty', 'Left feed empty') +
        route
      )
    if (id === 'altair') return sw('alternate', 'Alternate air') + sw('filter', 'Blocked filter') + slide('throttle', 'Throttle')
    if (view === 'cabin' && id !== 'pfd' && id !== 'console')
      return slide('canopy', 'Front canopy') + slide('door', 'Rear door') + battery()
    if (view === 'cabin' && id === 'console')
      return slide('throttle', 'Throttle') + slide('prop', 'Propeller RPM') + mixture()
    if (view === 'engine') {
      const extra = id === 'intake' ? sw('filter', 'Blocked filter') + sw('alternate', 'Alternate air') : ''
      const access = sw('spinner', 'Fit spinner')
      return (
        extra +
        (id === 'prop' ? access : '') +
        slide('throttle', 'Throttle') +
        slide('prop', 'Propeller RPM') +
        mixture() +
        select('mag', 'Ignition', ['OFF', 'R', 'L', 'BOTH']) +
        battery() +
        sw('alt', 'Alternator field') +
        (id !== 'prop' ? access : '') +
        '<button id="starter" class="secondary">Hold starter</button>'
      )
    }
    if (view === 'air')
      return (
        sw('pitot', 'Pitot heat') + sw('pitotFail', 'Heater failure') + sw('adc', 'Air data lost') + battery() + route
      )
    if (view === 'avionics' || id === 'pfd')
      return (
        battery() +
        sw('av', 'Avionics master') +
        sw('adc', 'Air data lost') +
        sw('ahrs', 'Attitude & heading lost') +
        sw('pfd', 'PFD failure') +
        sw('mfd', 'MFD failure') +
        route
      )
    if (view === 'power')
      return (
        battery() +
        sw('alt', 'Alternator field') +
        sw('alternator', 'Alternator failure') +
        sw('light', 'Position lights') +
        sw('strobe', 'Strobe lights') +
        sw('landing', 'Landing light') +
        sw('taxi', 'Taxi light') +
        route
      )
    if (view === 'gear')
      return (
        sw('fair', 'Wheel fairings') +
        slide('brakeL', 'Left toe brake') +
        slide('brakeR', 'Right toe brake') +
        slide('caster', 'Nose caster', -30, 30, 1) +
        slide('yaw', 'Rudder pedals', -1) +
        '<button class="secondary" data-act="center">Release & center</button>'
      )
    if (view === 'structure')
      return (
        '<button class="secondary" data-layer="3">' +
        icon('structure') +
        'Separate the shells</button><button class="secondary" data-layer="0">Reassemble</button>'
      )
    return ''
  }
  function render(state, f, sim, quiz) {
    sync = []
    s = sim
    flags = f
    id = state.id
    view = state.view
    root.scrollTop = 0
    if (quiz) {
      renderQuiz(quiz)
      return
    }
    const v = views[view],
      p = parts[id],
      candidates = Object.values(parts).filter((a) => a.view === view)
    const count = candidates.length,
      j = candidates.indexOf(p)
    let html = ''
    if (view === 'overview') {
      html =
        '<div class="eyebrow">DA40-180 &nbsp; / &nbsp; IO-360-M1A</div><h1>Diamond Star</h1><p>' + v.note + '</p>'
      html += block(
        'Explore by system',
        Object.entries(views)
          .slice(1)
          .filter(([k]) => k !== 'round')
          .map(
            ([k, item]) =>
              '<button class="feature" data-view="' +
              k +
              '"><b>' +
              icon(k) +
              '</b><span>' +
              item.name +
              '<small>' +
              tags[k] +
              '</small></span>' +
              icon('next') +
              '</button>',
          )
          .join(''),
      )
    } else {
      const prev = (j + count - 1) % count,
        next = (j + 1) % count
      html =
        '<div class="stepper"><button class="back" data-view="' +
        (p ? view : 'overview') +
        '">' +
        icon('prev') +
        (p ? v.name : 'Whole aircraft') +
        '</button>' +
        (p
          ? '<button class="arrow" title="Previous part" data-part="' +
            candidates[prev].id +
            '">' +
            icon('prev') +
            '</button><button class="arrow" title="Next part" data-part="' +
            candidates[next].id +
            '">' +
            icon('next') +
            '</button>'
          : '') +
        '</div>'
      html +=
        '<div class="eyebrow">' +
        (p
          ? (view === 'round' ? 'Station ' : 'Part ') + String(j + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0')
          : 'DA40-180 &nbsp; / &nbsp; System') +
        '</div><h1>' +
        (p ? p.name : v.name) +
        '</h1><p>' +
        (p ? p.text : v.note) +
        '</p>'
      if (p?.points)
        html +=
          '<ul class="checks">' +
          p.points
            .map(
              (t, i) =>
                '<li><label><input type="checkbox" data-check="' + p.id + '-' + i + '"' + (ticked.has(p.id + '-' + i) ? ' checked' : '') + '><span>' + t + '</span></label></li>',
            )
            .join('') +
          '</ul>'
      if (p?.ref.startsWith('p.')) html += '<p class="ref">School procedures [UNVERIFIED — check ' + p.ref + ']</p>'
      else if (p) html += '<button class="ref" data-act="help">AMM ' + p.ref + ' &nbsp; ↗</button>'
      if (p && state.round && view !== 'round')
        html += '<button class="secondary" data-part="' + state.round + '">' + icon('prev') + 'Back to station ' + parts[state.round].short + '</button>'
      if (view === 'walk' && !p)
        html += '<button class="primary" data-view="round">Follow the school’s order' + icon('arrow') + '</button>'
      if (view === 'round') {
        const after = p ? candidates[j + 1] : candidates[0]
        html += after
          ? '<button class="primary" data-part="' + after.id + '">' + (p ? 'Next: ' : 'Start: ') + after.name + icon('arrow') + '</button>'
          : '<button class="primary" data-view="round">Finish' + icon('arrow') + '</button>'
      }
      if (view === 'cabin' || id === 'stub' || id?.startsWith('naca') || id === 'exhaust')
        html += '<button class="secondary" data-view="ventilation">Explore cabin airflow ' + icon('arrow') + '</button>'
      if (view === 'ventilation' && !id)
        html +=
          '<div class="airShortcuts">' +
          [
            ['panelAir', 'Panel'],
            ['postAir', 'Sides'],
            ['roofAir', 'Overhead'],
            ['footAir', 'Floor'],
            ['heatAir', 'Heat'],
            ['tailAir', 'Tail path'],
          ]
            .map(([key, name]) => '<button data-part="' + key + '">' + name + '</button>')
            .join('') +
          '</div>'
      const access = view === 'walk' && !id
      const fields = inputs()
      if (fields)
        html += block(
          view === 'walk' && id !== 'fixed' ? 'Equipment options' : 'Try it',
          fields +
            (view === 'structure' && !['fin', 'tail'].includes(id) ? '' : '<div class="info" id="explain"></div>'),
        )
      if (access)
        html += block(
          'Cabin access',
          slide('canopy', 'Front canopy') +
            slide('door', 'Left rear door') +
            '<div id="accessNote" class="info"></div>',
        )
      if (view === 'ventilation' && id) {
        const next = candidates[(j + 1) % count].id
        html += '<button class="secondary" data-part="' + next + '">' + parts[next].name + icon('next') + '</button>'
        if (id === 'collector' || id === 'extraAir')
          html +=
            '<button class="secondary" data-part="' +
            (id === 'collector' ? 'stub' : 'nacaL') +
            '">Inspect exterior inlet</button>'
      }
      const nextStation =
        view === 'walk' &&
        {
          stepL: 'walkL',
          stepR: 'walkR',
          walkL: 'stepL',
          walkR: 'stepR',
          dvL: 'canopy',
          dvR: 'canopy',
          handle: 'canopy',
          rearHandle: 'door',
          fixed: 'door',
        }[id]
      if (view === 'round') {
        if (p) html += link(p.lab)
      } else if (nextStation) {
        html +=
          '<button class="primary" data-part="' +
          nextStation +
          '">Inspect ' +
          parts[nextStation].name.toLowerCase() +
          icon('arrow') +
          '</button>'
      } else if (p)
        html += '<a class="primary" href="' + url('#lab/' + p.lab) + '">Open ' + label(p.lab) + icon('arrow') + '</a>'
      if (!p)
        html += block(
          (view === 'round' ? 'Stations' : 'Inspect a part') + ' <strong>· ' + count + '</strong>',
          candidates
            .map(
              (a) =>
                '<button class="part" data-part="' +
                a.id +
                '"><span class="dot" style="--color:' +
                (colors[a.id] || (a.points?.every((t, i) => ticked.has(a.id + '-' + i)) ? '#72e4ce' : '#74b6ce')) +
                '">' +
                (view === 'round' ? candidates.indexOf(a) + 1 + ' ' : '') +
                a.name +
                '</span>' +
                icon('next') +
                '</button>',
            )
            .join(''),
        )
    }
    const seen = new Set(p ? [label(p.lab)] : [])
    const related = v.labs.filter((path) => {
      const title = label(path)
      if (seen.has(title)) return false
      seen.add(title)
      return true
    })
    if (related.length) html += block('Related labs', related.map(link).join(''))
    html +=
      '<a class="secondary" href="' +
      url('integrated.html') +
      '">Integrated simulator ' +
      icon('arrow') +
      '</a><button class="lab" data-act="help">Guide & references ' +
      icon('book') +
      '</button><p class="foot">Study model · Illustrative routes and values. Use the approved AFM for flight.</p>'
    root.innerHTML = html
    const starter = root.querySelector('#starter')
    if (starter) {
      const engage = (e) => {
        if (starter.disabled) return
        if (e.type === 'pointerdown') starter.setPointerCapture(e.pointerId)
        if (start(s)) actions.changed()
      }
      starter.onpointerdown = engage
      starter.onkeydown = (e) => {
        if (!e.repeat && [' ', 'Enter'].includes(e.key)) engage(e)
      }
      const release = () => {
        s.start = false
        actions.changed()
      }
      starter.onlostpointercapture = starter.onkeyup = starter.onblur = release
    }
  }
  function renderQuiz(test) {
    if (test.done) {
      const misses = test.history.filter((r) => !r.ok)
      root.innerHTML =
        '<div class="eyebrow">Session complete</div><h1>' +
        test.score +
        ' / ' +
        tasks.length +
        ' located</h1><p>' +
        (misses.length
          ? 'Review the missed components in the aircraft or run another round.'
          : 'You identified every location in this round.') +
        '</p><button class="primary" data-act="again">New round</button><button class="secondary" data-act="exit">Explore aircraft</button>' +
        (misses.length
          ? block(
              'Review these parts',
              misses
                .map(
                  (r) =>
                    '<button class="part" data-part="' +
                    r.answer +
                    '">' +
                    parts[r.answer].name +
                    icon('next') +
                    '</button>',
                )
                .join(''),
            )
          : '')
      return
    }
    const a = parts[test.answer],
      selected = test.chosen,
      correct = selected === test.answer
    root.innerHTML =
      '<div class="eyebrow">Find the part · ' +
      (test.index + 1) +
      ' / ' +
      tasks.length +
      '</div><progress max="' +
      tasks.length +
      '" value="' +
      test.history.length +
      '"></progress><h3>' +
      test.question +
      '</h3>' +
      (selected
        ? '<div class="info' +
          (correct ? '' : ' caution') +
          '">' +
          (correct ? 'Correct. ' : 'You chose ' + parts[selected].name + '. ') +
          '<b>' +
          a.name +
          '</b><br>' +
          a.text +
          '<br><br>AMM ' +
          a.ref +
          '</div><button class="primary" data-act="next">' +
          (test.index + 1 === tasks.length ? 'See score' : 'Next question') +
          icon('arrow') +
          '</button>'
        : '<p>Choose a letter on the aircraft. You can rotate or zoom before answering.</p>') +
      '<div class="block">' +
      test.ids
        .map(
          (k, j) =>
            '<button class="answer ' +
            (selected ? (k === test.answer ? 'right' : k === selected ? 'wrong' : '') : '') +
            '" data-answer="' +
            k +
            '"><b>' +
            String.fromCharCode(65 + j) +
            '</b>' +
            (selected ? parts[k].name : 'Location ' + String.fromCharCode(65 + j)) +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<button class="secondary" data-act="exit">End practice</button>'
  }
  root.oninput = (e) => {
    const { check } = e.target.dataset
    if (check) return void (e.target.checked ? ticked.add(check) : ticked.delete(check))
    const k = e.target.dataset.adjust,
      t = e.target.dataset.toggle
    if (k) s[k] = +e.target.value
    if (t) {
      const obj = t in flags ? flags : s
      obj[t] = e.target.checked
    }
    if (k || t) actions.changed(t === 'routes' || t === 'vents' || t === 'rightWindow')
  }
  root.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const q = b.dataset
    if (q.air) {
      for (const { key } of outlets) s[key] = q.air === 'open' ? 1 : 0
      actions.changed()
    }
    if (q.key) {
      s[q.key] = q.key === 'flapTarget' ? +q.value : q.value
      actions.changed()
    }
    if (q.part) actions.inspect(q.part)
    if (q.answer) actions.answer(q.answer)
    if (q.view) actions.visit(q.view)
    if (q.layer) actions.layer(+q.layer)
    if (q.act === 'center') {
      Object.assign(s, { pitch: 0, roll: 0, yaw: 0, trim: 0, brakeL: 0, brakeR: 0, caster: 0 })
      actions.changed()
    } else if (q.act) actions[q.act]()
  }
  function update(info, paused) {
    for (const f of sync) f()
    const starter = root.querySelector('#starter')
    if (starter)
      starter.disabled = paused || s.flight || (!s.start && !!s.rpm) || !s.bat || s.mag === 'OFF' || exposed(s)
    const message = root.querySelector('#accessNote')
    if (message) {
      const note = pinLocked(s)
        ? 'Select Cold & dark to move the canopy and door.'
        : 'The small windows stay closed as the canopy moves. The right rear window stays fixed.'
      if (message.textContent !== note) message.textContent = note
    }
    const box = root.querySelector('#explain')
    if (box) {
      const msg = readout(id === 'pfd' ? 'avionics' : id === 'console' ? 'engine' : view, s, info)
      let note = msg
      if (view === 'avionics' && radios[id]) note = radios[id](info.i)
      if (id === 'altair')
        note = s.alternate
          ? 'Pulled: OPEN. Warm air from the engine bay bypasses the filter and the engine gives a little less power.'
          : s.filter
            ? 'The filter is blocked. Pull the handle before the engine stops.'
            : 'Pushed in: CLOSED, as for start and take-off.'
      if (view === 'ventilation') {
        const a = airState(s, info.i, flags.vents)
        note =
          id === 'extraAir' && !flags.vents
            ? 'Option removed. Both forward inlets, hoses and lower nozzles are absent.'
            : (s.ramDemo
                ? 'Ram-air preview · simulated outside flow.'
                : a.ram
                  ? 'In flight · outside air available.'
                  : 'No ram air. ' +
                    (s.flight ? 'Select In flight to restore airflow.' : 'Turn on Ram-air demo to trace the ducts.')) +
              (id === 'heatAir'
                ? ' ' +
                  (a.hot ? 'Muffler hot.' : 'No combustion heat.') +
                  ' ' +
                  percent(s.cabinHeat) +
                  ' admitted · ' +
                  percent(1 - s.cabinHeat) +
                  ' overboard.'
                : a.ram && !a.wing
                  ? ' All wing-fed outlets closed.'
                  : '') +
              (paused ? ' Paused.' : '')
      }
      if (view === 'walk') {
        if (!installed(id || '', flags))
          note = 'Option removed. The marker is hidden so you can compare the unmodified surface.'
        else if (id === 'stub') note = 'The left stub-wing inlet stays in place with either configuration.'
        else if (id === 'fixed')
          note = pinLocked(s)
            ? 'Select Cold & dark to move the door.'
            : 'The right side stays fixed as the left door moves.'
        else if (id?.startsWith('naca'))
          note = 'Both forward inlets are fitted. Switch them off to compare the plain fuselage.'
        else if (id === 'dvR')
          note = 'Both emergency windows are fitted. Switch this option off to keep just the left window.'
        else
          note =
            (flags.vents ? 'Three NACA inlets' : 'Left stub-wing inlet only') +
            ' · ' +
            (flags.rightWindow ? 'Two emergency windows' : 'Left emergency window only') +
            ' · ' +
            (flags.fair ? 'Fairings fitted' : 'Exposed wheels')
      }
      if (box.textContent !== note) box.textContent = note
    }
  }
  return { render, update }
}
