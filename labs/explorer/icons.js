const paths = {
  home: 'M3 21V9l9-6 9 6v12h-4V11H7v10H3ZM7 15h10M7 19h10',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  book: 'M12 6c-3-2-6-2-10-2v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15',
  walk: 'M2 12Q6 5 12 5t10 7q-4 7-10 7T2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z',
  engine: 'M7 3h10v6.5H7zM7 6h10M12 9.5v4.2m0 0a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z',
  controls: 'M10 3h4a1 1 0 0 1 1 1v4a3 3 0 0 1-6 0V4a1 1 0 0 1 1-1Zm2 8v5m-6 5a6 5 0 0 1 12 0Z',
  fuel: 'M12 3c-.9 4-6 7.2-6 12a6 6 0 0 0 12 0c0-4.8-5.1-8-6-12Zm-2.7 12a2.7 2.7 0 0 0 2.7 2.7',
  avionics: 'M3 5h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm2.5 9 4-4 3 3 2-2 4 4M8 21h8',
  power: 'M13 2.5 5.5 13.500H12l-1 8 7.5-11H12l1-8Z',
  gear: 'M4 3h16M12 3v5l-6 6m6-6 6 6M3 15a3 3 0 1 1 6 0v3a3 3 0 1 1-6 0ZM15 15a3 3 0 1 1 6 0v3a3 3 0 1 1-6 0Z',
  structure: 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  cube: 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  cabin:
    'M3 4h18a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm9 0v15M5 8h4v5H5zM15 8h4v5h-4zM6 16h2m8 0h2',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  full: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4v16l13-8Z',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  overview: 'M10.7 4.1Q12 0 13.3 4.1L14 9l8 5v2l-8-2.5-.8 5 2.8 2v1.2L12 21l-4 .7v-1.2l2.8-2-.8-5L2 16v-2l8-5Z',
  ventilation:
    'M12 2a10 10 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0M12 2v7M12 15v7M2 12h7M15 12h7M5 5l5 5M14 14l5 5M5 19l5-5M14 10l5-5',
  air: 'M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2-4M4 16h10a3 3 0 1 1-3 3',
  tag: 'M21 13 13 21 3 11V3h8ZM7 7h.4v.4H7z',
  target: 'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  fit: 'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
}
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>'
