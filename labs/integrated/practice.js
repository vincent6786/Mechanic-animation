import { make, advance, indications, inputs } from './state.js';
import { glass } from './glass.js';
import { numbers, temperature } from './monitor.js';
import { cite } from './questions.js';
const source = 'Garmin DA40/40F AFMS 190-00303-02 Rev. 9';
const guide = 'Garmin Pilot’s Guide 190-00592-07 Rev. D';
export const cases = [
  {
    patch: { miss: true },
    page: 'monitor',
    prompt: 'The engine has started running rough. What do the four temperature channels support?',
    choices: [
      'A complete loss of ignition',
      'One cylinder is producing less heat',
      'The No. 1 temperature field is invalid',
    ],
    answer: 1,
    why: 'No. 1 has valid, falling readings while the other cylinders remain hot. A blocked No. 1 nozzle was introduced. The plot alone cannot distinguish it from every ignition or mechanical fault.',
    next: 'Why does the piston continue moving? Show a different fault that could interrupt combustion in No. 1.',
    ref: guide + ' pp. 80–81 · Diamond AMM 73-00-00 and 74-00-00 pp. 5–7',
  },
  {
    patch: { adc: true },
    prompt: 'Which group of information is missing?',
    choices: ['Attitude and heading', 'Alternator output', 'Air data'],
    answer: 2,
    why: 'The airspeed and altitude fields are crossed. The attitude display and heading are still available. This example represents an ADC failure. The simplified panel shows only part of the affected information.',
    next: 'Which other calculated indications depend on the air data computer?',
    ref: source + ' §3.8.3, p. 23',
  },
  {
    patch: { alternator: true },
    prompt: 'Both displays are lit. What does the electrical evidence indicate?',
    choices: [
      'The battery is supplying the simulated loads',
      'The alternator is charging normally',
      'The emergency pack powers both displays',
    ],
    answer: 0,
    why: 'The annunciation, zero alternator current and lower bus voltage point to loss of generation. A connected battery still supplies the buses in this example. This model does not predict remaining endurance.',
    next: 'Which loads disappear if you isolate the essential bus in the model?',
    ref: source + ' pp. 19–22, §3.7.2',
    page: 'power',
  },
  {
    patch: { oilLost: true },
    prompt: 'What can you infer from the oil pressure field?',
    choices: ['Pressure is zero', 'The value is unavailable', 'The oil pump is working normally'],
    answer: 1,
    why: 'A red X means the parameter is unavailable. Actual pressure cannot be determined from this field. The exercise interrupts data without changing oil delivery.',
    next: 'How would a low numeric value differ? What other information would you cross-check?',
    ref: source + ' §3.8.4, p. 24',
  },
  {
    patch: { mfd: true },
    prompt: 'What explains the flight and engine information sharing one display?',
    choices: ['Reversionary presentation', 'Failure of both displays', 'Loss of AHRS data'],
    answer: 0,
    why: 'The MFD is dark. Flight and engine information are combined on the PFD. This case assumes automatic detection. The installed AFMS covers the DISPLAY BACKUP control.',
    next: 'Which display would carry the combined information if the other display failed?',
    ref: guide + ' pp. 9–10, 84 · ' + source + ' §3.8.1, p. 23',
  },
  {
    patch: { egtLost: true },
    page: 'monitor',
    prompt: 'Which conclusion is justified about No. 1?',
    choices: ['The injector is blocked', 'No. 1 has lost all compression', 'Its EGT reading is unavailable'],
    answer: 2,
    why: 'The EGT field is crossed rather than displaying a low number. Its CHT remains comparable to the other three. This case removes one measurement only.',
    next: 'What would change in the trend if the nozzle stopped supplying fuel?',
    ref: guide + ' pp. 80–81 · ' + source + ' §3.8.4, p. 24',
  },
  {
    patch: { ahrs: true },
    prompt: 'Which source has been removed in this example?',
    choices: ['Air data computer', 'Attitude and heading reference system', 'Engine and airframe unit'],
    answer: 1,
    why: 'The attitude background is gone, a red X replaces it and HDG is flagged. Airspeed and altitude remain in this isolated AHRS failure.',
    next: 'Compare these cues with ADC failure. Which of the indications shown can still be read?',
    ref: source + ' §3.8.2, p. 23',
  },
  {
    patch: { sensor: true },
    prompt: 'The oil pressure warning appears. Which conclusion is defensible?',
    choices: [
      'The engine is turning, so the warning is false',
      'The oil pump has definitely failed',
      'The warning requires attention even though the cause is unresolved',
    ],
    answer: 2,
    why: 'A low number and a warning are displayed. This case biases the sender, but the indications alone cannot establish that. Treat a real warning as present and use the applicable approved procedure.',
    next: 'Compare the two simulated low-pressure faults. Why would a single indication be insufficient to diagnose either one?',
    ref: source + ' §§2.6 and 3.8.4–5, pp. 14 and 24',
  },
  {
    patch: { pitotFail: true },
    prompt: 'The pitot heat switch is ON in this exercise. Which message is displayed?',
    choices: ['A pitot heater failure', 'A pitot heat OFF reminder', 'An air data computer failure'],
    answer: 0,
    why: 'PITOT FAIL and PITOT OFF describe different conditions. In this model a failed heater stops drawing current. No ice accretion or blocked pressure line is assumed.',
    next: 'Why is a heater failure alone insufficient evidence that the airspeed indication is already wrong?',
    ref: source + ' §2.6, p. 14',
    page: 'power',
  },
  {
    patch: { mag: 'OFF' },
    prompt: 'The propeller is still turning. The simulation has airflow available. What does the RPM prove?',
    choices: [
      'The cylinders are producing useful torque',
      'The shaft is rotating',
      'Both ignition circuits are active',
    ],
    answer: 1,
    why: 'Ignition was removed from the model. Airflow is driving the propeller. Mechanically driven parts continue to move and the temperatures fall. Fuel flow alone does not demonstrate a burn.',
    next: 'Compare a coasting ground shutdown with the in-flight model. Identify the energy source in each.',
    ref: 'Diamond AMM 74-00-00 pp. 6–7 · Lycoming 60297-36, specifications · illustrative windmilling',
    page: 'monitor',
  },
];
export function sampleCase(q) {
  const s = make('flight');
  s.pitot = true;
  advance(s, 8);
  Object.assign(s, q.patch);
  advance(s, 12);
  return s;
}
const $ = (id) => document.getElementById(id);
export function practice(modal, inspect) {
  let list = [],
    idx = 0,
    correct = 0,
    missed = [],
    sample;
  function draw() {
    const q = list[idx];
    sample = sampleCase(q);
    const i = inputs(sample),
      g = indications(sample, i);
    modal(`<div id="oral"><small>ORAL DRILL · ${idx + 1} / ${list.length} &nbsp; · &nbsp; CRUISE EXAMPLE</small>
   <h2>${q.prompt}</h2><div id="oralDeck"><canvas width="608" height="384"></canvas><canvas width="608" height="384"></canvas></div>
   <div id="oralTemp">${numbers
     .map((n) => {
       const t = temperature(sample, n);
       return (
         '<span><b>CYL ' +
         n +
         '</b> EGT ' +
         (t.egt ?? '<strong class="invalid">✕</strong>') +
         ' · CHT ' +
         t.cht +
         '</span>'
       );
     })
     .join('')}</div>
   <p class="hint">Snapshot · temperatures in °F · simulated values. Name two cues aloud before selecting an answer.</p>
   ${q.choices.map((v, k) => '<button class="option" data-oral="' + k + '">' + v + '</button>').join('')}
   <div id="debrief"></div></div>`);
    $('oralDeck')
      .querySelectorAll('canvas')
      .forEach((el, j) => glass(el, j, sample, i, g));
  }
  function begin(bank = cases) {
    idx = correct = 0;
    missed = [];
    list = bank.slice();
    for (let k = list.length - 1; k > 0; k--) {
      let j = Math.floor(Math.random() * (k + 1));
      [list[k], list[j]] = [list[j], list[k]];
    }
    draw();
  }
  $('modal').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !b.closest('#oral')) return;
    if (b.id === 'retry') return begin(missed);
    if (b.id === 'again') return begin();
    if (b.id === 'oralNext') {
      if (++idx < list.length) return draw();
      modal(`<div id="oral"><small>ORAL DRILLS · SESSION COMPLETE</small><h2>${correct} / ${list.length} correct</h2>
     <p>${missed.length ? 'Revisit the indications you missed and explain what each one establishes.' : 'Repeat the cases in a different order or return to the simulator.'}</p>
     ${missed.length ? '<button class="accent" id="retry">Retry missed (' + missed.length + ')</button> ' : ''}<button id="again">All cases</button></div>`);
      return;
    }
    const q = list[idx];
    if (b.id === 'oralInspect') {
      inspect(structuredClone(sample), q.page || 'deck');
      return;
    }
    if (b.dataset.oral == null || b.disabled) return;
    const k = +b.dataset.oral,
      ok = q.answer === k;
    if (ok) correct++;
    else missed.push(q);
    $('oral')
      .querySelectorAll('[data-oral]')
      .forEach((el, n) => {
        el.disabled = true;
        if (n === q.answer) el.classList.add('good');
        else if (n === k) el.classList.add('bad');
      });
    $('debrief').innerHTML =
      `<p><b>${ok ? 'Correct.' : 'Review.'}</b> ${q.why}</p><small>${cite(q.ref)}</small><p><b>Follow-up</b> &nbsp; ${q.next}</p><button id="oralInspect">Inspect paused model</button> <button class="accent" id="oralNext">${idx === list.length - 1 ? 'Results' : 'Next case →'}</button>`;
    $('debrief').scrollIntoView({ block: 'nearest' });
  });
  return () => begin();
}
