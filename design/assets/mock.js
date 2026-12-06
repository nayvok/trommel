/* Trommel design studio — mock runtime.
 *
 * Everything the prototype knows about the rig lives here: the applied
 * preset, the cards, the miner versions and the eight review states. Values
 * tick once per second, actions mutate the mock state, and the state survives
 * navigation through localStorage so a click-through session feels like one
 * running app. No network, no build step.
 */
(function (global) {
  'use strict';

  var KEY = 'trommel.studio';
  var STORE_OK = true;
  try { localStorage.setItem(KEY + '.probe', '1'); localStorage.removeItem(KEY + '.probe'); }
  catch (e) { STORE_OK = false; }

  /* ------------------------------------------------------------- icons */

  var ICONS = {
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5V8h-3.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    minus: '<path d="M5 12h14"/>',
    square: '<rect x="5.5" y="5.5" width="13" height="13" rx="1.5"/>',
    restore: '<rect x="4.5" y="7.5" width="10" height="10" rx="1.4"/><path d="M8.5 7.5V5.9A1.4 1.4 0 0 1 9.9 4.5h8.2A1.4 1.4 0 0 1 19.5 5.9v8.2a1.4 1.4 0 0 1-1.4 1.4h-1.6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 6.5"/>',
    trash: '<path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12.5h9l1-12.5"/><path d="M10.5 11v5M13.5 11v5"/>',
    pencil: '<path d="M4.5 19.5l4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6" fill="currentColor" stroke="none"/>',
    package: '<path d="M12 3.5l8 4.2v8.6l-8 4.2-8-4.2V7.7z"/><path d="M4 7.7l8 4.3 8-4.3M12 12v8.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    alert: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4.5M12 17.4v.1"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 8v.1"/>',
    spark: '<path d="M13 3L5 13.5h5L9.5 21 18 10.5h-5z"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="M7.5 15.5l4-5 3 3 4-6"/>',
    reset: '<path d="M4.5 5.5v5h5"/><path d="M4.9 10.4A7.5 7.5 0 1 1 6 16.4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3"/>',
    folder: '<path d="M3.5 6.5h6l1.8 2h9.2v10.5a1.5 1.5 0 0 1-1.5 1.5h-14a1.5 1.5 0 0 1-1.5-1.5z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.8 12h16.4M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z"/>'
  };

  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + ICONS[name] + '</svg>';
  }

  /* -------------------------------------------------------------- rig */

  var GPU0 = {
    name: 'NVIDIA GeForce RTX 3080 Ti', short: 'RTX 3080 Ti', base: 100.4,
    power: { target: 300, auto: false, stock: 350 }, core: { lock: true, value: 1620 },
    mem: { lock: true, value: 810 }, fan: 65, load: 98, temp: 63, tempIdle: 38
  };
  var GPU1 = {
    name: 'NVIDIA GeForce RTX 3060', short: 'RTX 3060', base: 24.86,
    power: { target: 130, auto: false, stock: 170 }, core: { lock: true, value: 1500 },
    mem: { lock: true, value: 750 }, fan: 60, load: 99, temp: 55, tempIdle: 36
  };

  var PRESETS = {
    'pearl-wildrig': {
      id: 'pearl-wildrig', name: 'Pearl · WildRig', short: 'Pearl', coin: 'PRL', coinName: 'Pearl',
      pool: 'PearlHash', host: 'pool.pearlhash.xyz:9000', miner: 'WildRig Multi',
      version: '0.51.8', fee: '1.00%'
    },
    'pearl-backup': {
      id: 'pearl-backup', name: 'Pearl backup', short: 'Pearl backup', coin: 'PRL', coinName: 'Pearl',
      pool: 'PearlHash', host: 'pool.pearlhash.xyz:9000', miner: 'WildRig Multi',
      version: '0.51.7', fee: '1.00%'
    }
  };

  var SCENARIOS = [
    { id: 'base', label: '2 карты · майнит' },
    { id: 'one', label: 'Одна карта' },
    { id: 'nogpu', label: 'Нет NVIDIA GPU' },
    { id: 'offline', label: 'Сервис не запущен' },
    { id: 'external', label: 'Внешний майнер' },
    { id: 'nopreset', label: 'Нет пресета' },
    { id: 'missing', label: 'Версия не установлена' },
    { id: 'hot', label: 'Перегрев GPU #1' }
  ];

  var DEFAULTS = {
    version: 47,
    v: 'base', run: true, up: 1113, on: [true, true], preset: 'pearl-wildrig',
    theme: 'dark', shell: 'yaru', dirty: false, tuned: true, range: '24h', deleted: [],
    gpuNames: {}, gpuDeleted: [], historyCard: 'all',
    flags: {
      restartCrash: true, restoreStock: true, notifications: true, startTrommel: true,
      mono: true, startMining: false, simple: true, watchdog: false, allGpus: false,
      lockCore: true, lockMem: true
    },
    watchdog: { threshold: 80, minutes: 5, action: 'notify', limit: 3 },
    poll: 2,
    tuning: { power: 300, core: 1620, mem: 810 }
  };

  var S = null;
  var CONCEPT = '';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    var base = clone(DEFAULTS);
    if (!STORE_OK) return base;
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (saved.version !== DEFAULTS.version) return base;
      var merged = clone(DEFAULTS);
      Object.keys(saved || {}).forEach(function (k) { if (k in merged) merged[k] = saved[k]; });
      merged.flags = Object.assign(clone(DEFAULTS.flags), saved.flags || {});
      merged.watchdog = Object.assign(clone(DEFAULTS.watchdog), saved.watchdog || {});
      merged.tuning = Object.assign(clone(DEFAULTS.tuning), saved.tuning || {});
      if (!Array.isArray(merged.on)) merged.on = clone(DEFAULTS.on);
      return merged;
    } catch (e) { return base; }
  }

  function save() {
    if (!STORE_OK) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ }
  }

  /* --------------------------------------------------------- scenarios */

  function flags() {
    return {
      offline: S.v === 'offline',
      external: S.v === 'external',
      noPreset: S.v === 'nopreset',
      missing: S.v === 'missing',
      hot: S.v === 'hot',
      noGpu: S.v === 'nogpu'
    };
  }

  function gpus() {
    if (S.v === 'nogpu') return [];
    if (S.v === 'one') return [GPU0];
    return [GPU0, GPU1];
  }

  function preset() {
    if (flags().noPreset) return null;
    return PRESETS[S.preset] || PRESETS['pearl-backup'];
  }

  function mining() {
    var f = flags();
    if (f.offline || f.external || f.noPreset || f.noGpu) return false;
    if (!S.run) return false;
    return true;
  }

  /* ---------------------------------------------------------- values */

  function gpuSnap(gpu, i, t) {
    var on = !!S.on[i];
    var running = mining();
    var phase = i * 1.7 + 1;
    var jitter = Math.sin(t / 9 + phase) * 0.008 + Math.sin(t / 3.3 + phase * 2) * 0.0035;
    var hash = running && on ? gpu.base * (1 + jitter) : null;
    var power = running
      ? (gpu.power.auto ? gpu.power.stock : gpu.power.target * (0.99 + 0.008 * Math.sin(t / 7 + phase)))
      : (gpu.power.auto ? 46 : 44);
    var temp = running ? gpu.temp + 0.6 * Math.sin(t / 13 + phase) : gpu.tempIdle;
    if (S.v === 'hot' && i === 1 && running) temp = 86 + 0.8 * Math.sin(t / 5);
    var fan = running ? gpu.fan + Math.round(1.4 * Math.sin(t / 11 + phase)) : 30;
    var load = running ? gpu.load : 2;
    return {
      on: on, running: running, hash: hash, power: power, temp: temp, fan: fan, load: load,
      core: gpu.core.lock ? gpu.core.value : 210, mem: gpu.mem.lock ? gpu.mem.value : 9501,
      coreLock: gpu.core.lock, memLock: gpu.mem.lock, gpu: gpu
    };
  }

  function snap(t) {
    var g = gpus();
    var rows = g.map(function (gpu, i) { return gpuSnap(gpu, i, t); });
    var total = 0;
    var active = 0;
    var power = 0;
    var maxTemp = 0;
    rows.forEach(function (r) {
      if (r.hash) total += r.hash;
      if (r.on) { active++; power += r.power; }
      if (r.temp > maxTemp) maxTemp = r.temp;
    });
    return { rows: rows, total: total, active: active, power: power, maxTemp: maxTemp, running: mining() };
  }

  function fmtHash(v) {
    if (v === null || v === undefined) return '—';
    return v >= 100 ? v.toFixed(1) : v.toFixed(2);
  }
  function fmtClock(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function tempTone(t) { return t >= 80 ? 'hot' : t >= 68 ? 'warm' : ''; }

  /* ---------------------------------------------------------- toasts */

  function toast(text, actionLabel) {
    var host = document.querySelector('[data-slot="toasts"]');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>' + text + '</span>' +
      (actionLabel ? '<button class="btn" data-action="noop">' + actionLabel + '</button>' : '');
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add('toast--leaving');
      setTimeout(function () { el.remove(); }, 220);
    }, 3200);
  }

  /* ------------------------------------------------------- rendering */

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* -------------------------------------------------- popovers and dialogs */

  function closePopover() {
    var pop = document.querySelector('.popover');
    if (pop) pop.remove();
    document.querySelectorAll('[aria-expanded="true"]').forEach(function (item) {
      item.setAttribute('aria-expanded', 'false');
    });
  }

  function placePopover(pop, anchor) {
    var win = document.querySelector('.window');
    if (!win) return;
    var wr = win.getBoundingClientRect();
    var ar = anchor.getBoundingClientRect();
    pop.style.left = '0px';
    pop.style.top = '0px';
    pop.style.visibility = 'hidden';
    win.appendChild(pop);
    var pr = pop.getBoundingClientRect();
    var anchorCenter = ar.left - wr.left + ar.width / 2;
    var left = Math.round(ar.left - wr.left);
    left = Math.max(8, Math.min(left, Math.round(wr.width - pr.width - 8)));
    var top = Math.round(ar.bottom - wr.top + 4);
    if (top + pr.height > wr.height - 8) {
      top = Math.max(8, Math.round(ar.top - wr.top - pr.height - 4));
    }
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    // GtkPopover has a tail aimed at its anchor, not a floating card.
    var tailX = Math.max(16, Math.min(anchorCenter - left, pr.width - 16));
    pop.style.setProperty('--tail-x', tailX + 'px');
    pop.dataset.tail = top > Math.round(ar.bottom - wr.top) ? 'top' : 'bottom';
    pop.style.visibility = '';
  }

  function setComboLabel(combo, value) {
    combo.innerHTML = esc(value) + icon('chevronDown');
    combo.setAttribute('data-value', value);
  }

  function openCombo(combo) {
    var wasOpen = combo.getAttribute('aria-expanded') === 'true';
    closePopover();
    if (wasOpen) return;
    var options = (combo.getAttribute('data-options') || '').split('|').filter(Boolean);
    if (options.length < 2) return;
    var current = combo.getAttribute('data-value') || combo.textContent.trim();
    var pop = document.createElement('div');
    pop.className = 'popover popover--combo';
    pop.setAttribute('role', 'listbox');
    pop.innerHTML = options.map(function (option) {
      return '<button role="option" data-combo-value="' + esc(option) + '"' +
        (option === current ? ' aria-selected="true"' : ' aria-selected="false"') + '>' +
        '<span>' + esc(option) + '</span><span class="combo-check">' + icon('check') + '</span></button>';
    }).join('');
    combo.setAttribute('aria-expanded', 'true');
    placePopover(pop, combo);
  }

  function pickCombo(combo, value) {
    var kind = combo.getAttribute('data-combo') || '';
    if (kind === 'language') {
      closePopover();
      toast('Язык интерфейса меняется только в настоящем приложении');
      return;
    }
    setComboLabel(combo, value);
    closePopover();
    if (kind === 'theme') {
      var theme = value === 'Светлая' ? 'light' : value === 'Тёмная' ? 'dark' : 'system';
      setTheme(theme);
      paintStudio();
    } else if (kind === 'watchdog') {
      S.watchdog.action = value.indexOf('Перезапускать') === 0 ? 'restart' : 'notify';
      save();
      rerender();
    } else if (kind === 'history-card') {
      S.historyCard = value.indexOf('GPU #0') === 0 ? 'gpu0' : value.indexOf('GPU #1') === 0 ? 'gpu1' : 'all';
      save();
      paint();
    }
    combo.focus();
  }

  function lockBackdrop(win) {
    var view = win.querySelector('[data-slot="view"]');
    if (view) { view.classList.add('is-backdrop'); view.inert = true; }
    var hb = win.querySelector('[data-slot="headerbar"]');
    if (hb) hb.inert = true;
    var bar = win.querySelector('[data-slot="bar"]');
    if (bar) bar.inert = true;
  }

  function unlockBackdrop(win) {
    var view = win.querySelector('[data-slot="view"]');
    if (view) { view.classList.remove('is-backdrop'); view.inert = false; }
    var hb = win.querySelector('[data-slot="headerbar"]');
    if (hb) hb.inert = false;
    var bar = win.querySelector('[data-slot="bar"]');
    if (bar) bar.inert = false;
  }

  function openOverlay(html) {
    var win = document.querySelector('.window');
    if (!win) return null;
    // A dialog presented over another dialog makes the parent inert, like
    // adw_dialog_present(); the backdrop stays visible but cannot be clicked.
    win.querySelectorAll('.dialog-layer:not(.dialog-layer--top)').forEach(function (layer) {
      layer.inert = true;
    });
    lockBackdrop(win);
    var layer = document.createElement('div');
    layer.className = 'dialog-layer dialog-layer--top';
    layer.innerHTML = html;
    win.appendChild(layer);
    hydrateIcons(layer);
    return layer;
  }

  function closeTopOverlay() {
    var layers = document.querySelectorAll('.dialog-layer--top');
    if (!layers.length) return false;
    var top = layers[layers.length - 1];
    var win = top.parentNode;
    top.remove();
    if (!document.querySelector('.dialog-layer--top')) {
      win.querySelectorAll('.dialog-layer').forEach(function (layer) { layer.inert = false; });
      if (!win.querySelector('.dialog-layer')) unlockBackdrop(win);
    }
    return true;
  }

  function aboutDialog() {
    openOverlay(
      '<section class="dialog dialog--about" role="dialog" aria-modal="true" aria-label="О Trommel">' +
      '<button class="iconbtn about-close" data-overlay-close aria-label="Закрыть">' + icon('close') + '</button>' +
      '<div class="about-body">' +
      '<img class="about-icon" src="assets/trommel.svg" alt="">' +
      '<div class="about-name">Trommel</div>' +
      '<div class="about-version">0.8.2</div>' +
      '<div class="about-dev">nayvok</div>' +
      '<p class="about-comments">Управление NVIDIA-ригом, майнерами и пресетами.</p>' +
      '<div class="boxed about-links"><a class="row row--link" href="https://github.com/nayvok/trommel" target="_blank" rel="noreferrer">' +
      '<div class="row-main"><div class="row-title">Сайт</div>' +
      '<div class="row-sub mono">github.com/nayvok/trommel</div></div>' +
      '<div class="row-suffix"><span class="chev">' + icon('chevronRight') + '</span></div></a></div>' +
      '</div></section>'
    );
  }

  function presetChoicesMarkup() {
    var active = preset() ? S.preset : '';
    return Object.keys(PRESETS).sort().map(function (id) {
      var p = PRESETS[id];
      var on = id === active;
      return '<button class="preset-choice" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') +
        '" data-action="pick-preset" data-preset="' + id + '">' +
        '<span class="preset-choice-main"><span class="preset-choice-name">' + esc(p.name) + '</span>' +
        '<span class="preset-choice-sub">' + p.coin + ' · ' + esc(p.pool) + ' · ' +
        p.miner.split(' ')[0].toLowerCase() + ' ' + p.version + '</span></span>' +
        '<span class="combo-check">' + icon('check') + '</span></button>';
    }).join('');
  }

  function openPresetMenu(anchor) {
    closePopover();
    if (!anchor) return;
    var pop = document.createElement('div');
    pop.className = 'popover popover--presets';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', 'Пресеты');
    pop.innerHTML = '<div class="popover-heading">Пресеты</div>' +
      presetChoicesMarkup() +
      '<hr>' +
      '<button role="menuitem" data-action="new-preset">Новый пресет…</button>' +
      '<button role="menuitem" data-action="edit-preset">Изменить пресет…</button>' +
      '<button role="menuitem" data-action="open-library">Библиотека майнеров…</button>';
    placePopover(pop, anchor);
    anchor.setAttribute('aria-expanded', 'true');
  }

  function tuneSpinValues() {
    return Array.from(document.querySelectorAll('.dialog--tune .spin-val'));
  }

  function setTune(power, core, mem) {
    var values = tuneSpinValues();
    if (values.length < 3) return;
    values[0].textContent = String(power);
    values[1].textContent = String(core);
    values[2].textContent = String(mem);
  }

  function openGpuPresetsMenu(anchor) {
    closePopover();
    if (!anchor) return;
    var pop = document.createElement('div');
    pop.className = 'popover popover--gpu-presets';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', 'Пресеты GPU');
    pop.innerHTML =
      '<button role="menuitem" data-action="gpu-stock">Сток (по умолчанию)</button>' +
      '<hr>' +
      '<button role="menuitem" data-action="gpu-preset" data-name="Тихий профиль" data-power="285" data-core="1560" data-mem="810">✓ Тихий профиль</button>' +
      '<button role="menuitem" data-action="gpu-preset" data-name="Разгон 320 W" data-power="320" data-core="1710" data-mem="860">Разгон 320 W</button>' +
      '<hr>' +
      '<button role="menuitem" data-action="gpu-save-preset">Сохранить как пресет GPU…</button>';
    placePopover(pop, anchor);
  }

  function saveGpuPresetDialog() {
    var name = 'RTX 3080 Ti · 300 W';
    openOverlay(
      '<section class="dialog dialog--save-gpu" role="dialog" aria-modal="true" aria-labelledby="save-gpu-title">' +
      '<header class="dialog-head"><h1 class="dialog-title" id="save-gpu-title">Сохранить пресет GPU</h1></header>' +
      '<div class="dialog-body"><section class="group">' +
      '<h2 class="group-title">RTX 3080 Ti · GPU-0</h2>' +
      '<p class="group-desc">300 W · ядро 1620 MHz · память 810 MHz</p>' +
      '<div class="boxed"><div class="entry-row"><label for="gpu-preset-name">Название пресета</label>' +
      '<input id="gpu-preset-name" class="rename-input" value="' + esc(name) + '"></div></div>' +
      '</section></div>' +
      '<footer class="dialog-foot"><button class="btn" data-overlay-close>Отмена</button>' +
      '<div class="spacer"></div><button class="btn btn--suggested" data-action="gpu-save-preset-confirm">Сохранить</button></footer>' +
      '</section>'
    );
    var input = document.querySelector('#gpu-preset-name');
    if (input) setTimeout(function () { input.focus(); input.select(); }, 40);
  }

  function presetsDialog() {
    closePopover();
    openOverlay(
      '<section class="dialog dialog--presets" role="dialog" aria-modal="true" aria-label="Пресеты">' +
      '<header class="dialog-head"><h1 class="dialog-title">Пресеты</h1></header>' +
      '<div class="dialog-body dialog-body--presets"><div class="prefs prefs--dialog">' +
      presetsGroupsMarkup() + '</div></div>' +
      '<footer class="dialog-foot"><div class="spacer"></div>' +
      '<button class="btn" data-overlay-close>Закрыть</button></footer></section>'
    );
  }

  function settingsDialog() {
    closePopover();
    var layer = openOverlay(
      '<section class="dialog dialog--settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">' +
      '<header class="dialog-head dialog-head--bar">' +
      '<h1 class="dialog-title" id="settings-title">Настройки</h1>' +
      '<div class="dialog-head-actions">' +
      '<button class="iconbtn" data-action="settings-search" title="Поиск по настройкам" aria-label="Поиск по настройкам">' + icon('search') + '</button>' +
      '<button class="iconbtn" data-overlay-close title="Закрыть" aria-label="Закрыть">' + icon('close') + '</button>' +
      '</div></header>' +
      '<div class="dialog-body dialog-body--settings">' +
      '<div class="settings-search" id="settings-search-wrap" hidden>' +
      '<label class="settings-search-field"><span data-icon="search"></span>' +
      '<input id="settings-search" type="search" placeholder="Поиск по настройкам" aria-label="Поиск по настройкам">' +
      '</label></div>' +
      '<div class="prefs prefs--dialog">' + settingsGroupsMarkup() + '</div>' +
      '</div></section>'
    );
    if (!layer) return;
    var input = layer.querySelector('#settings-search');
    if (input) {
      input.addEventListener('input', function () {
        var query = input.value.trim().toLowerCase();
        layer.querySelectorAll('.group').forEach(function (group) {
          var any = false;
          group.querySelectorAll('.boxed > .row, .boxed > .entry-row').forEach(function (row) {
            var hit = !query || row.textContent.toLowerCase().indexOf(query) >= 0;
            row.classList.toggle('is-hidden', !hit);
            any = any || hit;
          });
          group.classList.toggle('is-hidden', !!query && !any);
        });
      });
    }
  }

  function restoreStockDialog() {
    if (mining()) {
      toast('Сначала остановите майнер, затем верните сток');
      return;
    }
    openOverlay(
      '<div class="alert" role="alertdialog" aria-modal="true" aria-label="Вернуть сток GPU?">' +
      '<h1 class="alert-title">Вернуть сток GPU?</h1>' +
      '<p class="alert-body">Вернуть значения, снятые до майнинга: 350 W, частоты разлочены.' +
      ' Применится ко всем картам: 2.</p>' +
      '<div class="alert-actions">' +
      '<button class="btn" data-overlay-close>Отмена</button>' +
      '<button class="btn btn--suggested" data-action="restore-snapshot">Вернуть снимок</button>' +
      '</div></div>'
    );
  }

  function renameGpuPresetDialog(id, name) {
    var layer = openOverlay(
      '<section class="dialog dialog--rename" role="dialog" aria-modal="true" aria-label="Переименовать пресет GPU">' +
      '<header class="dialog-head"><h1 class="dialog-title">Переименовать пресет GPU</h1></header>' +
      '<div class="dialog-body"><section class="group"><div class="boxed">' +
      '<div class="entry-row"><label for="gpu-preset-name">Название пресета</label>' +
      '<input id="gpu-preset-name" class="rename-input" value="' + esc(name) + '"></div>' +
      '</div></section></div>' +
      '<footer class="dialog-foot"><button class="btn" data-overlay-close>Отмена</button>' +
      '<div class="spacer"></div>' +
      '<button class="btn btn--suggested" data-action="rename-gpu-save" data-id="' + esc(id) + '">Переименовать</button>' +
      '</footer></section>'
    );
    var input = layer && layer.querySelector('.rename-input');
    if (input) {
      setTimeout(function () { input.focus(); input.select(); }, 40);
    }
  }

  function deleteGpuPresetDialog(id, name) {
    openOverlay(
      '<div class="alert" role="alertdialog" aria-modal="true" aria-label="Удалить пресет GPU?">' +
      '<h1 class="alert-title">Удалить пресет GPU?</h1>' +
      '<p class="alert-body">Удаляется «' + esc(name) + '». Значения в пресетах майнинга останутся;' +
      ' удаляется только сохранённый шаблон и ссылки на него.</p>' +
      '<div class="alert-actions">' +
      '<button class="btn" data-overlay-close>Отмена</button>' +
      '<button class="btn btn--destructive" data-action="delete-gpu-confirm" data-id="' + esc(id) + '">Удалить</button>' +
      '</div></div>'
    );
  }

  function removeVersionDialog(button) {
    var miner = button.getAttribute('data-miner') || 'WildRig Multi';
    var version = button.getAttribute('data-version') || '';
    var users = (button.getAttribute('data-users') || '').split(';').filter(Boolean);
    var rowId = button.getAttribute('data-version-row') || '';
    if (users.length) {
      openOverlay(
        '<div class="alert" role="alertdialog" aria-modal="true" aria-label="Эта версия используется">' +
        '<h1 class="alert-title">Эта версия используется</h1>' +
        '<p class="alert-body">' + esc(miner) + ' ' + esc(version) + ' закреплена в пресетах:<br><br>' +
        users.map(esc).join('<br>') +
        '<br><br>Сначала переведите эти пресеты на другую установленную версию.' +
        ' Удаление сборки не переписывает пресеты.</p>' +
        '<div class="alert-actions"><button class="btn" data-overlay-close>Закрыть</button></div></div>'
      );
      return;
    }
    openOverlay(
      '<div class="alert" role="alertdialog" aria-modal="true" aria-label="Удалить версию майнера?">' +
      '<h1 class="alert-title">Удалить версию майнера?</h1>' +
      '<p class="alert-body">' + esc(miner) + ' ' + esc(version) + '<br><br>' +
      'Управляемый бинарник будет удалён. Ни один пресет не изменится, другие версии останутся.</p>' +
      '<div class="alert-actions">' +
      '<button class="btn" data-overlay-close>Отмена</button>' +
      '<button class="btn btn--destructive" data-action="remove-version-confirm" data-version-row="' + esc(rowId) + '">Удалить</button>' +
      '</div></div>'
    );
  }

  function applyGpuPresetState() {
    var box = document.querySelector('.dialog--gpu-presets .boxed');
    if (!box) return;
    (S.gpuDeleted || []).forEach(function (id) {
      var row = box.querySelector('[data-gpu-preset="' + id + '"]');
      if (row) row.remove();
    });
    var names = S.gpuNames || {};
    Object.keys(names).forEach(function (id) {
      var row = box.querySelector('[data-gpu-preset="' + id + '"]');
      if (!row) return;
      var title = row.querySelector('.row-title');
      if (title) title.textContent = names[id];
      row.querySelectorAll('[data-name]').forEach(function (el) { el.setAttribute('data-name', names[id]); });
    });
    if (!box.querySelector('[data-gpu-preset]') && !box.querySelector('.gpu-preset-empty')) {
      box.innerHTML = '<div class="row gpu-preset-empty"><div class="row-main">' +
        '<div class="row-title">Нет сохранённых пресетов GPU</div>' +
        '<div class="row-sub">Откройте настройку карты и выберите «Сохранить как пресет GPU».</div>' +
        '</div></div>';
    }
  }

  function historyStats() {
    if (S.historyCard === 'gpu0') return { avg: '100.2', min: '98.7', max: '101.5', n: 692 };
    if (S.historyCard === 'gpu1') return { avg: '24.9', min: '24.4', max: '25.1', n: 692 };
    return { avg: '125.0', min: '123.4', max: '126.6', n: 692 };
  }

  function paintChartCaption() {
    var el = document.querySelector('.chart-caption');
    if (!el) return;
    var st = historyStats();
    el.innerHTML = 'среднее <span class="num">' + st.avg + ' TH/s</span> · мин <span class="num">' + st.min + ' TH/s</span>' +
      ' · макс <span class="num">' + st.max + ' TH/s</span> · ' + st.n + ' отсчёта';
  }

  function sw(attr, on, label, disabled) {
    return '<button class="switch" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" ' +
      'aria-label="' + esc(label) + '" ' + attr + (disabled ? ' disabled' : '') +
      '><span class="knob"></span></button>';
  }

  function row(title, sub, suffix, extra) {
    return '<div class="row' + (extra || '') + '">' +
      '<div class="row-main"><div class="row-title">' + title + '</div>' +
      (sub ? '<div class="row-sub">' + sub + '</div>' : '') + '</div>' +
      (suffix ? '<div class="row-suffix">' + suffix + '</div>' : '') + '</div>';
  }

  function linkRow(href, title, sub, suffix) {
    return '<a class="row row--link" href="' + href + '">' +
      '<div class="row-main"><div class="row-title">' + title + '</div>' +
      (sub ? '<div class="row-sub">' + sub + '</div>' : '') + '</div>' +
      '<div class="row-suffix">' + (suffix || '') + '<span class="chev">' + icon('chevronRight') + '</span></div></a>';
  }

  function spinRow(title, sub, value, unit) {
    return '<div class="row"><div class="row-main"><div class="row-title">' + title + '</div>' +
      '<div class="row-sub">' + sub + '</div></div>' +
      '<div class="row-suffix"><div class="spin">' +
      '<span class="spin-val">' + value + (unit ? ' ' + unit : '') + '</span>' +
      '<button class="step" data-step="-1" aria-label="Уменьшить">' + icon('minus') + '</button>' +
      '<button class="step" data-step="1" aria-label="Увеличить">' + icon('plus') + '</button>' +
      '</div></div></div>';
  }

  function comboRow(title, sub, value, attrs) {
    return '<div class="row"><div class="row-main"><div class="row-title">' + title + '</div>' +
      (sub ? '<div class="row-sub">' + sub + '</div>' : '') + '</div>' +
      '<div class="row-suffix"><button class="combo" aria-haspopup="listbox" aria-expanded="false" ' +
      (attrs || '') + ' data-value="' + esc(value) + '">' + value + icon('chevronDown') + '</button></div></div>';
  }

  function group(title, desc, inner) {
    return '<section class="group"><h2 class="group-title">' + title + '</h2>' +
      (desc ? '<p class="group-desc">' + desc + '</p>' : '') + inner + '</section>';
  }

  function pill(kind, label) { return '<span class="pill pill--' + kind + '">' + label + '</span>'; }

  /* ------------------------------------------------------- sparkline */

  function seriesFor(key, t) {
    var out = [];
    var n = 34;
    for (var k = n - 1; k >= 0; k--) out.push(metric(key, t - k));
    return out;
  }

  function metric(key, t) {
    var parts = key.split(':');
    var idx = parseInt(parts[1], 10);
    var what = parts[0];
    var g = gpus();
    if (!g[idx]) return 0;
    var s = gpuSnap(g[idx], idx, t);
    if (what === 'hash') return s.hash === null ? 0 : s.hash;
    if (what === 'power') return s.power;
    if (what === 'temp') return s.temp;
    if (what === 'fan') return s.fan;
    if (what === 'load') return s.load;
    return 0;
  }

  function sparkSvg(values, h, pad) {
    var w = 100, top = pad || 2;
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    var span = (max - min) || 1;
    var pts = values.map(function (v, i) {
      var x = (i / (values.length - 1)) * w;
      var y = h - top - ((v - min) / span) * (h - top * 2);
      return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
    });
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], c = pts[i], mx = (p[0] + c[0]) / 2;
      d += ' C' + mx + ' ' + p[1] + ' ' + mx + ' ' + c[1] + ' ' + c[0] + ' ' + c[1];
    }
    var area = d + ' L100 ' + h + ' L0 ' + h + ' Z';
    return '<path d="' + area + '" fill="currentColor" opacity=".09"/>' +
      '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" ' +
      'vector-effect="non-scaling-stroke"/>';
  }

  function paintSpark(el, key) {
    var values = seriesFor(key, S.up);
    el.innerHTML = sparkSvg(values, 40, 3);
  }

  /* ------------------------------------------------------- dashboard */

  function heroMarkup(s) {
    var p = preset();
    if (!p) {
      return '<section class="hero">' +
        '<div class="hero-top"><div>' +
        '<div class="caption">Хешрейт</div>' +
        '<div class="hero-value hero-value--empty">—</div>' +
        '<div class="hero-line">Создайте пресет майнинга, чтобы начать</div>' +
        '</div><div class="row-suffix" style="align-self:flex-start">' + pill('stopped', 'нет пресета') + '</div></div>' +
        '<div class="hero-rule"></div>' +
        '<div class="hero-foot"><div class="hero-meta num">майнер остановлен</div>' +
        '<button class="btn btn--pill" disabled>История</button>' +
        '<button class="btn btn--pill" data-action="create-preset">Создать пресет</button>' +
        '<button class="btn btn--suggested" data-action="create-preset">' + icon('play') + 'Запустить</button>' +
        '</div></section>';
    }
    var f = flags();
    var status = f.offline
      ? pill('offline', 'нет связи')
      : f.external ? pill('external', 'вручную') : s.running ? pill('mining', 'майнится') : pill('stopped', 'остановлен');

    var value = f.offline ? '—' : s.running ? fmtHash(s.total) : '0.00';
    var meta;
    if (f.offline) {
      meta = '';
    } else if (f.external) {
      meta = 'майнер запущен вручную · аптайм ' + fmtClock(S.up);
    } else if (s.running) {
      var eff = s.power > 0 && s.total > 0 ? (s.power / s.total).toFixed(2) : '—';
      // Keep the one line legible at 880 px: the 24 h average lives in History.
      meta = 'аптайм: ' + fmtClock(S.up) + ' · ожидалось 125.0 TH/s · сейчас ' + fmtHash(s.total) +
        ' TH/s (' + Math.round(s.total / 125 * 100) + '%) · ' + eff + ' J/TH';
    } else {
      meta = 'майнер остановлен';
    }

    var action;
    if (f.offline) {
      action = '<button class="btn btn--suggested" disabled>Запустить</button>';
    } else if (f.external) {
      action = '<button class="btn btn--suggested" disabled title="Сначала остановите внешний процесс">Запустить</button>';
    } else if (s.running) {
      action = '<button class="btn btn--destructive" data-action="stop">' + icon('stop') + 'Остановить</button>';
    } else {
      action = '<button class="btn btn--suggested" data-action="start">' + icon('play') + 'Запустить</button>';
    }

    return '<section class="hero">' +
      '<div class="hero-top"><div>' +
      '<div class="caption">Хешрейт</div>' +
      '<div class="hero-value' + (value === '—' ? ' hero-value--empty' : '') + '">' + value +
      (value === '—' ? '' : '<span class="unit">TH/s</span>') + '</div>' +
      '<div class="hero-line">' + (f.offline ? 'Сервис не запущен' : p.coin + ' · ' + p.pool + ' · комиссия ' + p.fee) + '</div>' +
      '</div><div class="row-suffix" style="align-self:flex-start">' + status + '</div></div>' +
      '<div class="hero-rule"></div>' +
      '<div class="hero-foot"><div class="hero-meta num">' + meta + '</div>' +
      (f.offline
        ? '<button class="btn btn--pill" disabled>История</button>'
        : '<a class="btn btn--pill" href="09-history.html">История</a>') + action + '</div>' +
      '</section>';
  }

  function bubble(label, value, unit, hint, key, tone) {
    return '<div class="bubble' + (tone ? ' bubble--' + tone : '') + '">' +
      '<div class="bubble-val">' + value + (unit ? '<span class="unit">' + unit + '</span>' : '') + '</div>' +
      '<div class="bubble-label">' + label + '</div>' +
      '<div class="bubble-hint">' + (hint || '&nbsp;') + '</div>' +
      (key ? '<svg class="spark spark--bubble" data-spark="' + key + '" viewBox="0 0 100 40" ' +
        'preserveAspectRatio="none" aria-hidden="true"></svg>' : '') +
      '</div>';
  }

  function gpuCard(g, i, s) {
    var r = s.rows[i];
    if (flags().offline) {
      return '<article class="gpu-card"><div class="gpu-head"><div class="gpu-head-main">' +
        '<div class="gpu-title">GPU #' + i + '</div><div class="gpu-sub">' + g.name + '</div></div>' +
        sw('data-gpu="' + i + '"', r.on, 'Участие GPU #' + i, !preset()) + '</div>' +
        '<div class="gpu-hash"><div class="caption">Хешрейт</div><div class="gpu-hash-val">—</div></div>' +
        '<div class="bubbles">' +
        bubble('Питание', '—', '', 'нет данных') + bubble('Темп.', '—', '', 'нет данных') +
        bubble('Ядро', '—', '', '') + bubble('Память', '—', '', '') +
        bubble('Кулер', '—', '', '') + bubble('Загрузка', '—', '', '') +
        '</div><div class="gpu-foot">' + pill('offline', 'нет связи') + '</div></article>';
    }
    var tone = tempTone(r.temp);
    var hash = r.hash === null ? '—' : fmtHash(r.hash);
    var hashUnit = r.hash === null ? '<span class="idle">майнер остановлен</span>' : '<span class="unit">TH/s</span>';
    var hint = function (v, t) {
      if (r.power.auto) return 'авто-питание';
      return v;
    };
    return '<article class="gpu-card">' +
      '<div class="gpu-head"><div class="gpu-head-main">' +
      '<div class="gpu-title">GPU #' + i + '</div>' +
      '<div class="gpu-sub" title="' + esc(g.name) + '">' + g.name + '</div></div>' +
      sw('data-gpu="' + i + '"', r.on, 'Участие GPU #' + i, !preset()) + '</div>' +
      '<div class="gpu-hash"><div class="caption">Хешрейт</div>' +
      '<div class="gpu-hash-val' + (r.hash === null ? ' is-idle' : '') + '">' + hash + hashUnit + '</div>' +
      '<svg class="spark spark--hash" data-spark="hash:' + i + '" viewBox="0 0 100 40" ' +
      'preserveAspectRatio="none" aria-hidden="true"></svg></div>' +
      '<div class="bubbles">' +
      bubble('Питание', Math.round(r.power), 'W', g.power.auto ? 'авто-питание' : 'цель ' + g.power.target + ' W', 'power:' + i, r.temp >= 80 ? 'warm' : '') +
      bubble('Темп.', Math.round(r.temp), '°C', 'порог 80 °C', 'temp:' + i, tone) +
      bubble('Ядро', r.core, 'MHz', r.coreLock ? 'лок ' + g.core.value : 'авто') +
      bubble('Память', r.mem, 'MHz', r.memLock ? 'лок ' + g.mem.value : 'авто') +
      bubble('Кулер', r.fan, '%') +
      bubble('Загрузка', r.load, '%') +
      '</div>' +
      '<div class="gpu-foot">' +
      (preset() ? (r.running && r.on ? pill('mining', 'майнит') : r.running ? '<span class="chip chip--warning">исключена</span>' : '<span class="chip chip--muted">не майнит</span>') : '') +
      (S.tuned && preset() ? '<span class="chip chip--muted">настроено</span>' : '<span class="chip chip--muted">сток</span>') +
      (preset() ? '<a class="btn btn--pill" href="07-gpu-tune.html">Настроить</a>' : '') + '</div>' +
      '</article>';
  }

  function gpuCardsMarkup(s) {
    if (!s.rows.length) {
      return '<div class="gpu-empty">NVIDIA GPU не обнаружен</div>';
    }
    return '<div class="gpu-grid' + (s.rows.length === 1 ? ' gpu-grid--single' : '') + '">' +
      s.rows.map(function (_, i) { return gpuCard(gpus()[i], i, s); }).join('') + '</div>';
  }

  function rigMarkup(s) {
    var p = preset();
    var cards = gpuCardsMarkup(s);
    if (!p) {
      return group('Риг', 'Карты активного пресета. Переключатель включает карту в сессию этого пресета; изменение сохраняется по Apply.',
        '<div class="boxed">' + row('Нет активного пресета', 'Создайте пресет, чтобы выбрать карты для майнинга',
          '<button class="btn btn--pill" data-action="create-preset">Создать пресет</button>') + '</div>' + cards);
    }

    var sub = p.miner + ' ' + p.version + ' · ' + s.active + '/' + Math.max(s.rows.length, 1) + ' карт · ' +
      (S.tuned ? 'настроено' : 'сток') + ' · ' + Math.round(s.power) + ' W · ' + Math.round(s.maxTemp) + ' °C';

    var suffix = '<a class="btn btn--pill" href="04-preset-editor.html">Изменить пресет</a>';
    if (CONCEPT === 'a') {
      suffix = '<button class="btn btn--pill" data-action="preset-menu">Сменить' + icon('chevronDown') + '</button>';
    } else if (CONCEPT === 'b') {
      suffix = '';
    } else if (CONCEPT === 'c') {
      suffix = '<button class="btn btn--pill" data-action="presets-dialog">Все пресеты…</button>' +
        '<a class="btn btn--pill" href="04-preset-editor.html">Изменить</a>';
    }

    var rigRow = suffix === '' ? '' :
      '<div class="boxed">' + row('Активный пресет: ' + p.name, sub, suffix) + '</div>';
    return group('Риг', 'Карты активного пресета. Переключатель включает карту в сессию этого пресета; изменение сохраняется по Apply.',
      rigRow + cards);
  }

  function poolMarkup(s) {
    var p = preset();
    if (!p) return '';
    var shares = s.running
      ? '1001 принято · 3 отклонено · 0 устарело · 99.70% принятие'
      : '— принято · — отклонено · — принятие';
    return group('Пул и шары', '',
      '<div class="boxed">' +
      row('Шары', shares) +
      row(p.pool, p.host + ' · комиссия пула ' + p.fee) +
      '</div>');
  }

  function notesMarkup(s) {
    var f = flags();
    var notes = [];
    if (f.offline) notes.push('Сервис не запущен: <span class="mono">trommeld</span> не отвечает, обновление продолжает попытки.');
    if (f.external) notes.push('Майнит внешний процесс OtherMiner 1.2: остановите его вручную, чтобы запустить управление отсюда.');
    if (f.missing) notes.push('Закреплённая версия не установлена: WildRig Multi 0.51.8.');
    if (s.rows.some(function (r) { return r.temp >= 80; })) notes.push('GPU #1 86 °C — выше порога 80 °C.');
    if (S.dirty) notes.push('Есть неприменённые изменения: применяются по Apply.');
    var body = notes.length
      ? '<div class="boxed"><div class="row"><div class="row-main"><div class="row-title">' +
        notes.join(' · ') + '</div></div><div class="row-suffix">' +
        '<span class="warning">⚠</span></div></div></div>'
      : '<div class="boxed"><div class="row"><div class="row-main"><div class="row-title">Замечаний нет</div></div>' +
        '<div class="row-suffix"><span class="success">✓</span></div></div></div>';
    return group('Замечания', '', body);
  }

  function draftBanner() {
    if (!S.dirty) return '';
    return '<div class="banner banner--draft"><span class="banner-title">Есть несохранённые изменения</span>' +
      '<span class="banner-spacer"><button class="btn btn--pill" data-action="apply">Применить</button></span></div>';
  }

  // AdwBanner is a single strip: the app has exactly two of them (unsaved
  // draft and "stock still applied"); status problems live in the notes.
  function ocBanner() {
    if (S.run || !S.tuned || S.flags.restoreStock) return '';
    return '<div class="banner banner--oc"><span class="banner-title">Настройки GPU всё ещё применены</span>' +
      '<span class="banner-spacer"><button class="btn btn--pill" data-action="restore">Вернуть сток</button></span></div>';
  }

  function renderDashboard() {
    var s = snap(S.up);
    return draftBanner() + ocBanner() + '<div class="dashboard">' +
      heroMarkup(s) + rigMarkup(s) + poolMarkup(s) + notesMarkup(s) + '</div>';
  }

  /* --------------------------------------------------------- presets */

  function presetsGroupsMarkup() {
    var items = Object.keys(PRESETS).sort().filter(function (id) { return (S.deleted || []).indexOf(id) < 0; }).map(function (id) {
      var p = PRESETS[id];
      var active = id === S.preset && !flags().noPreset;
      var sub = p.coin + ' · ' + p.pool + ' · ' + p.miner.split(' ')[0].toLowerCase() + ' ' + p.version;
      if (flags().missing && id === S.preset) {
        sub += '<br>Закреплённая версия не установлена: ' + p.miner + ' ' + p.version;
      }
      var suffix = '';
      if (flags().missing && id === S.preset) {
        suffix += '<button class="btn btn--pill" data-action="goto-install">Установить…</button>';
      }
      suffix += active
        ? '<span class="accent" style="font-size:var(--fs-small);font-weight:600">Активен</span>'
        : '<span class="btn btn--pill" data-action="use-preset" data-preset="' + id + '">Использовать</span>';
      return linkRow('04-preset-editor.html', p.name, sub, suffix);
    }).join('');

    var empty = flags().noPreset
      ? '<div class="boxed">' + row('Пресетов майнинга пока нет',
        'Создайте пресет, чтобы выбрать монету, пул, кошелёк, майнер и настройки GPU.') + '</div>'
      : '';

    return group('Пресеты майнинга',
        'Пресет объединяет монету, пул, кошелёк и версию майнера. Откройте строку для правки.',
        '<div class="boxed">' + (empty || items) + '</div>') +
      // gui.rs puts this button in its own PreferencesGroup; GTK keeps the
      // icon child, so the real page shows a lone plus 24 px below the list.
      '<div class="preset-new">' +
      '<a class="iconbtn" href="04-preset-editor.html?new=1" title="Новый пресет" aria-label="Новый пресет">' +
      icon('plus') + '</a></div>' +
      group('Библиотека майнеров',
        'Установленные версии глобальны: установите сборку один раз, и все пресеты, закреплённые за ней, её увидят. Пресет сохраняет свои майнер и версию.',
        '<div class="boxed">' + linkRow('05-miner-library.html', 'Установленные и поддерживаемые майнеры',
          'Откройте библиотеку, чтобы установить версию или посмотреть установленные', '') + '</div>');
  }

  function renderPresets() {
    return '<div class="prefs">' + presetsGroupsMarkup() + '</div>';
  }

  /* -------------------------------------------------------- settings */

  function settingsGroupsMarkup() {
    var f = S.flags;
    var w = S.watchdog;
    var behavior =
      '<div class="boxed">' +
      row('Перезапускать при падении', 'Перезапускать майнер после падения', sw('data-flag="restartCrash"', f.restartCrash, 'Перезапускать при падении')) +
      row('Возвращать сток при остановке', 'Возвращать снятый лимит питания и разлочивать частоты при остановке (включено по умолчанию)', sw('data-flag="restoreStock"', f.restoreStock, 'Возвращать сток при остановке')) +
      row('Уведомления', 'Показывать уведомление при падении, ошибке и перегреве', sw('data-flag="notifications"', f.notifications, 'Уведомления')) +
      row('Запускать Trommel при входе', 'Запускать фоновый сервис и трей при входе; майнинг — только если включён отдельно', sw('data-flag="startTrommel"', f.startTrommel, 'Запускать Trommel при входе')) +
      row('Использовать монохромную иконку в трее', 'Следовать теме панели; выключите для цветной иконки', sw('data-flag="mono"', f.mono, 'Монохромная иконка')) +
      row('Запускать майнинг при входе', 'Автозапуск майнера вместе с сессией', sw('data-flag="startMining"', f.startMining, 'Запускать майнинг при входе')) +
      row('Простой режим', 'Скрыть продвинутые настройки майнера и extra args', sw('data-flag="simple"', f.simple, 'Простой режим')) +
      spinRow('Интервал опроса', 'Секунды', S.poll) +
      comboRow('Язык', 'Перезапустите приложение для применения', 'Русский',
        'data-combo="language" data-options="System|English|Русский"') +
      comboRow('Оформление', 'Цветовая схема; «Системная» следует за рабочим столом',
        S.theme === 'dark' ? 'Тёмная' : S.theme === 'light' ? 'Светлая' : 'Системная',
        'data-combo="theme" data-options="Системная|Светлая|Тёмная"') +
      '</div>';

    var watchdog =
      '<div class="boxed">' +
      row('Сторож хешрейта', 'Следить за хешрейтом майнера и реагировать на устойчивое падение ниже ожидаемого', sw('data-flag="watchdog"', f.watchdog, 'Сторож хешрейта')) +
      (f.watchdog ? spinRow('Минимальный хешрейт', '% от ожидаемого хешрейта из пресета', w.threshold, '%') : '') +
      (f.watchdog ? spinRow('Не меньше', 'минут ниже порога до действия', w.minutes, 'мин') : '') +
      (f.watchdog ? comboRow('При низком хешрейте', 'Уведомление — по умолчанию; перезапуск идёт через тот же supervisor', w.action === 'notify' ? 'Только уведомлять' : 'Перезапускать майнер',
        'data-combo="watchdog" data-options="Только уведомлять|Перезапускать майнер"') : '') +
      (f.watchdog && w.action === 'restart' ? spinRow('Лимит перезапусков', 'После стольких неудачных перезапусков остановить и уведомить; без перезагрузки', w.limit) : '') +
      '</div>';

    var gpu =
      '<div class="boxed">' +
      spinRow('Порог температуры', '°C — предупреждение о перегреве; передаётся майнерам с поддержкой лимита температуры', 90, '°C') +
      spinRow('Температура возобновления', '°C — возобновление ниже этой температуры', 65, '°C') +
      row('Пресеты GPU', 'Шаблоны питания и частот для карт; управление и удаление',
        '<a class="btn btn--pill" href="08-gpu-presets.html">Управление…</a>') +
      '</div>';

    var actions =
      '<div class="boxed">' +
      row('Сохранить настройки', '', '<button class="btn btn--pill btn--suggested" data-action="apply">Сохранить и применить</button>') +
      row('Передать агенту', 'Скопировать обезличенный JSON для Codex/ChatGPT',
        '<button class="btn btn--pill" data-action="copy">Скопировать диагностику</button>') +
      row('Сообщить об ошибке', 'Открыть GitHub issue с обезличенной диагностикой',
        '<button class="btn btn--pill" data-action="issue">Сообщить о проблеме</button>') +
      row('Вернуть сток сейчас', 'Вернуть снимок до майнинга или сбросить на сток драйвера',
        '<button class="btn btn--pill btn--destructive" data-action="restore">Вернуть сток</button>') +
      '</div>';

    return group('Поведение', '', behavior) +
      group('Надёжность', 'Сторож хешрейта для запущенного майнера. Безопасный режим только уведомляет; перезапуск — явный opt-in, риг никогда не перезагружается.', watchdog) +
      group('GPU', 'Глобальная температурная политика и переиспользуемые пресеты настройки карт.', gpu) +
      group('Действия', '', actions);
  }

  function renderSettings() {
    return draftBanner() + '<div class="prefs">' + settingsGroupsMarkup() + '</div>';
  }

  /* ------------------------------------------------------ app chrome */

  var PAGES = [
    { id: 'dashboard', label: 'Дашборд', icon: 'grid', href: '01-dashboard.html' },
    { id: 'presets', label: 'Пресеты', icon: 'clock', href: '02-presets.html' },
    { id: 'settings', label: 'Настройки', icon: 'sliders', href: '03-settings.html' }
  ];

  function switcher(active, variant) {
    return '<nav class="switcher switcher--' + variant + '" aria-label="Разделы">' +
      PAGES.map(function (p) {
        return '<a href="' + p.href + '"' + (p.id === active ? ' aria-current="page"' : '') + '>' +
          icon(p.icon) + p.label + '</a>';
      }).join('') + '</nav>';
  }

  function windowControls() {
    var buttons = [
      ['minimize', 'Свернуть', 'minus'],
      ['maximize', 'Развернуть', 'square'],
      ['close', 'Закрыть', 'close']
    ];    return '<div class="windowcontrols" aria-label="Кнопки окна">' +
      buttons.map(function (b) {
        return '<button data-win="' + b[0] + '" title="' + b[1] + '" aria-label="' + b[1] + '">' +
          '<span class="wc">' + icon(b[2]) + '</span></button>';
      }).join('') + '</div>';
  }

  function menuButton() {
    return '<button class="iconbtn" data-action="menu" title="Меню" aria-label="Меню" aria-haspopup="menu">' + icon('menu') + '</button>';
  }

  function presetTitle() {
    var p = preset();
    if (!p) {
      return '<button class="titlebtn" data-action="preset-menu" aria-haspopup="menu">' +
        '<span class="titlebtn-copy"><span class="titlebtn-name">Нет пресета</span>' +
        '<span class="titlebtn-sub">Создайте пресет майнинга</span></span>' +
        '<span class="titlebtn-chev">' + icon('chevronDown') + '</span></button>';
    }
    var status = mining() ? 'майнится' : 'остановлен';
    if (flags().external) status = 'вручную';
    if (flags().offline) status = 'нет связи';
    return '<button class="titlebtn" data-action="preset-menu" aria-haspopup="menu">' +
      '<span class="titlebtn-copy"><span class="titlebtn-name">' + esc(p.name) + '</span>' +
      '<span class="titlebtn-sub">' + p.coin + ' · ' + esc(p.pool) + ' · ' + status + '</span></span>' +
      '<span class="titlebtn-chev">' + icon('chevronDown') + '</span></button>';
  }

  function headerMarkup(active) {
    var page = PAGES.filter(function (p) { return p.id === active; })[0] || PAGES[0];
    if (CONCEPT) {
      var center = CONCEPT === 'b'
        ? presetTitle()
        : '<span class="headerbar-title headerbar-title--visible">Trommel</span>';
      var end = '';
      if (CONCEPT === 'c') {
        end += '<button class="btn header-settings" data-action="settings">' +
          icon('sliders') + '<span>Настройки</span></button>';
      }
      end += menuButton() + windowControls();
      return '<div class="headerbar-side">' +
        '<button class="iconbtn" data-action="refresh" title="Обновить" aria-label="Обновить">' + icon('refresh') + '</button>' +
        '</div>' +
        '<div class="headerbar-center">' + center + '</div>' +
        '<div class="headerbar-side headerbar-side--end">' + end + '</div>';
    }
    return '<div class="headerbar-side">' +
      '<button class="iconbtn" data-action="refresh" title="Обновить" aria-label="Обновить">' + icon('refresh') + '</button>' +
      '</div>' +
      '<div class="headerbar-center">' + switcher(active, 'top') +
      '<span class="headerbar-title">' + page.label + '</span></div>' +
      '<div class="headerbar-side headerbar-side--end">' +
      menuButton() + windowControls() +
      '</div>';
  }

  function barMarkup(active) {
    if (CONCEPT) return '';
    return PAGES.map(function (p) {
      return '<a href="' + p.href + '"' + (p.id === active ? ' aria-current="page"' : '') + '>' +
        icon(p.icon) + p.label + '</a>';
    }).join('');
  }

  function renderScreen(screen) {
    if (CONCEPT) return renderDashboard();
    if (screen === 'presets') return renderPresets();
    if (screen === 'settings') return renderSettings();
    return renderDashboard();
  }

  /* ---------------------------------------------------------- studio */

  function studioMarkup() {
    return '<div class="studio-tools">' +
      '<label class="studio-field"><span>Состояние</span>' +
      '<select id="studio-scenario" aria-label="Состояние рига">' +
      SCENARIOS.map(function (s) {
        return '<option value="' + s.id + '"' + (s.id === S.v ? ' selected' : '') + '>' + s.label + '</option>';
      }).join('') + '</select></label>' +
      '<label class="studio-field"><span>Оформление</span>' +
      '<select id="studio-shell" aria-label="Оформление">' +
      '<option value="yaru"' + (S.shell !== 'adwaita' ? ' selected' : '') + '>Yaru</option>' +
      '<option value="adwaita"' + (S.shell === 'adwaita' ? ' selected' : '') + '>Adwaita</option>' +
      '</select></label>' +
      '<button class="studio-btn" data-action="theme" id="studio-theme" data-glyph="' +
      (S.theme === 'dark' ? 'moon' : 'sun') + '" title="Цветовая схема">' +
      (S.theme === 'dark' ? icon('moon') : icon('sun')) + '<span id="studio-theme-label">Тёмная</span></button>' +
      '<a class="studio-btn studio-btn--map" href="12-map.html" title="Карта экранов">' +
      icon('grid') + '<span>Карта</span></a>' +
      '<button class="studio-btn studio-btn--ghost" data-action="reset" title="Сбросить прототип">' + icon('reset') + '</button>' +
      '</div>';
  }

  function paintStudio() {
    var live = document.getElementById('studio-live-text');
    if (live) {
      var f = flags();
      var text = f.offline ? 'сервис не запущен'
        : f.external ? 'внешний майнер'
          : f.noPreset ? 'нет пресета'
            : f.noGpu ? 'нет GPU'
              : mining() ? 'майнит · ' + (S.v === 'one' ? '1 карта' : '2 карты') + ' · ' + fmtClock(S.up)
                : 'остановлен';
      live.textContent = text;
      var host = document.getElementById('studio-live');
      host.className = 'studio-live' + (mining() ? ' is-running' : (f.offline ? ' is-offline' : ''));
    }
    var themeLabel = document.getElementById('studio-theme-label');
    if (themeLabel) {
      themeLabel.textContent = S.theme === 'system' ? 'Системная' : S.theme === 'dark' ? 'Тёмная' : 'Светлая';
    }
    var themeBtn = document.getElementById('studio-theme');
    if (themeBtn) {
      var nextIcon = S.theme === 'dark' ? 'moon' : 'sun';
      if (themeBtn.getAttribute('data-glyph') !== nextIcon) {
        themeBtn.setAttribute('data-glyph', nextIcon);
        var svg = themeBtn.querySelector('svg');
        if (svg) svg.outerHTML = icon(nextIcon);
      }
    }
    var sel = document.getElementById('studio-scenario');
    if (sel && sel.value !== S.v) sel.value = S.v;
    var shellSel = document.getElementById('studio-shell');
    if (shellSel && shellSel.value !== (S.shell || 'yaru')) shellSel.value = S.shell || 'yaru';
  }

  /* ---------------------------------------------------------- paint */

  function paint() {
    var s = snap(S.up);
    var view = document.querySelector('[data-slot="view"]');
    if (view && !flags().offline) {
      var hasDashboard = view.querySelector('.dashboard');
      if (hasDashboard) {
        // live numbers
        var hero = view.querySelector('.hero-value');
        if (hero && preset() && !flags().offline) {
          var v = s.running ? fmtHash(s.total) : '0.00';
          hero.childNodes[0].nodeValue = v;
        }
        var meta = view.querySelector('.hero-meta');
        if (meta && s.running && preset() && !flags().offline && !flags().external) {
          var eff = s.power > 0 && s.total > 0 ? (s.power / s.total).toFixed(2) : '—';
          meta.textContent = 'аптайм: ' + fmtClock(S.up) + ' · ожидалось 125.0 TH/s · сейчас ' + fmtHash(s.total) +
            ' TH/s (' + Math.round(s.total / 125 * 100) + '%) · ' + eff + ' J/TH';
        }
        view.querySelectorAll('.gpu-card').forEach(function (card, i) {
          var r = s.rows[i];
          if (!r) return;
          var hv = card.querySelector('.gpu-hash-val');
          if (hv) {
            var h = r.hash === null ? '—' : fmtHash(r.hash);
            hv.innerHTML = h + (r.hash === null ? '<span class="idle">майнер остановлен</span>' : '<span class="unit">TH/s</span>');
          }
          var vals = card.querySelectorAll('.bubble-val');
          var data = [[Math.round(r.power), 'W'], [Math.round(r.temp), '°C'], [r.core, 'MHz'], [r.mem, 'MHz'], [r.fan, '%'], [r.load, '%']];
          vals.forEach(function (el, k) {
            if (!data[k]) return;
            el.innerHTML = data[k][0] + '<span class="unit">' + data[k][1] + '</span>';
          });
          var tempBubble = card.querySelectorAll('.bubble')[1];
          if (tempBubble) {
            var tone = tempTone(r.temp);
            tempBubble.className = 'bubble' + (tone ? ' bubble--' + tone : '');
          }
        });
      }
      view.querySelectorAll('[data-spark]').forEach(function (el) { paintSpark(el, el.getAttribute('data-spark')); });
    }
    document.querySelectorAll('[data-chart]').forEach(function (el) { paintChart(el); });
    paintChartCaption();
    paintStudio();
    // No save() here: every artboard in the studio shares one localStorage,
    // and a per-second write from twelve frames would let the slowest one
    // overwrite whatever the reviewer just chose. Explicit actions save; the
    // pagehide listener persists the uptime when the screen is left.
  }

  function tick() {
    if (mining() || flags().external) S.up += 1;
    paint();
  }

  function paintChart(el) {
    var n = 52;
    var step = S.range === '7d' ? 80 : S.range === '1h' ? 1.5 : 20;
    var scale = S.historyCard === 'gpu0' ? 0.802 : S.historyCard === 'gpu1' ? 0.199 : 1;
    var vals = [];
    for (var i = 0; i < n; i++) {
      var t = S.up - (n - 1 - i) * step;
      // A calm 24 h curve with two swells, like the real screenshot; the
      // fast terms only add the slight wobble of real samples.
      vals.push((125 + Math.sin(t / 83) * 2.4 + Math.sin(t / 37) * 0.45 + Math.sin(t / 11) * 0.18) * scale);
    }
    el.innerHTML = sparkSvg(vals, 220, 10);
  }

  /* ---------------------------------------------------------- events */

  function setTheme(next) {
    S.theme = next;
    applyTheme();
    paintStudio();
    save();
  }

  function applyTheme() {
    var scheme = S.theme === 'system'
      ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : S.theme;
    var root = document.documentElement;
    root.dataset.shell = S.shell || 'yaru';
    root.dataset.scheme = scheme;
    try {
      localStorage.setItem('trommel.shell', S.shell || 'yaru');
      localStorage.setItem('trommel.scheme', S.theme || 'system');
    } catch (e) { /* private mode */ }
  }

  function rerender() {
    var view = document.querySelector('[data-slot="view"]');
    if (!view) return;
    var active = document.body.getAttribute('data-active') || 'dashboard';
    var hb = document.querySelector('[data-slot="headerbar"]');
    if (hb) {
      hb.innerHTML = headerMarkup(active);
      hydrateIcons(hb);
    }
    view.innerHTML = renderScreen(document.body.getAttribute('data-screen') || 'dashboard');
    hydrateIcons(view);
    paint();
  }

  function hydrateIcons(root) {
    root.querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'));
    });
  }

  function bindExpanders(root) {
    root.querySelectorAll('details.expander').forEach(function (details) {
      details.addEventListener('toggle', function () {
        if (!details.open) return;
        var body = details.closest('.dialog-body');
        if (!body) return;
        requestAnimationFrame(function () {
          var top = details.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8;
          body.scrollTo({ top: top, behavior: 'smooth' });
        });
      });
    });
  }

  function handle(action, el) {
    var s = snap(S.up);
    switch (action) {
      case 'refresh':
        toast('Обновлено');
        break;
      case 'theme': {
        var order = ['system', 'light', 'dark'];
        setTheme(order[(order.indexOf(S.theme) + 1) % 3]);
        break;
      }
      case 'reset':
        S = clone(DEFAULTS);
        save();
        location.reload();
        break;
      case 'menu': {
        var existing = document.querySelector('.popover');
        if (existing) { closePopover(); break; }
        var win = document.querySelector('.window');
        if (!win) break;
        var pop = document.createElement('div');
        pop.className = 'popover popover--app';
        pop.setAttribute('role', 'menu');
        pop.setAttribute('aria-label', 'Меню приложения');
        var items = '';
        if (CONCEPT) {
          items += '<button role="menuitem" data-action="settings">Настройки<span class="accel">Ctrl+,</span></button>' +
            '<hr>';
        }
        items += '<button role="menuitem" data-action="log">Открыть лог</button>' +
          '<button role="menuitem" data-action="about">O Trommel</button>';
        if (CONCEPT) items += '<hr>';
        items += '<button role="menuitem" data-action="quit">Выход<span class="accel">Ctrl+Q</span></button>';
        pop.innerHTML = items;
        win.appendChild(pop);
        // GtkPopover is anchored to the menu button: right edges aligned,
        // just below the 34px button.
        var menu = win.querySelector('[data-action="menu"]');
        if (menu) {
          var wr = win.getBoundingClientRect();
          var br = menu.getBoundingClientRect();
          pop.style.top = (br.bottom - wr.top + 2) + 'px';
          pop.style.right = Math.max(8, wr.right - br.right) + 'px';
          var pr = pop.getBoundingClientRect();
          var tail = Math.max(16, Math.min(br.left + br.width / 2 - pr.left, pr.width - 16));
          pop.style.setProperty('--tail-x', tail + 'px');
          pop.dataset.tail = 'top';
          menu.setAttribute('aria-expanded', 'true');
        }
        break;
      }
      case 'win-minimize':
        toast('Прототип не сворачивается');
        break;
      case 'win-maximize': {
        var win = document.querySelector('.window');
        var maximized = win.classList.toggle('is-maximized');
        var maxButton = win.querySelector('[data-win="maximize"]');
        if (maxButton) {
          var label = maximized ? 'Восстановить' : 'Развернуть';
          maxButton.title = label;
          maxButton.setAttribute('aria-label', label);
          var glyph = maxButton.querySelector('.wc');
          if (glyph) glyph.innerHTML = icon(maximized ? 'restore' : 'square');
        }
        break;
      }
      case 'win-close':
        toast('Прототип не закрывается');
        break;
      case 'log':
        toast('Открыл бы ~/.local/state/trommel/trommeld.log');
        break;
      case 'about':
        aboutDialog();
        break;
      case 'quit':
        toast('Прототип не закрывается');
        break;
      case 'start':
        if (!preset()) { toast('Сначала создайте пресет'); break; }
        if (flags().missing) { toast('Установите закреплённую версию майнера'); break; }
        el.disabled = true;
        el.innerHTML = icon('play') + 'Запускаю…';
        S.run = true;
        save();
        setTimeout(function () { S.up = 0; rerender(); }, 850);
        break;
      case 'stop':
        S.run = false;
        save();
        rerender();
        break;
      case 'apply':
        if (mining()) { location.href = '10-apply-alert.html'; break; }
        S.dirty = false;
        save();
        // A dialog's Save closes the sheet and returns to the page it was
        // opened from; the in-page Settings button stays put.
        if (CONCEPT) {
          if (document.querySelector('.dialog-layer')) closeTopOverlay();
          rerender();
          toast('Применено');
          break;
        }
        if (document.querySelector('.dialog-layer')) {
          var from = document.body.getAttribute('data-screen');
          location.href = from === 'presets' ? '02-presets.html'
            : from === 'settings' ? '03-settings.html' : '01-dashboard.html';
          break;
        }
        rerender();
        toast('Применено');
        break;
      case 'discard':
        S.dirty = false;
        save();
        rerender();
        break;
      case 'copy':
        toast('Диагностика скопирована');
        break;
      case 'apply-restart':
        S.dirty = false;
        S.run = true;
        S.up = 0;
        save();
        location.href = '01-dashboard.html';
        break;
      case 'apply-stop':
        S.dirty = false;
        S.run = false;
        save();
        location.href = '01-dashboard.html';
        break;
      case 'delete-preset':
        S.deleted = (S.deleted || []).concat([S.preset]);
        S.preset = 'pearl-backup';
        S.dirty = true;
        save();
        location.href = '02-presets.html';
        break;
      case 'issue':
        toast('Открыл бы GitHub issue');
        break;
      case 'restore':
        restoreStockDialog();
        break;
      case 'restore-snapshot':
      case 'restore-defaults':
        closeTopOverlay();
        S.tuned = false;
        save();
        rerender();
        toast('Сток восстановлен: 350 W, частоты разлочены');
        break;
      case 'rename-gpu-preset':
        renameGpuPresetDialog(el.getAttribute('data-id'), el.getAttribute('data-name'));
        break;
      case 'delete-gpu-preset':
        deleteGpuPresetDialog(el.getAttribute('data-id'), el.getAttribute('data-name'));
        break;
      case 'rename-gpu-save': {
        var renameLayer = el.closest('.dialog-layer--top');
        var nameInput = renameLayer && renameLayer.querySelector('.rename-input');
        var presetId = el.getAttribute('data-id');
        var nextName = nameInput ? nameInput.value.trim() : '';
        if (!nextName) { if (nameInput) nameInput.focus(); break; }
        S.gpuNames = S.gpuNames || {};
        S.gpuNames[presetId] = nextName;
        save();
        applyGpuPresetState();
        closeTopOverlay();
        toast('Пресет GPU переименован');
        break;
      }
      case 'delete-gpu-confirm': {
        var deletedId = el.getAttribute('data-id');
        S.gpuDeleted = (S.gpuDeleted || []).concat([deletedId]);
        save();
        applyGpuPresetState();
        closeTopOverlay();
        toast('Пресет GPU удалён');
        break;
      }
      case 'remove-version':
        removeVersionDialog(el);
        break;
      case 'remove-version-confirm': {
        var versionRow = document.querySelector('[data-version-row="' + el.getAttribute('data-version-row') + '"]');
        if (versionRow) versionRow.remove();
        closeTopOverlay();
        toast('Версия удалена вместе с файлами; пресеты не изменены');
        break;
      }
      case 'check-version': {
        var version = el.getAttribute('data-version') || '';
        var versionRow = el.closest('.row');
        if (versionRow && !versionRow.querySelector('.chip--success')) {
          var verified = document.createElement('span');
          verified.className = 'chip chip--success';
          verified.textContent = 'проверено';
          versionRow.querySelector('.row-suffix').insertBefore(verified, el);
        }
        toast('WildRig Multi ' + version + ': бинарник на месте');
        break;
      }
      case 'gpu-presets':
        location.href = '08-gpu-presets.html';
        break;
      case 'pool-fee': {
        var fee = document.querySelectorAll('.dialog--preset .spin-val')[0];
        if (fee) fee.textContent = '1 %';
        toast('Комиссия пула: 1.00%');
        break;
      }
      case 'duplicate-preset': {
        var copyTitle = document.querySelector('.dialog--preset .dialog-title');
        var copyName = document.getElementById('preset-name');
        if (copyTitle && copyTitle.getAttribute('data-copy') !== '1') {
          copyTitle.textContent += ' (копия)';
          copyTitle.setAttribute('data-copy', '1');
          if (copyName) copyName.value += ' (копия)';
        }
        S.dirty = true;
        save();
        toast('Создан дубль пресета');
        break;
      }
      case 'import-binary':
        toast('Выберите бинарник WildRig Multi');
        break;
      case 'open-release':
        toast('Открыл бы github.com/andru-kun/wildrig-multi/releases');
        break;
      case 'use-preset':
        S.preset = el.getAttribute('data-preset');
        save();
        if (mining()) { location.href = '10-apply-alert.html'; break; }
        rerender();
        toast('Пресет применён');
        break;
      case 'install': {
        var bar = document.querySelector('[data-progress]');
        var status = document.querySelector('[data-status]');
        el.disabled = true;
        if (status) status.textContent = 'Скачиваю…';
        var pct = 0;
        var t = setInterval(function () {
          pct = Math.min(100, pct + 9);
          if (bar) bar.style.width = pct + '%';
          if (pct >= 100) {
            clearInterval(t);
            if (status) status.textContent = 'Установлено';
            toast('WildRig Multi 0.51.8 установлен');
            setTimeout(function () { location.href = '05-miner-library.html'; }, 1400);
          }
        }, 120);
        break;
      }
      case 'benchmark':
        el.disabled = true;
        toast('Сравниваю майнеры…');
        setTimeout(function () {
          el.disabled = false;
          toast('Лучший майнер: WildRig Multi 0.51.8 — 125.6 TH/s');
        }, 1600);
        break;
      case 'export':
        toast('CSV сохранён: history-2026-11-01.csv');
        break;
      case 'range': {
        S.range = el.getAttribute('data-range');
        save();
        document.querySelectorAll('[data-range]').forEach(function (a) {
          a.setAttribute('aria-current', a === el ? 'true' : 'false');
        });
        paint();
        break;
      }
      case 'create-preset':
      case 'new-preset':
        location.href = '04-preset-editor.html?new=1';
        break;
      case 'goto-install':
        location.href = '06-miner-install.html';
        break;
      case 'preset-menu':
        if (document.querySelector('.popover')) closePopover(); else openPresetMenu(el);
        break;
      case 'presets-dialog':
        presetsDialog();
        break;
      case 'settings':
        settingsDialog();
        break;
      case 'pick-preset':
        S.preset = el.getAttribute('data-preset');
        S.dirty = true;
        save();
        closePopover();
        rerender();
        toast('Пресет выбран · применится по Apply');
        break;
      case 'edit-preset':
        location.href = '04-preset-editor.html';
        break;
      case 'open-library':
        location.href = '05-miner-library.html';
        break;
      case 'gpu-presets-menu':
        if (document.querySelector('.popover')) closePopover(); else openGpuPresetsMenu(el);
        break;
      case 'gpu-stock':
        setTune(350, 1620, 810);
        toast('Сток: авто-питание и частоты драйвера');
        break;
      case 'gpu-preset':
        setTune(el.getAttribute('data-power'), el.getAttribute('data-core'), el.getAttribute('data-mem'));
        toast('Пресет GPU: ' + el.getAttribute('data-name'));
        break;
      case 'gpu-save-preset':
        saveGpuPresetDialog();
        break;
      case 'gpu-save-preset-confirm': {
        var nameInput = document.querySelector('#gpu-preset-name');
        var presetName = nameInput ? nameInput.value.trim() : '';
        if (!presetName) { toast('Введите название'); break; }
        closeTopOverlay();
        toast('Пресет GPU сохранён: ' + presetName);
        break;
      }
      case 'settings-search': {
        var wrap = document.getElementById('settings-search-wrap');
        if (!wrap) break;
        wrap.hidden = !wrap.hidden;
        if (!wrap.hidden) {
          var field = wrap.querySelector('input');
          if (field) field.focus();
        }
        break;
      }
      case 'noop':
        break;
    }
  }

  function bind() {
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.popover') && !e.target.closest('.combo') && !e.target.closest('[data-action="menu"]')) {
        closePopover();
      }

      var closer = e.target.closest('[data-overlay-close]');
      if (closer) {
        e.preventDefault();
        closeTopOverlay();
        return;
      }

      var combo = e.target.closest('.combo');
      if (combo) {
        e.preventDefault();
        openCombo(combo);
        return;
      }

      var option = e.target.closest('[data-combo-value]');
      if (option) {
        e.preventDefault();
        var owner = document.querySelector('.combo[aria-expanded="true"]');
        if (owner) pickCombo(owner, option.getAttribute('data-combo-value'));
        return;
      }

      var close = e.target.closest('.switch');
      if (close) {
        var checked = close.getAttribute('aria-checked') === 'true';
        close.setAttribute('aria-checked', checked ? 'false' : 'true');
        var gpuAttr = close.getAttribute('data-gpu');
        var flagAttr = close.getAttribute('data-flag');
        if (gpuAttr !== null) {
          var i = parseInt(gpuAttr, 10);
          S.on[i] = !checked;
          S.dirty = true;
          save();
          rerender();
          toast('Изменение применится по Apply');
        } else if (flagAttr) {
          S.flags[flagAttr] = !checked;
          S.dirty = true;
          save();
          rerender();
        } else {
          var target = close.getAttribute('data-controls');
          if (target) {
            var el2 = document.getElementById(target);
            if (el2) el2.classList.toggle('is-hidden', checked);
          }
        }
        e.preventDefault();
        return;
      }

      var step = e.target.closest('[data-step]');
      if (step) {
        var spin = step.closest('.spin');
        var valEl = spin.querySelector('.spin-val');
        var raw = parseFloat(String(valEl.textContent).replace(',', '.'));
        var delta = parseInt(step.getAttribute('data-step'), 10) * (raw >= 1000 ? 10 : 1);
        valEl.textContent = String(Math.max(0, raw + delta)) + (String(valEl.textContent).indexOf('%') > 0 ? ' %' : '');
        S.dirty = true;
        save();
        e.preventDefault();
        return;
      }

      var winBtn = e.target.closest('[data-win]');
      if (winBtn) {
        e.preventDefault();
        var openPop = document.querySelector('.popover');
        if (openPop) openPop.remove();
        handle('win-' + winBtn.getAttribute('data-win'), winBtn);
        return;
      }

      var act = e.target.closest('[data-action]');
      if (act) {
        e.preventDefault();
        var actionName = act.getAttribute('data-action');
        if (actionName !== 'menu') closePopover();
        handle(actionName, act);
        return;
      }

      if (!e.target.closest('.popover') && document.querySelector('.popover')) {
        closePopover();
      }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') &&
          e.target.matches('[data-action][role="button"]')) {
        e.preventDefault();
        e.target.click();
        return;
      }
      if (e.key !== 'Escape') return;
      if (closeTopOverlay()) {
        e.preventDefault();
        return;
      }
      if (document.querySelector('.popover')) {
        closePopover();
        e.preventDefault();
      }
    });

    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') save();
    });

    document.addEventListener('change', function (e) {
      if (e.target.id === 'studio-shell') {
        S.shell = e.target.value === 'adwaita' ? 'adwaita' : 'yaru';
        save();
        applyTheme();
        paintStudio();
        toast('Оформление: ' + (S.shell === 'adwaita' ? 'Adwaita' : 'Yaru'));
        return;
      }
      if (e.target.id === 'studio-scenario') {
        S.v = e.target.value;
        S.run = e.target.value === 'base' || e.target.value === 'one' || e.target.value === 'hot';
        S.up = 1113;
        S.dirty = false;
        save();
        rerender();
        toast('Сценарий: ' + e.target.options[e.target.selectedIndex].text);
      }
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (S.theme === 'system') applyTheme();
      });
    }
  }

  /* ------------------------------------------------------------ boot */

  function boot(opts) {
    opts = opts || {};
    CONCEPT = opts.concept || document.body.getAttribute('data-concept') || '';
    S = load();
    applyTheme();

    var studio = document.querySelector('[data-slot="studio"]');
    if (studio) studio.innerHTML = studioMarkup();

    var win = document.querySelector('.window');
    if (win) {
      var active = document.body.getAttribute('data-active') || opts.active || 'dashboard';
      var screen = document.body.getAttribute('data-screen') || opts.screen || active;
      var hb = win.querySelector('[data-slot="headerbar"]');
      if (hb) hb.innerHTML = headerMarkup(active);
      var bar = win.querySelector('[data-slot="bar"]');
      if (bar) bar.innerHTML = barMarkup(active);
      var view = win.querySelector('[data-slot="view"]');
      if (view) view.innerHTML = renderScreen(screen);
      if (win.querySelector('.dialog-layer')) {
        win.classList.add('has-dialog');
        if (view) {
          view.classList.add('is-backdrop');
          view.inert = true;
        }
        if (hb) hb.inert = true;
        if (bar) bar.inert = true;
      }
      hydrateIcons(win);
      bindExpanders(win);
      applyGpuPresetState();
      win.querySelectorAll('.combo').forEach(function (combo) {
        combo.setAttribute('aria-haspopup', 'listbox');
        combo.setAttribute('aria-expanded', 'false');
        if (!combo.hasAttribute('data-value')) combo.setAttribute('data-value', combo.textContent.trim());
      });
      paint();
    }
    paintStudio();
    bind();
    setInterval(tick, 1000);
    // Open the concept's key affordance before the first paint, so a
    // screenshot of the board shows the state the note describes.
    if (CONCEPT === 'a') {
      handle('menu', null);
    }
  }

  global.Mock = {
    boot: boot,
    toast: toast,
    icon: icon,
    setTheme: setTheme
  };
})(window);
