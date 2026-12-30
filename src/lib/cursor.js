export const CURSOR_PATH =
  "M5 3.8Q3 3 3.8 5L9.6 19.6Q10.5 21.6 11.4 19.6L13.3 14.4Q13.6 13.6 14.4 13.3L19.6 11.4Q21.6 10.5 19.6 9.6Z";

export const cursorSvg = (color, size = 34) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 28 28"><path d="${CURSOR_PATH}" fill="${color}" stroke="#fff" stroke-width="0.8" stroke-linejoin="round"/></svg>`;