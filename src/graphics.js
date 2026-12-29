import { createCanvasView } from './canvas-view.js';
import { createView } from './view.js';

// One simulation, one live surface. Keep the last working frame and its
// controls until the replacement has all the assets it needs.
export function graphics(bind, invalidate) {
  const button = document.getElementById('lightMode');
  const help = document.getElementById('graphicsHelp');
  const problem = document.getElementById('problem');
  const settings = document.getElementById('settings');
  const key = 'vse-doma/graphics';
  let canvas = document.getElementById('world');
  let current,
    light = false,
    ticket = 0;
  try {
    light = localStorage.getItem(key) === 'canvas';
  } catch {
    // Storage is optional, including for the file edition.
  }
  if (!light) {
    try {
      current = createView(canvas);
    } catch {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
      light = true;
      button.hidden = true;
    }
  }
  if (light) current = createCanvasView(canvas, problem);
  bind(canvas);
  button.setAttribute('aria-checked', String(light));

  // Closing a pause while plates are in flight must not change the renderer
  // later, e.g. halfway through a jump or the next visit to the settings.
  function cancelLoad() {
    ++ticket;
    button.disabled = false;
    help.textContent = '';
  }
  button.onclick = async () => {
    if (!settings.open || button.disabled) return;
    const id = ++ticket;
    button.disabled = true;
    help.textContent = light ? 'Включаем 3D…' : 'Загружаем виды гавани…';
    const next = canvas.cloneNode(false);
    let replacement;
    try {
      if (light) replacement = createView(next);
      else {
        replacement = createCanvasView(next);
        if (!(await replacement.loaded)) throw new Error('Missing Canvas plate');
      }
    } catch {
      if (id !== ticket) return;
      button.disabled = false;
      help.textContent = light
        ? '3D недоступно в этом браузере.'
        : 'Графика 2D не загрузилась. Можно продолжить в 3D.';
      return;
    }
    if (id !== ticket || !settings.open) {
      replacement.dispose?.();
      return;
    }
    const previous = current;
    bind(next);
    canvas.replaceWith(next);
    canvas = next;
    current = replacement;
    light = !light;
    previous.dispose?.();
    button.disabled = false;
    button.setAttribute('aria-checked', String(light));
    help.textContent = '';
    problem.hidden = true;
    document.getElementById('start').disabled = false;
    invalidate();
    try {
      if (light) localStorage.setItem(key, 'canvas');
      else localStorage.removeItem(key);
    } catch {
      // The selected mode still works for this session.
    }
  };
  return {
    cancelLoad,
    get light() {
      return light;
    },
    get loading() {
      return current.loading;
    },
    onEvent(event, time) {
      current.onEvent(event, time);
    },
    render(...frame) {
      current.render(...frame);
    },
  };
}
