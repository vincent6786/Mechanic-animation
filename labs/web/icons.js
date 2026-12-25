const paths = {
  gear: 'M9 3 10 1.8h4L15 5l2 .9 3-.4 2 3.4-2.3 2.2v2L22 15l-2 3.6-3-.6-2 1-1 3h-4l-1-3-2-1-3 .6L2 15l2.3-2v-2L2 9l2-3.5L7 6l2-1Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  cube: 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10',
  cut: 'm12 2-9 5v10l9 5 9-5V7ZM12 2v10l9 5M3 17l9-5M6 8v5m3-7v5',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  info: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M12 11v6m0-10v.5',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  label: 'M3 3h9L22 13l-9 9L3 12zM9 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  flame:
    'M12 22C3 22 2 14 7 8c0 3 2 3 2 3C9 6 14 5 13 1c4 3 5 6 4 9l2-2c6 10-1 14-7 14ZM12 22c-4-1-4-5 1-9 0 3 5 6-1 9',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  x: 'M6 6l12 12M6 18 18 6',
  home: 'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  chevron: 'm6 9 6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  camera: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  rotate: 'M2 10c3-5 17-5 20 0 2 5-6 8-12 7M2 10v5h5M2 10l5-1',
  mouse: 'M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7M12 6v4',
  pulse: 'M2 12h5l3-8 4 16 3-8h5',
  pause: 'M6.5 4.5h3v15h-3ZM14.5 4.5h3v15h-3Z',
  play: 'M7 4.5 19 12 7 19.5Z',
  next: 'M5 5 15 12 5 19ZM19 5v14',
  back: 'M19 5 9 12 19 19ZM5 5v14',
};
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="' +
  (['pause', 'play', 'back', 'next'].includes(name) ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  paths[name] +
  '"/></svg>';
