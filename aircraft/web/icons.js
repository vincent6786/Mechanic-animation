import { icon as basic } from '../../web/icons.js';
const paths = {
  plane: 'm3 14 7-4 1-7 1-1 1 1 1 7 7 4v2l-7-1-.6 4 2.6 2v1l-4-1-4 1v-1l2.6-2-.6-4-7 1Z',
  panel: 'M3 20V9a9 7 0 0 1 18 0v11ZM6 10h4v6H6zm8 0h4v6h-4zM11 6h2',
  wheel: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M11 12h2',
};
export const icon = (k) =>
  paths[k]
    ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[k] +
      '"/></svg>'
    : basic(k);
