// The document is the fullscreen target so the HUD and modal stay with the canvas.
export function screenController(doc) {
  const root = doc.documentElement;
  const enter = root.requestFullscreen ?? root.webkitRequestFullscreen;
  const leave = doc.exitFullscreen ?? doc.webkitExitFullscreen;
  return {
    get active() {
      return !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    },
    get supported() {
      return !!(enter && leave && (doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? true));
    },
    toggle() {
      // Both calls must originate in the user's click handler.
      if (this.active) return leave.call(doc);
      if (enter === root.requestFullscreen) return enter.call(root, { navigationUI: 'hide' });
      return enter.call(root);
    },
  };
}

export function initSettings(sound, reset) {
  const dialog = document.getElementById('settings');
  const opener = document.getElementById('openSettings');
  const fullscreen = document.getElementById('fullscreen');
  const help = document.getElementById('screenHelp');
  const mute = document.getElementById('mute');
  const screen = screenController(document);
  const installed = window.matchMedia('(display-mode: standalone)');
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function sync() {
    const standalone =
      installed.matches || navigator.standalone || window.matchMedia('(display-mode: fullscreen)').matches;
    fullscreen.disabled = !screen.supported && !screen.active;
    fullscreen.setAttribute('aria-checked', String(screen.active || (fullscreen.disabled && !!standalone)));
    help.textContent = '';
    if (!fullscreen.disabled) return;
    if (standalone) help.textContent = 'Игра уже открыта без панелей браузера.';
    else if (apple)
      help.textContent =
        'В Safari нажми «Поделиться» → «На экран „Домой“». Открой игру с нового значка, чтобы скрыть панели браузера.';
    else
      help.textContent = 'В этом окне полный экран недоступен. Открой ссылку в отдельной вкладке браузера.';
  }
  function reportFailure() {
    sync();
    if (!fullscreen.disabled)
      help.textContent = screen.active
        ? 'Выйди из полного экрана средствами браузера.'
        : 'Браузер не разрешил полный экран. Попробуй открыть игру в отдельной вкладке.';
  }
  fullscreen.onclick = async () => {
    try {
      await screen.toggle();
      sync();
    } catch {
      reportFailure();
    }
  };
  for (const event of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(event, sync);
  for (const event of ['fullscreenerror', 'webkitfullscreenerror'])
    document.addEventListener(event, reportFailure);
  const music = document.getElementById('music');
  music.onclick = () => music.setAttribute('aria-checked', String(sound.toggleMusic()));
  mute.onclick = () => {
    const muted = sound.toggle();
    mute.classList.toggle('off', muted);
    mute.setAttribute('aria-checked', String(!muted));
  };
  function openSettings() {
    if (dialog.open) return;
    reset();
    sync();
    document.getElementById('done').textContent = document.body.classList.contains('running')
      ? 'Продолжить'
      : 'Готово';
    dialog.showModal();
    sound.pause(true);
  }
  opener.onclick = openSettings;
  // After a fast drag on the canvas Chrome can deliver touchend on the
  // button but skip the synthetic click. Ignore releases outside the button.
  opener.addEventListener(
    'touchend',
    (event) => {
      if (event.touches.length || event.changedTouches.length !== 1) return;
      const { clientX, clientY } = event.changedTouches[0];
      if (!opener.contains(document.elementFromPoint(clientX, clientY))) return;
      event.preventDefault();
      openSettings();
    },
    { passive: false },
  );
  document.getElementById('done').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    sound.pause(false);
    reset();
    if (document.body.classList.contains('running') || !opener.matches(':focus-visible')) opener.blur();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  return dialog;
}
