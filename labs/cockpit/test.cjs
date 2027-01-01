// Interaction tests of the offline G1000 simulator. Run in labs/ after `python3 cockpit/rebuild.py`:
//   NODE_PATH=$(npm root -g) node cockpit/test.cjs [file.html]
const assert = require('node:assert/strict'),
  path = require('node:path'),
  vm = require('node:vm'),
  { readFileSync } = require('node:fs'),
  { pathToFileURL } = require('node:url'),
  { chromium } = require('playwright');
const file = pathToFileURL(path.resolve(process.argv[2] ?? 'dist/DA40-G1000-Simulator.html')).href;
// The pitch and power table beside the lab: the presets must fly the same numbers, or the middle of a range.
const number = (v) => (v === 'full' ? 0 : +String(v).replace('−', '-').replace(/[+°,]/g, '')),
  middle = (v) => String(v).split('–').map(number).reduce((sum, x, _, all) => sum + x / all.length, 0),
  table = vm
    .runInNewContext(readFileSync(path.join(__dirname, '../../public/numbers.js'), 'utf8') + ';power[2].rows', { window: {} })
    .map(([, ...row]) => [...row.map(middle), String(row[2]).includes('–')]);
const parts = {
  async cases({ a, e, check }) {
    await check("values(0).volt===28.1 && cases.length===22");
    await check("light('rpm',2780)===white&&light('rpm',2781)===warn&&light('oil',55)===yellow&&light('oil',56)===white&&light('oil',98)===warn&&light('qty',3)===yellow");
    await a.click('#mfdunit > g[data-key="key0"]');
    await check("page==='ENGINE'");
    await e('start(1);t=15;playing=false;render()');
    await a.selectOption('#loss', '10');
    await a.click('#pfdunit > g[data-key="key0"]');
    await a.click('#pfdunit > g[data-key="key2"]');
    await check("rev[0]==='SYSTEM'&&$('pfd').textContent.includes('OIL PRES LO')&&!$('mfd').textContent");
    const messages = { 1: 'OIL PRES LO', 2: 'OIL PRES LO', 3: 'FUEL PRES LO', 5: 'LOW VOLTS', 8: 'AHRS FAILURE', 12: 'FUEL PRES HI', 16: 'L FUEL LOW', 17: 'STARTER ENGD', 18: 'DOOR OPEN', 19: 'PITOT FAIL', 20: 'ALTERNATOR' };
    // Case 21 ends with both displays dark, so it has its own checks below.
    for (let j = 0; j < 21; j++) {
      const side = j === 10 || j === 20 ? 0 : 1;
      await e(`start(${j});t=16;playing=false;page='MAIN';render();act(${side},'key0')`);
      assert.equal(await e('values(t).f'), j);
      if (j === 9 || j === 10 || j === 20) {
        await e(`act(${side},'key2')`);
        await check("rev[k===9?1:0]==='SYSTEM'&&!$(k===9?'pfd':'mfd').textContent");
      } else await check("page==='ENGINE'&&$('mfd').textContent.includes('TEMPERATURE')");
      if (messages[j]) assert((await e("$('pfd').textContent")).includes(messages[j]), `${j} ${messages[j]}`);
      if (j === 6) await check("powerData(values(t)).bad && !$('mfd').textContent.includes('2300')");
      if (j === 7) await check("$('pfd').textContent.includes('OAT ×')");
      if (j === 13) await check('values(t).temp>245');
      if (j === 14) await check('powerData(values(t)).cht[1]>500');
      if (j === 15) await check('values(t).rpm>2780');
      await check("!/(NaN|undefined|Infinity)/.test($('deck').innerHTML)");
    }
  },
  async failures({ a, e, check }) {
    const at = (id, time) => e(`start(${id});t=${time};playing=false;render()`);
    await check("cases[0].length===2&&cases.slice(1).every(c=>c[2].length&&c[2].every(x=>x)&&c[3].includes('[UNVERIFIED — check')&&(c[4]??0)<=c[2].length)");
    // Every case shows its steps in order. A dashed line ends the memory items.
    for (let id = 1; id < 22; id++) {
      await e(`start(${id});playing=false;explain(false)`);
      await check(`(()=>{
        const [, , steps, , memory = 0] = cases[k], lists = [...$('result').querySelectorAll('ol')], shown = [...$('result').querySelectorAll('li')].map(x => x.textContent);
        return shown.join('|') === steps.join('|') && !!$('result').querySelector('hr') === !!memory && lists[0].children.length === (memory || steps.length)
          && getComputedStyle(lists.at(-1)).counterReset === 'step ' + (lists.length > 1 ? memory : 0);
      })()`);
    }
    // The alert colours, and engine values that stay normal with the starter engaged.
    await at(17, 16);
    await check("alerts(powerData(values(t)))[0].join()===['STARTER ENGD',warn].join()&&values(t).psi===76&&values(t).volt===28.1");
    await at(18, 16);
    await check("alerts(powerData(values(t)))[0].join()===['DOOR OPEN',warn].join()");
    await at(19, 8);
    await check("values(t).ias===105");
    await at(19, 20);
    await check("alerts(powerData(values(t)))[0].join()===['PITOT FAIL',yellow].join()&&values(t).ias<70&&values(t).rpm===2300&&sim.ias===105");
    // ESS BUS ON: both displays first, then the PFD alone without the second radios and the audio panel.
    await at(20, 9);
    await check("$('mfd').textContent&&$('pfd').textContent.includes('ALTERNATOR')&&$('pfd').textContent.includes('LOW VOLTS')&&$('loss').disabled");
    await at(20, 16);
    await e("selectTab('radios',false);render()");
    await check("!$('mfd').textContent&&$('pfd').textContent.includes('MAN IN')&&$('event').textContent.startsWith('ESS BUS ON')&&$('COM1value').textContent==='×'&&!$('audio').innerHTML.includes(lime)");
    await at(20, 9);
    await check("$('mfd').textContent&&$('audio').innerHTML.includes(lime)");
    // Pulling the transponder breaker closes its menu and leaves its keys without effect.
    await at(20, 14);
    await e("act(0,'XPDR')");
    await check("menu==='xp'&&!$('xpBtn').disabled&&$('pfd').textContent.includes('XPDR 1200')");
    await at(20, 17);
    await check("!menu&&$('xpBtn').disabled&&$('identBtn').disabled&&$('vfrBtn').disabled&&$('pfd').textContent.includes('XPDR off')&&$('event').textContent==='ESS BUS ON · XPDR BREAKER OUT · COMPOSITE'");
    await e("act(0,'XPDR')");
    await check("!menu");
    await at(21, 6);
    await check("$('pfd').textContent&&$('mfd').textContent&&alerts(powerData(values(t))).every(a=>a[0]==='PITOT OFF')");
    await at(21, 20);
    await check("!$('pfd').textContent&&!$('mfd').textContent&&$('event').textContent==='MASTER OFF'&&$('backup').disabled&&$('loss').disabled&&!$('touchbar').textContent");
    await a.click('#backup', { force: true });
    await e("act(0,'key0')");
    await check("!$('pfd').textContent&&!$('mfd').textContent");
    // The display failure combines with the other new cases.
    for (const id of [17, 18, 19]) {
      await at(id, 16);
      await a.selectOption('#loss', '9');
      await check("!$('pfd').textContent&&$('mfd').textContent.includes(alerts(powerData(values(t)))[0][0])");
    }
    await e("start(21);t=16;render();$('reveal').click()");
    await check("$('result').querySelector('.do').textContent.startsWith('▸ Action')");
    await e('start(0);playing=false;render()');
    await check("$('pfd').textContent&&!$('backup').disabled&&$('audio').innerHTML.includes(lime)");
  },
  async standby({ a, e, check }) {
    const at = (id, time) => e(`start(${id});t=${time};playing=false;render()`);
    const angle = () => e("+$('sby-airspeed').querySelector('.needle').getAttribute('transform').slice(7,-1)");
    await a.click('[data-tab=standby]');
    await check("$('panels').children[1].dataset.tab==='standby'&&$('gauges').querySelectorAll('svg[role=img]').length===3&&$('todoBtn').hidden&&$('sbyBtn').hidden");
    await e("$('simias').value=120;$('simias').dispatchEvent(new Event('input'))");
    assert.equal(await angle(), 30);
    await e("sim.ias=105");
    await at(7, 16);
    assert.equal(await angle(), 7.5);
    await check("$('pfd').textContent.includes('OAT ×')&&$('compassLine').textContent==='Compass 220°'");
    await at(19, 20);
    assert.equal(await angle(), 60 * 1.5 - 150);
    for (const id of [8, 9, 11, 20, 21]) {
      await at(id, 20);
      assert.equal(await angle(), 7.5);
      await check("$('compassLine').textContent==='Compass 220°'&&$('sby-altimeter').textContent.includes('29.92')");
    }
    // The standby altimeter keeps its own pressure setting: 0.01 in is 10 ft.
    await e('start(0);playing=false;render()');
    const hundreds = () => e("[...$('sby-altimeter').querySelectorAll('.needle')].map(n=>+n.getAttribute('transform').slice(7,-1))");
    const before = await hundreds();
    await e("act(0,'CRS+')");
    assert.deepEqual(await hundreds(), before);
    await check("sbyBaro===29.92&&$('baroText').className==='off'&&$('baroText').textContent.includes('10 ft apart')");
    const knob = await a.locator('#sbyKnob').boundingBox();
    await a.mouse.click(knob.x + knob.width * 0.8, knob.y + knob.height / 2);
    await check("sbyBaro===29.93&&$('baroText').className===''");
    assert(Math.abs((await hundreds())[1] - before[1] - 3.6) < 0.01);
    // A quarter turn is nine steps.
    await a.mouse.move(knob.x + knob.width / 2, knob.y + 4);
    await a.mouse.down();
    for (let i = 1; i <= 9; i++) {
      const t = (i * 10 - 90) * (Math.PI / 180);
      await a.mouse.move(knob.x + knob.width / 2 + 20 * Math.cos(t), knob.y + knob.height / 2 + 20 * Math.sin(t));
    }
    await a.mouse.up();
    await check('Math.abs(sbyBaro-30.02)<.011');
    await a.focus('#sbyKnob');
    await a.keyboard.press('ArrowDown');
    await check('Math.abs(sbyBaro-30.01)<.011');
    await a.click('#baroTask');
    await check("qnh&&$('baroText').textContent.startsWith('Altimeter '+qnh)");
    await e('baro=sbyBaro=+qnh;render()');
    await check("$('baroText').className==='good'&&$('baroText').textContent.startsWith('Both set')");
    await e('clearAll()');
    await check("sbyBaro===29.92&&qnh===null");
    await a.click('[data-tab=flight]');
    await at(7, 16);
    await a.click('#todoBtn');
    await check("tab==='study'&&!$('review').hidden&&$('result').querySelector('.do')");
    await a.click('#sbyBtn');
    await check("tab==='standby'&&!$('standby').hidden&&$('review').hidden");
    await at(18, 16);
    await check("!$('todoBtn').hidden&&$('sbyBtn').hidden");
    await a.click('#random');
    await check("blind&&$('todoBtn').hidden&&$('sbyBtn').hidden");
    await a.click('[data-tab=standby]');
    await check("!$('standby').hidden");
    // NAV 2 loses its power with ESS BUS ON: VOR2 drops back to GPS and the softkey skips it.
    await at(20, 9);
    await e("act(0,'CDI');act(0,'CDI')");
    await check('source===2');
    await e('t=16;render()');
    await check('source===0');
    await e("act(0,'CDI')");
    await check('source===1');
    await e("act(0,'CDI')");
    await check('source===0');
    await check("!$('pfd').textContent.includes('DME')");
  },
  // Flight presets after the pitch and power table, the exercise, trend lines, turn rate and bank pointer.
  async presets({ a, e, check }) {
    const pfd = (q) => `$('pfd').querySelectorAll('${q}')`;
    await e('start(0);playing=false;render()');
    assert.deepEqual(await e('poses.map(([,,pitch,rpm,mp,ias,,,range])=>[pitch,rpm,mp,ias,!!range])'), JSON.parse(JSON.stringify(table)));
    // Nothing changes, so there is no trend line.
    await check(pfd('.trend') + '.length===0');
    // The scale turns with the horizon. The pointer stays at the top.
    await e('sim.bank=30;render()');
    await check(`!${pfd('.bank')}[0].hasAttribute('transform')&&${pfd('.bank')}[0].previousElementSibling.getAttribute('transform')==='rotate(-30)'`);
    // Rule of thumb: a bank of 15 % of the true airspeed gives about 3 degrees per second.
    await e('sim.bank=.15*sim.ias*(1+sim.alt*.000017);render()');
    await check(`Math.abs(turnRate()-3)<.25&&!${pfd('g.trend g')}.length`);
    await e('sim.bank=-45;sim.vs=-600;render()');
    await check(`${pfd('g.trend g')}[0].getAttribute('transform')==='rotate(-24)'&&${pfd('path.trend')}.length===1`);
    const turned = await e('t=0;const before=aircraft().hdg;t=6;(before-aircraft().hdg+360)%360');
    assert(Math.abs(turned + 6 * (await e('turnRate()'))) <= 1, `turned ${turned}`);
    await e('t=0;Object.assign(sim,defaults);render()');
    // With reduced motion a preset is there at once.
    await a.click('[data-pose="6"]');
    await check('!flying&&sim.ias===73&&sim.rpm===2700&&sim.mp===16');
    await a.click('#restore');
    // Attitude and power change first, the airspeed follows. The numbers on the displays stay rounded.
    await a.emulateMedia({ reducedMotion: 'no-preference' });
    await a.click('[data-pose="4"]');
    await a.waitForFunction('sim.ias<95');
    await check('sim.ias>60&&sim.pitch===3&&sim.mp===19.5&&sim.rpm===2400&&speedTrend()<-6');
    await check(`${pfd('path.trend')}.length===1&&!/\\d\\.\\d{3,}/.test($('deck').textContent.replace(/1[12]\\d\\.\\d{3}/g,''))`);
    await a.waitForFunction('!flying');
    await check(`sim.ias===60&&accel===0&&$('tip').textContent.includes('19 to 20 inHg')&&$('tip').textContent.includes('p.170–171')&&!${pfd('.trend')}.length`);
    assert.deepEqual(await a.$$eval('#poses [aria-pressed=true]', (all) => all.map((b) => b.textContent)), ['Slow flight']);
    // A slider takes over from a preset.
    await a.click('[data-pose="1"]');
    await e("$('simias').value=90;$('simias').dispatchEvent(new Event('input'))");
    await check('!flying&&accel===0&&toward===null&&sim.ias===90');
    // Every preset can be set by hand, and the exercise says what is still open.
    for (let n = 0; n < 7; n++) {
      await e(`goal=${n};Object.assign(sim,{pitch:10,rpm:2050,mp:27.5,ias:140});render()`);
      if (n) await check("$('tip').textContent.includes('Still open: pitch, RPM, manifold pressure, airspeed')");
      await e('(()=>{const [,,pitch,rpm,mp,ias]=poses[goal];Object.assign(sim,{pitch,rpm,mp:mp||fullThrottle(),ias});render()})()');
      await check("$('tip').textContent.startsWith('Right. '+poses[goal][0])");
      await check("inputs.every(([id,,min,max])=>sim[id]>=min&&sim[id]<=max)");
    }
    await a.click('#poseTask');
    await check("goal!==6&&$('tip').textContent.startsWith('Set this: '+poses[goal][0])");
    // The exercise text is for screen readers too, but each text only once.
    await check("$('tip').getAttribute('aria-live')==='polite'&&(()=>{const node=$('tip').firstChild;render();return node===$('tip').firstChild})()");
    // The presets have a link of their own. It ends with a reset, a layout key or a click on a layout.
    for (const end of ["$('restore').click()", "document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'3',bubbles:true}))", "document.querySelector('[data-view=pfd]').click()"]) {
      await e("setLayout('both');$('poseTask').click()");
      await check('withPresets');
      await e(end);
      await check('!withPresets');
    }
    // From the engine page back to the sliders: the PFD is in view again.
    await e("setLayout('mfd');selectTab('motor');selectTab('flight')");
    await check("$('deck').dataset.layout==='both'");
    await a.setViewportSize({ width: 390, height: 844 });
    await e("location.hash='presets'");
    await a.waitForFunction("withPresets&&$('deck').dataset.layout==='pfd'");
    await a.click('[data-tab=motor]');
    await check("$('deck').dataset.layout==='mfd'");
    await a.click('[data-tab=flight]');
    await check("$('deck').dataset.layout==='pfd'");
    await a.setViewportSize({ width: 1440, height: 950 });
    await a.click('#restore');
    await check('goal===null&&sim.rpm===2300');
    // A blocked probe: the indication sinks, so the trend line points down.
    await e('start(19);t=14;playing=false;render()');
    await check(`speedTrend()<-5&&${pfd('path.trend')}.length===1`);
  },
  async panel({ a, e, check }) {
    await e('start(0);playing=false;render()');
    await a.click('#audio [data-key=BACKUP]');
    await check("back&&$('pfd').textContent.includes('OIL PRES')&&$('mfd').textContent.includes('OIL PRES')");
    await a.click('#backup');
    await a.selectOption('#profile', 'school');
    await e("act(1,'key0');act(1,'key2')");
    await check("$('mfd').textContent.includes('TTL TIME IN SVC')&&$('mfd').textContent.includes('GAL REM')");
    await e("act(1,'key6');act(1,'key4')");
    await check('fuelEst===39.2&&spent===0');
    await e("act(1,'key10')");
    await check("schoolPage===''");
    await a.click('#restore');
    await a.click('[data-pose="0"]');
    await a.waitForFunction('!flying');
    await e('t=15;render()');
    await check('aircraft().alt>3600&&sim.ias===76');
    await a.click('[data-tab=motor]');
    await a.click('#sweep');
    await a.waitForFunction('sim.mix>1');
    await e('sim.mix=99');
    await a.waitForFunction('!sweep');
    await check("peaks(values(t)).order.join()==='2,0,1,3'&&$('peakText').textContent.includes('4/4')");
    await a.click('#rich');
    await check('sim.mix===0');
    await a.click('[data-tab=radios]');
    await a.locator('#radioControls [data-cmd="k+"]').first().click();
    await a.locator('#radioControls [data-cmd=swap]').first().click();
    await check('rx.COM.channels[0][0]===123475');
    await a.click('#audio [data-key="mic:1"]');
    await check('mic===1&&listen[1]');
    await a.click('#xpBtn');
    for (const n of ['CODE', '4', '5', '2', '1']) await a.click(`#digits [data-xp="${n}"]`);
    await check("xp.code==='1200'&&xp.draft==='4521'");
    await a.waitForFunction("xp.code==='4521'");
    await a.click('#vfrBtn');
    await check("xp.code==='1200'");
    await a.click('#vfrBtn');
    await check("xp.code==='4521'");
    await e("xpPress('XPDR');xpPress('CODE');xpPress('3');xp.due=now()-1");
    await a.waitForFunction('!menu && !xp.draft');
    await check("xp.code==='4521'");
    await a.click('#identBtn');
    await check('xp.ident>now()');
    await e("act(1,'FPL');act(1,'FMS+');act(1,'ENT')");
    await check("destination===3&&page==='MAIN'");
    await a.click('#random');
    await check("blind&&tab==='study'&&$('scenario').value===''");
    await a.selectOption('#answer', String(await e('k')));
    await a.click('#check');
    await check("!blind&&$('result').textContent.startsWith('Correct')");
  },
  // Knobs turn by dragging, one step every 15 degrees. A press still steps once and the centre syncs.
  async knobs({ a, e, check }) {
    const ring = async (unit, id, degrees, radius) => {
      const [x, y, k] = await a.evaluate(
        ([u, d]) => {
          const m = document.querySelector(`#${u} [data-key="${d}"]`).getScreenCTM();
          return [m.e, m.f, m.a];
        },
        [unit, id],
      );
      const at = (d) => [x + k * radius * Math.cos((d * Math.PI) / 180), y + k * radius * Math.sin((d * Math.PI) / 180)];
      await a.mouse.move(...at(-60));
      await a.mouse.down();
      for (let i = 1; i <= 12; i++) await a.mouse.move(...at(-60 + (degrees * i) / 12));
      await a.mouse.up();
      await a.waitForTimeout(150);
      return [x, y, k];
    };
    await e('start(0);playing=false;hdg=220;setAlt=3500;render()');
    await ring('pfdunit', 'HDG+', 152, 24);
    await check('hdg===230');
    await ring('pfdunit', 'ALT+', -47, 24);
    await check('setAlt===3200');
    await ring('pfdunit', 'COM:M+', 32, 40);
    await check('rx.COM.channels[0][1]===125450');
    await ring('pfdunit', 'COM:k+', 32, 24);
    await check('rx.COM.channels[0][1]===125500');
    // Clockwise shows a larger area, as in the Garmin guides.
    const range = await e('range');
    await ring('mfdunit', 'OUT', 17, 24);
    assert.equal(await e('range'), range + 1);
    const [x, y, k] = await ring('pfdunit', 'HDG+', 0, 24);
    await check('hdg===231');
    await a.mouse.click(x - 24 * k, y);
    await check('hdg===230');
    await a.mouse.click(x, y);
    await check('hdg===aircraft().hdg');
    await e("location.hash='multi'");
    await a.waitForFunction("$('deck').dataset.layout==='mfd'");
  },
  async widths({ a, e }) {
    for (const width of [390, 768, 1024, 1440]) {
      await a.setViewportSize({ width, height: 940 });
      await e('clearAll()');
      for (const name of ['flight', 'standby', 'motor', 'radios', 'study', 'inspect']) {
        await e(`selectTab('${name}')`);
        const w = await e('document.documentElement.scrollWidth');
        assert(w <= width + 1, `${name} ${width} ${w}`);
      }
    }
  },
};
for (let i = 0; i < 4; i++)
  parts['model' + (i + 1)] = async ({ a, e, check }) => {
    await a.setViewportSize({ width: 890, height: 710 });
    await e("sim.heading=143;act(0,'SYNC');sim.rpm=2410;render()");
    await check('hdg===143');
    await e("selectTab('inspect')");
    await a.locator('#models button').nth(i).click();
    const frame = a.frameLocator('iframe');
    await frame.locator('canvas').first().waitFor({ state: 'visible' });
    await frame.locator('#loader').waitFor({ state: 'hidden' });
    await a.waitForTimeout(300);
    await a.click('#closeModel');
    await check("!$('modelsBox').open&&!document.querySelector('iframe')&&sim.rpm===2410&&!playing");
  };
// ONLY=standby,widths runs just these parts.
const only = process.env.ONLY?.split(','),
  wanted = only ? Object.fromEntries(only.map((name) => [name, parts[name]])) : parts;
(async () => {
  const b = await chromium.launch();
  const results = await Promise.allSettled(
    Object.entries(wanted).map(async ([name, run]) => {
      const context = await b.newContext({ offline: true, viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' }),
        a = await context.newPage(),
        errors = [];
      a.on('pageerror', (x) => errors.push(x.message.slice(0, 200)));
      a.setDefaultTimeout(name.startsWith('model') ? 60000 : 12000);
      await a.goto(file);
      const e = (code) => a.evaluate(code);
      const check = async (code) => assert(await e(code), code);
      await run({ a, e, check });
      assert.deepEqual(errors, []);
      await context.close();
    }),
  );
  await b.close();
  const names = Object.keys(wanted);
  results.forEach((r, i) => console.log(names[i], r.status === 'fulfilled' ? 'passed' : 'FAILED ' + (r.reason.message ?? r.reason).split('\n').slice(0, 4).join(' ')));
  process.exitCode = results.some((r) => r.status === 'rejected') ? 1 : 0;
})();
