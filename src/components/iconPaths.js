/**
 * Shapes of the few inline icons (24 x 24 grid, drawn with currentColor strokes), as plain data so
 * both the React icons (Icons.jsx) and the build-time static shell (scripts/edition-shell.mjs) draw
 * exactly the same thing. Each icon is a list of [tag, attributes].
 */
export const ICON_SHAPES = {
  calendar: [
    ['rect', { x: '3.5', y: '5', width: '17', height: '15.5', rx: '1.5' }],
    ['path', { d: 'M3.5 10h17M8 3v4M16 3v4' }],
  ],
  cloud: [['path', { d: 'M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.9 10.6 3.95 3.95 0 0 1 17.5 18.5Z' }]],
  moon: [['path', { d: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z' }]],
  // Ticker controls: solid shapes (the .ed-ico--solid class fills them), so the button shows a picture, not a letter
  pause: [
    ['rect', { x: '6', y: '5', width: '4', height: '14', rx: '0.6' }],
    ['rect', { x: '14', y: '5', width: '4', height: '14', rx: '0.6' }],
  ],
  play: [['path', { d: 'M7.5 4.8v14.4a.6.6 0 0 0 .9.5l11.2-7.2a.6.6 0 0 0 0-1L8.4 4.3a.6.6 0 0 0-.9.5Z' }]],
  sun: [
    ['circle', { cx: '12', cy: '12', r: '4' }],
    ['path', { d: 'M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8' }],
  ],
};
