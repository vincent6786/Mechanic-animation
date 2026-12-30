// A separate standstill comparison. Preserve the running demonstration so the
// student can return to it, including a jam and the current run-up step.
export function stationary(s) {
  return { ...s, stopped: true, actual: 0, tas: 0, power: 0, signal: -1,
    pitch: s.fault === 'jam' ? s.pitch : 11, stop: 'fine' };
}
export function drivePanel($, state, apart) {
  const stopped = !!state.stopped;
  $('shaft').textContent = stopped ? 'Run shaft' : 'Stop shaft';
  $('shaft').setAttribute('aria-pressed', String(stopped));
  $('spin').disabled = stopped || apart;
  $('spin').title = stopped ? 'Shaft stopped' : apart ? 'Reassemble to rotate' :
    'Show or hold slow rotation for inspection. Use Stop shaft to remove the drive.';
  for(const id of ['lever','power','tas','test','time','play'])
    if($(id)) $(id).disabled = stopped;
  for(const b of document.querySelectorAll('[data-time],[data-seek]')) b.disabled = stopped;
  $('needle').hidden = stopped;
  if (!stopped) return;
  if ($('hold')) $('hold').disabled = true;
  $('actual').textContent = '0';
  $('event').textContent = 'STATIC COMPARISON  /  0 RPM';
  $('state').textContent = 'Shaft stopped';
  $('caption').textContent = 'No starter or windmilling. The pump and flyweights are stationary. ' +
    (state.fault === 'jam' ? 'The pitch jam holds the blades in place.' :
    'This view shows the blades settled at fine pitch with hub pressure released.') +
    ' Run shaft returns to the previous example.';
  $('weights').textContent = 'Inward';
  $('valve').textContent = 'Down';
  $('oil').textContent = 'No delivery';
  $('pitch').textContent = state.fault === 'jam' ? 'Locked' : 'Fine stop';
  $('amount').textContent = 'Off';
  if ($('kt')) $('kt').textContent = '0 kt';
  $('run').textContent = 'Stopped';
  $('chapter').textContent = 'No shaft drive';
}
