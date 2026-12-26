// Eigene, schlichte Körperfigur von vorne und hinten. Gezeichnet ist nur die linke Hälfte, die rechte ist gespiegelt.

const OUTLINE = '<ellipse cx="50" cy="15" rx="8.5" ry="11"/>'
  + '<path d="M50 22H45.5V30C42 34 33 34.5 28 37C22 40 20.5 46 20.5 53C18 60 16.5 67 15.5 74C12 83 9.5 94 8.5 105C6.5 110 6 116 8 119C10 121 12.5 118 13.5 113C14 109 13.5 107 14 104C18 96 22 86 23.5 76C26.5 69 28.5 62 29.5 55C31.5 64 34 74 34.5 83C32 91 29.5 99 29 108C28 122 30 138 33.5 152C31.5 163 33.5 178 37.5 190C38 195 36 199 33.5 202C34 205 43 205 45 202C46 197 45 193 45 189C47.5 177 48.5 165 46.5 153C48.5 141 49.5 128 50 116Z"/>';

const FRONT = {
  brust: '<path d="M49.2 40.5C44 38.5 38 39 34.5 42C31.5 45 31 51 33 55.5C36 60 45 60.5 49.2 56.5Z"/>',
  schulter_vorn: '<path d="M37.5 37C31 36.5 26.5 41 26 49.5C29 48.5 31 46 32 43.5C33.5 40.5 35.5 39 38.5 38Z"/>',
  schulter_seite: '<path d="M31 37C24.5 38.5 21.5 44 21.7 52.5C23 52 24.3 51 25 50C25 44 27 39.5 31 37Z"/>',
  bizeps: '<path d="M28.8 49.5C25 51 21.5 53.5 20.5 57C18.8 62 17.8 67 17.7 71C19.5 73.5 23 73.5 24.3 71C27 64.5 28.8 57 28.8 49.5Z"/>',
  unterarme: '<path d="M16.8 74.5C13.5 82 11 92 10 102.5L13 103.5C17 95.5 20.5 86.5 22 76C20.3 76.8 18.2 76.2 16.8 74.5Z"/>',
  bauch: '<path d="M49.2 60.5L42.5 61.5C41.5 64 41.2 67 41.2 70H49.2ZM41.2 71.5H49.2V80.5H41.3ZM41.4 82H49.2V91H42ZM42.3 92.5H49.2V108C46 104 43.5 98.5 42.3 92.5Z"/>',
  abduktoren: '<path d="M34 90C31.5 96 30 103 30 111C32 109 33.5 106.5 35 104.5C36 100 35.5 94.5 34 90Z"/>',
  quadrizeps: '<path d="M35.3 106.5C32 110 30.3 116 30.6 123C31 134 32.8 143 35 149.5C38 152 42.5 151.5 44.7 148.5C46 138 44.5 124 40.5 114C39 110.5 37.3 108 35.3 106.5Z"/>',
  adduktoren: '<path d="M39 107.5C43.5 114 46 126 46.3 139C48 131 49 122 49.2 115C46 113 42.5 110.5 39 107.5Z"/>',
  waden: '<path d="M35 157C33.8 166 35 176 38 185.5C38.8 176 38.3 165 36.5 157ZM45.4 157C43.6 165 43 175 43.6 184.5C46 175 47 165 45.4 157Z"/>',
};

const BACK = {
  ruecken_oben: '<path d="M49.2 27H46.8V31C44.5 35 39.5 36.5 34.5 37.8C39.5 41 42.5 45.5 43.5 51.5C44.5 59 46.5 67 49.2 73.5Z"/>',
  schulter_seite: '<path d="M31 37C24.5 38.5 21.5 44 21.7 52.5C23 52 24.3 51 25 50C25 44 27 39.5 31 37Z"/>',
  schulter_hinten: '<path d="M32.5 38.3C28.5 40 26.3 44.5 26.2 50.5C31 50.5 37 48.5 41 46C39 42.5 36 39.7 32.5 38.3Z"/>',
  trizeps: '<path d="M28.8 52C25.5 52.3 22 53.8 20.6 56.8C18.8 62 17.8 67 17.7 71C19.5 73.5 23 73.5 24.3 71C27 64.5 28.6 58 28.8 52Z"/>',
  unterarme: '<path d="M16.8 74.5C13.5 82 11 92 10 102.5L13 103.5C17 95.5 20.5 86.5 22 76C20.3 76.8 18.2 76.2 16.8 74.5Z"/>',
  lat: '<path d="M30.8 52C35 51.8 39 50 42 48C43 60 45 68.5 48.4 76.5C45.5 82 41.5 86.5 36.3 88.5C36 77 32.5 64 30.8 52Z"/>',
  ruecken_unten: '<path d="M49.2 78.5C46.5 83.5 43 87.5 38.8 89.8C41.5 93 45.5 97.5 49.2 101.5Z"/>',
  abduktoren: '<path d="M35.6 90.5C32.5 96 30.6 102 30 109C32.5 103.5 37 100.5 43 99.5C40.5 96 38 93 35.6 90.5Z"/>',
  gesaess: '<path d="M49.2 103.5C43 100 34.5 102 31.5 109C29.8 116 34 122 41 122C46 122 49.2 119.5 49.2 115.5Z"/>',
  beinbeuger: '<path d="M30.4 118.5C30.4 131 32 142 34.8 151.5C37 153 38.3 150.5 39.6 148.5C41 150.5 43 153 45.2 151.5C47.3 142 48.6 132 49 121.5C43.5 126 35 125 30.4 118.5Z"/>',
  waden: '<path d="M34.8 156C32.5 166 34.5 178 38.8 186.5C40 188 42 188 43 186.5C46.5 177 47.5 166 45.4 156C42 159.5 38 159.5 34.8 156Z"/>',
};

export const drawnMuscles = [...new Set([...Object.keys(FRONT), ...Object.keys(BACK)])];

const half = (shapes, kind) => {
  const muscles = Object.entries(shapes).map(([id, path]) => `<g class="muscle ${kind(id)}">${path}</g>`).join('');
  const left = `<g class="skin">${OUTLINE}</g>${muscles}`;
  return `${left}<g transform="matrix(-1 0 0 1 100 0)">${left}</g>`;
};

// side: 'both' oder 'auto' (nur die Seite, auf der mehr Hauptmuskeln zu sehen sind)
export function bodyFigure({ primary = [], secondary = [] } = {}, side = 'both') {
  const kind = (id) => (primary.includes(id) ? 'main' : secondary.includes(id) ? 'helper' : '');
  const count = (shapes) => primary.filter((id) => id in shapes).length;
  const back = count(BACK) > count(FRONT);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', side === 'both' ? '0 0 196 208' : '0 0 100 208');
  svg.setAttribute('class', 'body-figure');
  svg.setAttribute('aria-hidden', 'true'); // die Muskeln stehen in „Technik“ als Text daneben
  // nur feste Zeichnungen von oben
  svg.innerHTML = side === 'both'
    ? `${half(FRONT, kind)}<g transform="translate(96 0)">${half(BACK, kind)}</g>`
    : half(back ? BACK : FRONT, kind);
  return svg;
}

// Alle Muskeln eines Trainingstags. Was irgendwo Hauptmuskel ist, zählt nicht mehr als Hilfsmuskel.
export function dayMuscles(items, exercises) {
  const all = items.map((item) => exercises.get(item.exerciseId)).filter(Boolean);
  const primary = [...new Set(all.flatMap((e) => e.primary))];
  const secondary = [...new Set(all.flatMap((e) => e.secondary))].filter((id) => !primary.includes(id));
  return { primary, secondary };
}
