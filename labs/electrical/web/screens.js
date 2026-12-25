// Original teaching graphics. These depict power availability and display reversion.
import * as T from 'three';
const W = 860,
  H = 616,
  ice = '#d5f1ff',
  mint = '#60efb5',
  white = '#fff',
  dark = '#06111e';
function draw(c, isPfd, s, q) {
  function box(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function line(x, y, a, b, col = ice, d = 2) {
    c.strokeStyle = col;
    c.lineWidth = d;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function text(v, x, y, size = 24, col = white, align = 'center') {
    c.font = 'bold ' + size + 'px Arial';
    c.fillStyle = col;
    c.textAlign = align;
    c.fillText(v, x, y);
  }
  function arc(x, y, r, col, width = 2, start = 0, end = Math.PI * 2) {
    c.beginPath();
    c.strokeStyle = col;
    c.lineWidth = width;
    c.arc(x, y, r, start, end);
    c.stroke();
  }
  function engines() {
    box(0, 44, 168, 530, dark);
    for (const [i, key] of ['RPM', 'MAN IN', 'OIL P', 'OIL T', 'FUEL'].entries()) {
      const y = 95 + 72 * i;
      text(key, 81, y, 22, ice);
      box(18, y + 12, 130, 9, '#344253');
      box(45, y + 12, 79, 9, mint);
      box(73, y + 6, 6, 21, white);
    }
    line(12, 425, 156, 425, '#425568');
    text('ALT LOAD', 82, 471, 22, ice);
    text(q.alt ? 'ON LINE' : '0 A', 82, 514, q.alt ? 28 : 38, q.alt ? mint : '#ff795e');
  }
  box(0, 0, W, H, dark);
  if (!q.ess || (!isPfd && !q.main)) return;
  if (isPfd) {
    const x = q.composite ? 515 : 430;
    box(0, 43, W, 225, '#1264b5');
    box(0, 268, W, 306, '#835434');
    line(0, 268, W, 268, white, 5);
    for (let j = -4; j <= 4; j++) {
      const len = j % 2 ? 28 : 57;
      if (!j) continue;
      line(x - len, 268 + j * 28, x + len, 268 + j * 28, white, 3);
      if (j % 2 === 0) text(Math.abs(j) * 5, x + 79, 276 + j * 28, 19);
    }
    for (let j = -4; j <= 4; j++) {
      const a = (j * Math.PI) / 18;
      line(
        x + Math.sin(a) * 154,
        251 - Math.cos(a) * 154,
        x + Math.sin(a) * 169,
        251 - Math.cos(a) * 169,
        white,
        4,
      );
    }
    for (const d of [-1, 1]) {
      const u = x + 237 * d;
      box(u - 51, 103, 102, 295, '#08121fbf');
      for (let i = -3; i <= 3; i++) {
        const y = 262 + i * 43;
        line(u - 48 * d, y, u - 36 * d, y, white, 2);
        text(d === -1 ? 105 - i * 5 : 3500 - i * 100, u + 4 * d, y + 8, 22);
      }
      box(u - 56, 240, 112, 45, '#000910');
      text(d === -1 ? '105' : '3500', u, 273, 32);
      line(x + d * 47, 268, x + d * 142, 268, dark, 19);
      line(x + d * 47, 268, x + d * 142, 268, '#ffe851', 10);
      line(x + d * 47, 268, x + d * 47, 291, '#ffe851', 10);
    }
    box(x - 7, 261, 14, 14, '#ffeb40');
    const y = 450;
    arc(x, y, 53, dark, 106, 0, Math.PI * 2);
    arc(x, y, 101, ice, 2);
    for (let j = 0; j < 36; j++) {
      const a = (j * Math.PI) / 18;
      line(x + Math.cos(a) * 90, y + Math.sin(a) * 90, x + Math.cos(a) * 100, y + Math.sin(a) * 100, ice, 2);
    }
    for (const [dx, dy, k] of [
      [0, -62, 'N'],
      [70, 7, 'E'],
      [-69, 7, 'W'],
      [0, 81, 'S'],
    ])
      text(k, x + dx, y + dy, 19);
    line(x, y - 54, x, y + 54, mint, 5);
    line(x - 29, y, x + 29, y, white, 5);
    text('360°', x, 341, 23);
    text('GPS', x - 42, y + 33, 18, '#f396ff');
    if (q.composite) engines();
    if (q.alarm) {
      box(609, 476, 244, 59, '#ba1224');
      text('ALTERNATOR', 731, 513, 30);
    } else {
      text(q.composite ? 'COMPOSITE' : 'PFD', 735, 534, 22, ice);
    }
  } else {
    box(165, 45, 695, 526, '#123339');
    for (let i = 0; i < 13; i++) {
      c.beginPath();
      c.moveTo(166, i * 56);
      c.bezierCurveTo(330, i * 38 - 118, 720, i * 56 + 158, 860, i * 45 - 89);
      c.strokeStyle = '#2b5051';
      c.lineWidth = 2;
      c.stroke();
    }
    c.beginPath();
    c.moveTo(286, 584);
    c.bezierCurveTo(551, 377, 290, 277, 812, 39);
    c.lineWidth = 16;
    c.strokeStyle = '#215990';
    c.stroke();
    for (let i = 1; i <= 3; i++) arc(506, 316, i * 78, '#98bbbe', 1.5);
    for (const [x, y, k] of [
      [291, 183, 'A'],
      [414, 482, 'B'],
      [717, 177, 'C'],
      [611, 367, 'D'],
    ]) {
      arc(x, y, 13, '#adcaee', 3);
      text(k, x + 32, y + 8, 21, ice);
    }
    line(368, 555, 655, 67, '#ef78ff', 5);
    line(507, 289, 507, 347, white, 7);
    line(481, 311, 533, 311, white, 7);
    text('MAP  /  DEMO', 719, 548, 21, ice);
    engines();
  }
  box(0, 0, W, 44, dark);
  text('NAV 1', 71, 31, 25, mint);
  text(q.av ? 'NAV 2' : 'NAV 2  OFF', 234, 31, 22, q.av ? white : '#ffce75');
  text('COM 1', 595, 31, 25, mint);
  text(q.av ? 'COM 2' : 'COM 2  OFF', 759, 31, 22, q.av ? white : '#ffce75');
  box(0, 572, W, 44, dark);
  text(
    isPfd
      ? q.composite
        ? 'COMPOSITE     /     ENGINE + FLIGHT'
        : 'PRIMARY FLIGHT DISPLAY'
      : 'ENGINE     /     MAP',
    355,
    603,
    23,
    ice,
  );
}
export function screens(root) {
  const planes = [];
  for (const [k, x] of [
    ['pfd', -0.348],
    ['mfd', 0.348],
  ]) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const plane = new T.Mesh(
      new T.PlaneGeometry(0.43, 0.308),
      new T.MeshStandardMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveMap: map,
        roughness: 1,
        toneMapped: false,
      }),
    );
    plane.position.set(x, 0, 0.091);
    plane.userData = { layer: '82', role: k };
    root.getObjectByName('Panel_mount').add(plane);
    planes.push([canvas.getContext('2d'), plane, k, map]);
  }
  let prev = '';
  return (s, q) => {
    const code = JSON.stringify(s);
    if (code === prev) return;
    prev = code;
    for (const [c, plane, k, map] of planes) {
      draw(c, k === 'pfd', s, q);
      map.needsUpdate = true;
    }
  };
}
// Bus-view legends are baked into the GLB. Swap the ones that name equipment this aircraft does not have.
export function relabel(root) {
  for (const [name, body, size, color] of [
    ['av_legend002', 'COM 2', 14, '#a9bccb'],
    ['av1_legend', 'AUDIO  \u00b7  GMA 1347', 21.5, '#ffffff'],
  ]) {
    const old = root.getObjectByName(name),
      canvas = document.createElement('canvas'),
      c = canvas.getContext('2d'),
      font = 'bold 64px Arial';
    c.font = font;
    canvas.width = Math.ceil(c.measureText(body).width) + 8;
    canvas.height = 80;
    c.font = font;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(body, canvas.width / 2, 42);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const k = (size * 0.001) / 64;
    const plane = new T.Mesh(
      new T.PlaneGeometry(canvas.width * k, canvas.height * k),
      new T.MeshStandardMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveMap: map,
        map,
        transparent: true,
        roughness: 1,
        toneMapped: false,
      }),
    );
    new T.Box3().setFromObject(old).getCenter(plane.position);
    old.parent.worldToLocal(plane.position);
    plane.userData = old.userData;
    old.parent.add(plane);
    old.removeFromParent();
  }
}
