// Animation der Übung, runde Vorschaubilder und das Fenster „Technik“.
import { bodyFigure } from '../body.js';
import { MUSCLES } from '../catalog.js';
import { mediaFor } from '../media.js';
import { button, h, icon, openSheet } from '../ui.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const figureBox = (exercise) => h('div', { class: 'stage plain' }, bodyFigure(exercise));

// Stumme Endlosschleife mit Pause-Knopf. Verweigert das iPhone den automatischen Start (z. B. im Stromsparmodus)
// oder ist „Bewegung reduzieren“ an, bleibt das Vorschaubild mit Abspielknopf stehen.
function clip(media, exercise) {
  let wanted = !reducedMotion.matches;
  let visible = false;
  const video = h('video', { poster: media.poster, muted: true, playsinline: true, loop: true, preload: 'auto', disablepictureinpicture: true, disableremoteplayback: true, 'aria-hidden': 'true' });
  video.muted = true; // muss vor dem Laden stehen, sonst startet Safari nicht von selbst
  video.src = media.video;
  const toggle = h('button', { type: 'button', class: 'clip-toggle' });
  const stage = h('div', { class: 'stage waiting' }, h('div', { class: 'clip' }, video), toggle);

  const show = () => {
    stage.classList.remove('waiting');
    stage.classList.toggle('stopped', video.paused);
    toggle.setAttribute('aria-label', video.paused ? 'Animation abspielen' : 'Animation anhalten');
    toggle.replaceChildren(icon(video.paused ? 'play' : 'pause'));
  };
  const sync = () => {
    if (!wanted || !visible || document.hidden) video.pause();
    else {
      video.play().catch((error) => {
        if (error.name === 'AbortError') return; // nur unterbrochen, z. B. weil die Seite gewechselt wurde
        wanted = false;
        video.pause();
        show();
      });
    }
    show();
  };
  toggle.addEventListener('click', () => {
    wanted = video.paused;
    if (wanted && video.error) video.load();
    sync();
  });
  video.addEventListener('play', show);
  video.addEventListener('pause', show);
  // Läuft nur, solange sie zu sehen ist. Das spart Akku.
  new IntersectionObserver((entries) => { visible = entries.at(-1).isIntersecting; sync(); }).observe(stage);
  stage.resume = sync;

  // Fehlt sogar das Vorschaubild, tritt die Körperfigur an die Stelle.
  const probe = new Image();
  probe.onerror = () => {
    if (!video.error) return;
    video.pause();
    stage.className = 'stage plain';
    stage.replaceChildren(bodyFigure(exercise), ...stage.querySelectorAll('.stage-action'));
  };
  video.addEventListener('error', () => { wanted = false; show(); probe.src = media.poster; }, { once: true });
  return stage;
}

// iOS hält Videos an, wenn die App in den Hintergrund geht.
document.addEventListener('visibilitychange', () => {
  document.querySelectorAll('.stage').forEach((stage) => stage.resume?.());
});

const animation = (exercise) => {
  const media = mediaFor(exercise?.id);
  return media ? clip(media, exercise) : figureBox(exercise);
};

// Große Fläche oben im Training, mit Knopf „Technik“.
export function exerciseStage(exercise, name) {
  const stage = animation(exercise);
  stage.append(button('Technik', () => showTechnique(exercise, name), 'secondary small stage-action'));
  return stage;
}

// Rundes Vorschaubild. Ohne Animation zeigt es die Körperfigur.
export function exerciseThumb(exercise) {
  const media = mediaFor(exercise?.id);
  return media
    ? h('span', { class: 'thumb clip' }, h('img', { src: media.poster, alt: '', decoding: 'sync' }))
    : h('span', { class: 'thumb' }, bodyFigure(exercise, 'auto'));
}

const muscleList = (title, ids, kind) => ids.length > 0 && h('div', {},
  h('h3', { class: `muscle-title ${kind}` }, title),
  h('p', {}, ids.map((id) => MUSCLES[id]?.name ?? id).join(', ')));

export function showTechnique(exercise, name = exercise.name) {
  const media = mediaFor(exercise?.id);
  const { primary = [], secondary = [] } = exercise ?? {};
  return openSheet(name, () => [
    media && animation(exercise),
    h('section', { class: 'muscles' },
      bodyFigure(exercise),
      h('div', { class: 'muscle-lists' },
        muscleList('Hauptmuskeln', primary, 'main'),
        muscleList('Hilfsmuskeln', secondary, 'helper'))),
    media && h('section', { class: 'guide' }, h('h3', {}, 'Ausführung'), h('ol', {}, media.steps.map((step) => h('li', {}, step)))),
    media && h('section', { class: 'guide' }, h('h3', {}, 'Tipps'), h('ul', {}, media.tips.map((tip) => h('li', {}, tip)))),
    !media && h('p', { class: 'muted' }, 'Zu dieser Übung gibt es noch keine Animation und keine Anleitung.'),
  ].filter(Boolean), { tall: true });
}
