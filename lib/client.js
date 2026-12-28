window.__ModuleLoader__.load({
  id: 'dsh-skin-silver-wolf-topic',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const VERSION = '2.1.0';
    const ATTR = 'data-dsh-silver-wolf';
    const DARK_THEME_ATTR = 'data-ds-dark-theme';
    const CSS_URL = new URL(`skin-assets/silver-wolf/skin.css?v=${VERSION}`, document.baseURI).href;
    const ASSET_BASE = new URL('skin-assets/silver-wolf/', document.baseURI).href;
    const MANAGER_ACTIVE_KEY = 'dsh.skin-manager.active.v1';
    const MANAGER_API_BASE = new URL('api/skin-manager/', document.baseURI).href;
    const MANAGER_SECTION_ID = 'skins';
    const OFFICIAL_ID = 'official';
    const SKIN_ID = 'silver-wolf';
    const BOOT_GUARD_ID = 'sw-boot-guard';

    const debug = {
      version: VERSION,
      cssUrl: CSS_URL,
      css: 'loading',
      wallpaper: false,
      wallpaperImage: 'loading',
      customization: false,
      flickerTargets: 0,
      settings: null,
      errors: [],
    };
    window.__DSH_SILVER_WOLF__ = debug;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /**
     * Defer non-essential DOM scans to idle time so streaming frames are not
     * competing with full-document queries. Falls back to a slow timer.
     */
    function idleQueue(fn, timeout = 900) {
      if (typeof window.requestIdleCallback === 'function') {
        return { kind: 'idle', id: window.requestIdleCallback(fn, { timeout }) };
      }
      return { kind: 'timeout', id: window.setTimeout(fn, 240) };
    }

    function idleCancel(handle) {
      if (handle === 0 || handle === null || handle === undefined) return;
      if (handle.kind === 'idle') window.cancelIdleCallback(handle.id);
      else window.clearTimeout(handle.id);
    }

    function noteError(message, error) {
      const text = error instanceof Error ? `${message}: ${error.message}` : message;
      debug.errors.push(text);
      if (debug.errors.length > 50) debug.errors.splice(0, debug.errors.length - 50);
      console.error(`[silver-wolf] ${text}`);
    }

    function readActiveSkin() {
      try {
        return window.localStorage.getItem(MANAGER_ACTIVE_KEY) || SKIN_ID;
      } catch {
        return SKIN_ID;
      }
    }

    function writeActiveSkin(id) {
      try {
        window.localStorage.setItem(MANAGER_ACTIVE_KEY, id);
        return true;
      } catch {
        /* localStorage may be disabled; the page still switches for this load. */
        return false;
      }
    }

    // ---------------------------------------------------------------------
    // Skin settings (persisted under dsh.skin-settings.v1 -> silver-wolf)
    // ---------------------------------------------------------------------
    const SKIN_SETTING_EVENT = 'dsh:skin-setting-change';
    const SKIN_COMMAND_EVENT = 'dsh:silver-wolf-command';
    const SKIN_SETTINGS_KEY = 'dsh.skin-settings.v1';
    const HACK_MAX_DEFAULT = 18;
    const HACK_MAX_LIMIT = 40;
    const HACK_MAX_MIN = 1;
    const WALLPAPER_OPACITY_DEFAULT = 19;
    const WALLPAPER_OPACITY_MIN = 6;
    const WALLPAPER_OPACITY_MAX = 60;

    const ACCENT_OPTIONS = [
      ['silver', '银蓝'],
      ['matrix', '骇客绿'],
      ['crimson', '绯红'],
    ];
    const MOTION_OPTIONS = [
      ['full', '完整'],
      ['lite', '精简'],
      ['off', '关闭'],
    ];
    const POSITION_OPTIONS = [
      ['top', '偏上'],
      ['center', '居中'],
      ['bottom', '偏下'],
    ];
    const WALLPAPER_TOPS = { top: '40%', center: '47%', bottom: '54%' };

    function clampNumber(value, min, max, fallback, round = true) {
      const number = Number(value);
      if (!Number.isFinite(number)) return fallback;
      const clamped = Math.min(max, Math.max(min, number));
      return round ? Math.round(clamped) : clamped;
    }

    function asBoolean(value, fallback) {
      return typeof value === 'boolean' ? value : fallback;
    }

    function normalizeSkinSettings(raw) {
      const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      return {
        hackMaxWindows: clampNumber(source.hackMaxWindows, HACK_MAX_MIN, HACK_MAX_LIMIT, HACK_MAX_DEFAULT),
        hackEnabled: asBoolean(source.hackEnabled, true),
        motion: MOTION_OPTIONS.some(([id]) => id === source.motion) ? source.motion : 'full',
        accent: ACCENT_OPTIONS.some(([id]) => id === source.accent) ? source.accent : 'silver',
        wallpaperEnabled: asBoolean(source.wallpaperEnabled, true),
        wallpaperOpacity: clampNumber(
          source.wallpaperOpacity,
          WALLPAPER_OPACITY_MIN,
          WALLPAPER_OPACITY_MAX,
          WALLPAPER_OPACITY_DEFAULT,
        ),
        wallpaperPosition: POSITION_OPTIONS.some(([id]) => id === source.wallpaperPosition)
          ? source.wallpaperPosition
          : 'center',
      };
    }

    function readSettingsBucket() {
      try {
        const raw = window.localStorage.getItem(SKIN_SETTINGS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }

    function readSkinSettings() {
      const bucket = readSettingsBucket();
      return normalizeSkinSettings(bucket[SKIN_ID]);
    }

    function patchSkinSettings(patch) {
      const next = normalizeSkinSettings({ ...readSkinSettings(), ...patch });
      try {
        const bucket = readSettingsBucket();
        bucket[SKIN_ID] = next;
        window.localStorage.setItem(SKIN_SETTINGS_KEY, JSON.stringify(bucket));
      } catch {
        /* localStorage may be disabled; keep the current page state. */
      }
      const keys = Object.keys(patch || {});
      const key = keys.length > 0 ? keys[0] : 'all';
      try {
        window.dispatchEvent(
          new CustomEvent(SKIN_SETTING_EVENT, {
            detail: { skinId: SKIN_ID, key, value: next[key], settings: next },
          }),
        );
      } catch {
        /* noop */
      }
      return next;
    }

    function onSkinSettingsChange(listener) {
      const handler = (event) => {
        const detail = event && event.detail;
        const settings = detail && detail.settings ? normalizeSkinSettings(detail.settings) : readSkinSettings();
        listener(settings);
      };
      const storageHandler = (event) => {
        if (event && event.key === SKIN_SETTINGS_KEY) listener(readSkinSettings());
      };
      window.addEventListener(SKIN_SETTING_EVENT, handler);
      window.addEventListener('storage', storageHandler);
      return () => {
        window.removeEventListener(SKIN_SETTING_EVENT, handler);
        window.removeEventListener('storage', storageHandler);
      };
    }

    function readHackMaxWindows() {
      return readSkinSettings().hackMaxWindows;
    }

    function writeHackMaxWindows(value) {
      return patchSkinSettings({ hackMaxWindows: clampNumber(value, HACK_MAX_MIN, HACK_MAX_LIMIT, HACK_MAX_DEFAULT) })
        .hackMaxWindows;
    }

    function dispatchSkinCommand(command) {
      try {
        window.dispatchEvent(new CustomEvent(SKIN_COMMAND_EVENT, { detail: { command } }));
      } catch {
        /* noop */
      }
    }

    function effectiveMotion(settings) {
      const current = settings || readSkinSettings();
      if (current.motion === 'off') return 'off';
      if (current.motion === 'lite' || reduceMotion.matches) return 'lite';
      return 'full';
    }

    function applyBodyAppearance(settings) {
      const body = document.body;
      if (!body) return;
      if (settings.accent === 'silver') body.removeAttribute('data-sw-accent');
      else body.setAttribute('data-sw-accent', settings.accent);
      body.setAttribute('data-sw-motion', settings.motion);
      body.style.setProperty('--sw-wallpaper-opacity', String(settings.wallpaperOpacity / 100));
      body.style.setProperty('--sw-wallpaper-top', WALLPAPER_TOPS[settings.wallpaperPosition] || WALLPAPER_TOPS.center);
      debug.settings = settings;
    }

    async function managerRequest(path, options = {}, timeoutMs = 15000) {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), timeoutMs);
      let response;
      try {
        response = await fetch(new URL(path.replace(/^\//, ''), MANAGER_API_BASE), {
          cache: 'no-store',
          credentials: 'same-origin',
          ...options,
          signal: controller.signal,
          headers: {
            ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
            ...(options.headers || {}),
          },
        });
      } catch (error) {
        if (error && error.name === 'AbortError') throw new Error('皮肤管理请求超时，请确认 DSH 仍在运行');
        throw error;
      } finally {
        window.clearTimeout(timer);
      }
      let data = null;
      let parsed = false;
      try {
        data = await response.json();
        parsed = true;
      } catch {
        /* The error below is more useful than a JSON parse failure. */
      }
      if (!response.ok) {
        throw new Error((data && data.error) || `皮肤管理请求失败（HTTP ${response.status}）`);
      }
      if (!parsed || data === null || typeof data !== 'object') {
        throw new Error('皮肤管理器返回了无法识别的响应');
      }
      return data;
    }

    /**
     * Inject the real stylesheet as a same-origin <link>. The skin body attr is
     * deliberately set only after load, so a failed request leaves the official
     * UI intact instead of applying half a visual language.
     */
    function installStylesheet(onReady, onFailed) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CSS_URL;
      link.dataset.dshSilverWolfCss = '';
      let settled = false;
      let timeout = 0;
      let removed = false;

      const finish = (ok) => {
        if (settled || removed) return;
        settled = true;
        window.clearTimeout(timeout);
        if (ok) {
          debug.css = 'ready';
          document.documentElement.dataset.dshSilverWolfCss = 'ready';
          onReady();
        } else {
          debug.css = 'error';
          document.documentElement.dataset.dshSilverWolfCss = 'error';
          noteError(`stylesheet failed to load from ${CSS_URL}`);
          if (typeof onFailed === 'function') onFailed();
        }
      };

      link.addEventListener('load', () => finish(true), { once: true });
      link.addEventListener('error', () => finish(false), { once: true });
      document.head.appendChild(link);

      timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          debug.css = 'timeout';
          document.documentElement.dataset.dshSilverWolfCss = 'timeout';
          noteError(`stylesheet load timed out for ${CSS_URL}`);
          if (typeof onFailed === 'function') onFailed();
        }
      }, 10000);

      return () => {
        removed = true;
        settled = true;
        window.clearTimeout(timeout);
        link.remove();
        if (document.documentElement.dataset.dshSilverWolfCss !== undefined) {
          delete document.documentElement.dataset.dshSilverWolfCss;
        }
      };
    }

    /**
     * Paint the skin canvas before `skin.css` has finished downloading. DSH
     * boots into the official light canvas, so without this guard every launch
     * (and every reload) shows a white frame until the stylesheet applies.
     */
    function installBootGuard() {
      if (document.getElementById(BOOT_GUARD_ID) !== null) return () => {};
      const style = document.createElement('style');
      style.id = BOOT_GUARD_ID;
      style.textContent =
        'html,body{background-color:#080b16 !important;color-scheme:dark;}';
      document.head.appendChild(style);
      return () => style.remove();
    }

    /**
     * DSH's own appearance switch removes `data-ds-dark-theme` from <body> when
     * the user picks the light appearance. Several third-party plugins key
     * their entire palette off that attribute, so the skin must keep it present
     * while active, even though the main UI already uses the skin's own dark
     * tokens.
     */
    function installForcedDarkTheme() {
      const body = document.body;
      if (body === null) return () => {};
      const hadDarkTheme = body.hasAttribute(DARK_THEME_ATTR);
      const apply = () => {
        if (!body.hasAttribute(DARK_THEME_ATTR)) body.setAttribute(DARK_THEME_ATTR, '');
      };

      apply();
      const observer = new MutationObserver(apply);
      observer.observe(body, { attributes: true, attributeFilter: [DARK_THEME_ATTR] });

      return () => {
        observer.disconnect();
        if (!hadDarkTheme) body.removeAttribute(DARK_THEME_ATTR);
      };
    }

    // ---------------------------------------------------------------------
    // Shared DOM mutation hub. Five installers used to run five body-wide
    // MutationObservers plus four independent idle loops; now one observer
    // coalesces them into a single throttled idle pass.
    // ---------------------------------------------------------------------
    const DOM_HUB_MIN_INTERVAL = 260;

    function createDomHub() {
      const watchers = new Set();
      let timer = 0;
      let idle = null;
      let lastRun = 0;
      let disposed = false;

      const run = () => {
        idle = null;
        timer = 0;
        if (disposed) return;
        lastRun = Date.now();
        if (document.hidden) return;
        for (const watcher of [...watchers]) {
          try {
            watcher();
          } catch (error) {
            noteError('DOM watcher failed', error);
          }
        }
      };

      const requestIdle = () => {
        timer = 0;
        if (disposed || idle !== null) return;
        if (document.hidden) return;
        idle = idleQueue(run, 900);
      };

      const requestRun = () => {
        if (disposed || timer !== 0 || idle !== null) return;
        const wait = Math.max(0, DOM_HUB_MIN_INTERVAL - (Date.now() - lastRun));
        if (wait > 0) timer = window.setTimeout(requestIdle, wait);
        else requestIdle();
      };

      const observer = new MutationObserver(requestRun);
      if (document.body) observer.observe(document.body, { childList: true, subtree: true });
      const onVisibility = () => {
        if (!document.hidden) requestRun();
      };
      document.addEventListener('visibilitychange', onVisibility);
      const onMotionChange = () => requestRun();
      reduceMotion.addEventListener('change', onMotionChange);

      return {
        subscribe(watcher) {
          watchers.add(watcher);
          return () => watchers.delete(watcher);
        },
        cleanup() {
          disposed = true;
          observer.disconnect();
          document.removeEventListener('visibilitychange', onVisibility);
          reduceMotion.removeEventListener('change', onMotionChange);
          if (timer !== 0) window.clearTimeout(timer);
          if (idle !== null) idleCancel(idle);
          timer = 0;
          idle = null;
          watchers.clear();
        },
      };
    }

    function installWindowsCaptionStyle(hub) {
      // Windows' 应用/编辑 caption menu lives in a preload-created open shadow
      // root, so page CSS cannot square its buttons. Inject a small override
      // into that shadow root. Once attached, rely on the DOM hub and a slow
      // retry instead of a permanent 1.5 s interval over the whole document.
      let style = null;
      let attached = false;
      let retryTimer = 0;
      let attempts = 0;
      let unsubscribe = () => {};

      const stopRetry = () => {
        if (retryTimer !== 0) {
          window.clearTimeout(retryTimer);
          retryTimer = 0;
        }
      };

      const tryAttach = () => {
        const host = document.querySelector('[data-windows-menu]');
        const shadow = host && host.shadowRoot;
        if (!shadow) return false;
        if (style && style.isConnected && style.parentNode === shadow) return true;
        style = document.createElement('style');
        style.dataset.swCaptionStyle = '';
        style.textContent = [
          '[role=menubar] { gap: 0 !important; }',
          'button { border-radius: 0 !important; corner-shape: square !important; }',
          'button:hover, button[aria-expanded=true] { background: var(--dsw-alias-interactive-bg-hover) !important; color: var(--dsw-alias-label-primary) !important; }',
          'button:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, #86a5ff) !important; outline-offset: -2px !important; }',
        ].join('\n');
        shadow.appendChild(style);
        return true;
      };

      const onDom = () => {
        if (attached) return;
        if (tryAttach()) {
          attached = true;
          stopRetry();
          unsubscribe();
          unsubscribe = () => {};
        }
      };

      unsubscribe = hub.subscribe(onDom);

      const poll = () => {
        retryTimer = 0;
        if (tryAttach()) {
          attached = true;
          unsubscribe();
          unsubscribe = () => {};
          return;
        }
        attempts += 1;
        if (attempts < 24) retryTimer = window.setTimeout(poll, attempts < 6 ? 1200 : 4000);
      };
      if (!tryAttach()) retryTimer = window.setTimeout(poll, 1200);
      else attached = true;

      return () => {
        stopRetry();
        unsubscribe();
        if (style) style.remove();
      };
    }

    function installWallpaper(hub) {
      const frame = document.createElement('div');
      frame.className = 'sw-wallpaper-frame';
      frame.dataset.swWallpaper = '';
      frame.setAttribute('aria-hidden', 'true');
      let image = null;
      let raf = 0;

      const ensureImage = () => {
        if (image !== null) return;
        image = new Image();
        image.alt = '';
        image.decoding = 'async';
        image.draggable = false;
        if ('fetchPriority' in image) image.fetchPriority = 'low';
        image.addEventListener('load', () => {
          debug.wallpaperImage = 'ready';
        });
        image.addEventListener('error', () => {
          debug.wallpaperImage = 'error';
          noteError(`wallpaper failed to load from ${image.src}`);
        });
        image.src = `${ASSET_BASE}assets/silver-wolf-chat.webp?v=${VERSION}`;
        frame.appendChild(image);
      };

      let mountedHost = null;
      const mount = () => {
        if (!readSkinSettings().wallpaperEnabled || document.hidden) return;
        const host = document.querySelector('[data-conversation-content]');
        if (host === null) return;
        if (frame.parentElement !== host) {
          ensureImage();
          host.prepend(frame);
          mountedHost = host;
        }
        debug.wallpaper = true;
      };

      const sync = () => {
        if (!frame.isConnected) debug.wallpaper = false;
        if (!readSkinSettings().wallpaperEnabled) {
          if (frame.isConnected) frame.remove();
          debug.wallpaper = false;
          return;
        }
        if (!document.hidden) mount();
      };

      const schedule = () => {
        if (!readSkinSettings().wallpaperEnabled || frame.isConnected || raf !== 0 || document.hidden) return;
        raf = idleQueue(() => {
          raf = 0;
          if (readSkinSettings().wallpaperEnabled && !document.hidden) mount();
        }, 600);
      };

      const unsubscribe = hub.subscribe(schedule);
      const offSettings = onSkinSettingsChange(sync);
      sync();
      if (mountedHost === null) schedule();

      return () => {
        unsubscribe();
        offSettings();
        idleCancel(raf);
        raf = 0;
        frame.remove();
        debug.wallpaper = false;
      };
    }

    function installAvatarPins(hub) {
      const PIN = 'sw-avatar-pin';
      const pins = new Set();
      const SCOPE = '.wtg9ga_root, [class*="ET65mq_root"], [data-slot="sidebar.settings"], [role="dialog"], [data-shortcut-modal="settings"]';

      const eligible = (node) => {
        if (!(node instanceof HTMLElement)) return false;
        if (node.tagName === 'IMG') return false;
        if (!node.matches('[class*="_avatar"]')) return false;
        if (node.querySelector(`:scope > .${PIN}`) !== null) return false;
        if (node.closest(SCOPE) === null) return false;
        const box = node.getBoundingClientRect();
        if (box.width < 16 || box.width > 40 || box.height < 16 || box.height > 40) return false;
        return true;
      };

      const scan = () => {
        if (document.hidden) return;
        for (const pin of [...pins]) {
          if (!pin.isConnected) pins.delete(pin);
        }
        for (const node of document.querySelectorAll('[class*="_avatar"]')) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.querySelector(`:scope > .${PIN}`) !== null) continue;
          if (!eligible(node)) continue;
          const pin = document.createElement('span');
          pin.className = PIN;
          pin.setAttribute('aria-hidden', 'true');
          node.appendChild(pin);
          pins.add(pin);
        }
      };

      const unsubscribe = hub.subscribe(scan);
      scan();

      return () => {
        unsubscribe();
        for (const pin of pins) pin.remove();
        pins.clear();
      };
    }

    /**
     * Each button gets its own independent random 5–60 s one-shot flash, but a
     * single scheduler drives every button. Disconnected buttons are dropped
     * from the map instead of being retained forever, and visibility is only
     * checked at flash time (never while scanning).
     */
    function installFlicker(hub) {
      const entries = new Map();
      let scheduler = 0;
      let disposed = false;
      const MAX_TRACKED = 300;
      const randomDelay = () => 5000 + Math.random() * 55000;

      const clearEntry = (node) => {
        const entry = entries.get(node);
        if (entry === undefined) return;
        if (entry.animation !== null) {
          try {
            entry.animation.cancel();
          } catch {
            /* already finished */
          }
        }
        node.classList.remove('sw-flicker-css');
        node.style.removeProperty('--sw-flicker-duration');
        node.style.removeProperty('--sw-flicker-delay');
        entries.delete(node);
      };

      const clearAll = () => {
        if (scheduler !== 0) {
          window.clearTimeout(scheduler);
          scheduler = 0;
        }
        for (const node of [...entries.keys()]) clearEntry(node);
        debug.flickerTargets = 0;
      };

      const flash = (node) => {
        const entry = entries.get(node);
        if (entry === undefined) return;
        if (typeof node.animate !== 'function') {
          const delay = randomDelay();
          node.style.setProperty('--sw-flicker-duration', `${delay}ms`);
          node.style.setProperty('--sw-flicker-delay', '0ms');
          node.classList.add('sw-flicker-css');
          return;
        }
        try {
          entry.animation = node.animate(
            [
              { filter: 'none', offset: 0 },
              { filter: 'brightness(1.45) drop-shadow(0 0 3px rgba(98,230,255,.5))', offset: 0.28 },
              { filter: 'none', offset: 0.44 },
              { filter: 'brightness(1.62) drop-shadow(0 0 4px rgba(98,230,255,.6))', offset: 0.62 },
              { filter: 'none', offset: 1 },
            ],
            { duration: 280, easing: 'steps(1, end)', fill: 'none' },
          );
          entry.animation.addEventListener('finish', () => {
            if (entries.has(node)) entry.animation = null;
          });
        } catch (error) {
          noteError('flicker animation failed', error);
        }
      };

      const scheduleNext = () => {
        if (scheduler !== 0 || disposed || entries.size === 0) return;
        let next = Infinity;
        for (const entry of entries.values()) if (entry.nextAt < next) next = entry.nextAt;
        if (!Number.isFinite(next)) return;
        scheduler = window.setTimeout(onDue, Math.max(40, next - Date.now()));
      };

      const onDue = () => {
        scheduler = 0;
        if (disposed) return;
        if (effectiveMotion() !== 'full') {
          clearAll();
          return;
        }
        const now = Date.now();
        for (const [node, entry] of entries) {
          if (entry.nextAt > now) continue;
          if (!node.isConnected) {
            clearEntry(node);
            continue;
          }
          if (node.getClientRects().length > 0) flash(node);
          entry.nextAt = now + randomDelay();
        }
        debug.flickerTargets = entries.size;
        scheduleNext();
      };

      const scan = () => {
        if (disposed) return;
        if (effectiveMotion() !== 'full') {
          clearAll();
          return;
        }
        for (const node of [...entries.keys()]) {
          if (!node.isConnected) clearEntry(node);
        }
        for (const node of document.querySelectorAll('button, [role="button"]')) {
          if (entries.has(node)) continue;
          if (!(node instanceof HTMLElement)) continue;
          if (entries.size >= MAX_TRACKED) break;
          if (node.closest('.sw-wallpaper-frame, .swh-root') !== null) continue;
          entries.set(node, { nextAt: Date.now() + randomDelay(), animation: null });
        }
        debug.flickerTargets = entries.size;
        scheduleNext();
      };

      const unsubscribe = hub.subscribe(scan);
      const offSettings = onSkinSettingsChange(scan);
      scan();

      return () => {
        disposed = true;
        unsubscribe();
        offSettings();
        clearAll();
      };
    }

    /**
     * Move only the add-file affordance inside the resident composer. An inline
     * translation is used because the host's generated utility classes are
     * not stable across releases; the observer reapplies it after re-renders.
     */
    function installComposerAddOffset(hub) {
      const SELECTOR =
        '[data-composer-card] button[class*="_add"], ' +
        '[data-composer-card] [class*="_tools"] > button:first-child';
      const owned = new Set();

      const scan = () => {
        if (document.hidden) return;
        for (const button of [...owned]) {
          if (!button.isConnected) owned.delete(button);
        }
        for (const button of document.querySelectorAll(SELECTOR)) {
          if (!(button instanceof HTMLElement)) continue;
          if (button.dataset.swAddOffset !== undefined) continue;
          button.style.setProperty('translate', '10px 0', 'important');
          button.dataset.swAddOffset = '';
          owned.add(button);
        }
      };

      const unsubscribe = hub.subscribe(scan);
      scan();

      return () => {
        unsubscribe();
        for (const button of owned) {
          if (button.dataset.swAddOffset !== undefined) {
            button.style.removeProperty('translate');
            delete button.dataset.swAddOffset;
          }
        }
        owned.clear();
      };
    }

    // ---------------------------------------------------------------------
    // Settings page styles (scoped under .swm-root)
    // ---------------------------------------------------------------------
    const MANAGER_STYLE = `
      .swm-root {
        --swm-bg: var(--dsw-alias-bg-layer-2, #161a22);
        --swm-bg-raised: var(--dsw-alias-bg-layer-1, #1d2230);
        --swm-border: var(--dsw-alias-border-l1, rgba(136, 158, 198, 0.28));
        --swm-text: var(--dsw-alias-label-primary, #e8edf7);
        --swm-muted: var(--dsw-alias-label-secondary, #9aa7bf);
        --swm-accent: var(--dsw-alias-brand-primary, #435cff);
        --swm-cyan: var(--dsw-alias-brand-primary, #5d79ff);
        --swm-danger: var(--dsw-alias-state-error-primary, #c0392b);
        --swm-radius: var(--dsw-radius-sm, 6px);
        --swm-radius-md: var(--dsw-radius-md, 8px);
        color: var(--swm-text);
        font-size: 13px;
        line-height: 1.55;
        padding: 2px 0 28px;
      }
      body[data-dsh-silver-wolf] .swm-root {
        --swm-accent: var(--sw-blue-600, #435cff);
        --swm-cyan: var(--sw-cyan-400, #84e9ff);
        --swm-radius: 0px;
        --swm-radius-md: 0px;
      }
      .swm-root *, .swm-root *::before, .swm-root *::after { box-sizing: border-box; }
      .swm-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; margin: 2px 0 16px; }
      .swm-title { margin: 0; font-size: 18px; line-height: 1.3; letter-spacing: .04em; }
      .swm-sub { margin: 5px 0 0; color: var(--swm-muted); font-size: 12px; max-width: 620px; }
      .swm-btn {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 28px;
        padding: 4px 10px;
        border: 1px solid var(--swm-border);
        border-radius: var(--swm-radius);
        background: var(--swm-bg-raised);
        color: var(--swm-text);
        font: inherit;
        line-height: 1.2;
        cursor: pointer;
        white-space: nowrap;
      }
      .swm-btn:hover:not(:disabled) { border-color: var(--swm-cyan); color: var(--swm-cyan); }
      .swm-btn:focus-visible { outline: 1px solid var(--swm-cyan); outline-offset: 2px; }
      .swm-btn:disabled { opacity: .55; cursor: default; }
      .swm-btn--primary { border-color: var(--swm-accent); background: var(--swm-accent); color: #f8fbff; font-weight: 700; }
      .swm-btn--primary:hover:not(:disabled) { border-color: var(--swm-accent); color: #f8fbff; filter: brightness(1.12); }
      .swm-btn--danger { border-color: var(--swm-danger); color: var(--swm-danger); }
      .swm-btn--danger:hover:not(:disabled) { border-color: var(--swm-danger); color: var(--swm-text); }
      .swm-notice, .swm-error {
        margin: 0 0 12px;
        padding: 8px 11px;
        border-left: 2px solid var(--swm-accent);
        background: color-mix(in srgb, var(--swm-accent) 10%, transparent);
        color: var(--swm-text);
        font-size: 12px;
        border-radius: var(--swm-radius);
      }
      .swm-error { border-left-color: var(--swm-danger); background: color-mix(in srgb, var(--swm-danger) 12%, transparent); }
      .swm-official {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        margin: 0 0 12px;
        padding: 12px 14px;
        border: 1px solid var(--swm-border);
        background: var(--swm-bg);
        border-radius: var(--swm-radius-md);
      }
      .swm-official--active { border-color: var(--swm-accent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--swm-accent) 25%, transparent); }
      .swm-official-copy h3 { margin: 0 0 2px; font-size: 14px; }
      .swm-official-copy p { margin: 0; color: var(--swm-muted); font-size: 12px; }
      .swm-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
      .swm-card {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border: 1px solid var(--swm-border);
        border-radius: var(--swm-radius-md);
        background: var(--swm-bg);
      }
      .swm-card--active { border-color: var(--swm-accent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--swm-accent) 25%, transparent); }
      .swm-thumb {
        position: relative;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        border-bottom: 1px solid var(--swm-border);
        background: var(--dsw-alias-bg-layer-2, #0e1118);
        border-radius: var(--swm-radius-md) var(--swm-radius-md) 0 0;
      }
      .swm-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
      .swm-thumb-fallback {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        color: var(--swm-cyan);
        font-size: 34px;
        font-weight: 700;
        letter-spacing: .08em;
        background: linear-gradient(135deg, color-mix(in srgb, var(--swm-accent) 30%, transparent), color-mix(in srgb, var(--swm-accent) 10%, transparent));
      }
      .swm-card-body { display: flex; flex: 1; flex-direction: column; gap: 7px; padding: 11px 12px 12px; }
      .swm-card-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .swm-card-head h3 { min-width: 0; overflow: hidden; margin: 0; font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
      .swm-badge {
        flex: none;
        padding: 1px 5px;
        border: 1px solid var(--swm-border);
        color: var(--swm-muted);
        font-size: 10px;
        line-height: 1.5;
        border-radius: var(--swm-radius);
      }
      .swm-desc {
        display: -webkit-box;
        min-height: 36px;
        margin: 0;
        overflow: hidden;
        color: var(--swm-muted);
        font-size: 12px;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }
      .swm-meta { color: var(--swm-muted); font-size: 11px; }
      .swm-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: auto; padding-top: 4px; }
      .swm-empty { margin: 20px 0; padding: 20px; border: 1px dashed var(--swm-border); border-radius: var(--swm-radius-md); color: var(--swm-muted); text-align: center; }
      .swm-error-box { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin: 12px 0; padding: 16px; border: 1px solid var(--swm-danger); border-radius: var(--swm-radius-md); background: var(--swm-bg); }
      .swm-error-box p { margin: 0; color: var(--swm-text); font-size: 12px; }
      .swm-tweaks {
        margin-top: 16px;
        padding: 14px 16px 16px;
        border: 1px solid var(--swm-border);
        background: var(--swm-bg);
        border-radius: var(--swm-radius-md);
      }
      .swm-tweaks-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
      .swm-tweaks-head h3 { margin: 0 0 2px; font-size: 14px; }
      .swm-tweaks-head p { margin: 0; color: var(--swm-muted); font-size: 12px; }
      .swm-tweak-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
      .swm-fieldset { margin: 0; padding: 10px 12px 12px; border: 1px solid var(--swm-border); border-radius: var(--swm-radius); min-width: 0; }
      .swm-fieldset legend { padding: 0 6px; color: var(--swm-muted); font-size: 11px; letter-spacing: .12em; }
      .swm-seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--swm-border); border-radius: var(--swm-radius); overflow: hidden; max-width: 100%; }
      .swm-seg button {
        appearance: none;
        border: 0;
        border-right: 1px solid var(--swm-border);
        background: transparent;
        color: var(--swm-muted);
        padding: 5px 10px;
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .swm-seg button:last-child { border-right: 0; }
      .swm-seg button:hover { color: var(--swm-text); background: var(--swm-bg-raised); }
      .swm-seg button[aria-pressed="true"] { color: #f8fbff; background: var(--swm-accent); }
      .swm-seg button:focus-visible { outline: 1px solid var(--swm-cyan); outline-offset: -2px; }
      .swm-check { display: flex; align-items: center; gap: 8px; margin: 6px 0; color: var(--swm-text); font-size: 12px; cursor: pointer; }
      .swm-check input { accent-color: var(--swm-accent); }
      .swm-row { display: flex; align-items: center; gap: 8px; margin: 8px 0; color: var(--swm-text); font-size: 12px; }
      .swm-row > span:first-child { flex: none; min-width: 68px; color: var(--swm-muted); }
      .swm-range { flex: 1 1 auto; min-width: 70px; accent-color: var(--swm-accent); }
      .swm-row output { flex: none; width: 40px; text-align: right; font-variant-numeric: tabular-nums; color: var(--swm-text); }
      .swm-input {
        width: 64px;
        padding: 5px 8px;
        border: 1px solid var(--swm-border);
        border-radius: var(--swm-radius);
        background: var(--swm-bg-raised);
        color: var(--swm-text);
        font: inherit;
        font-size: 13px;
        text-align: center;
      }
      .swm-hint { margin: 6px 0 0; color: var(--swm-muted); font-size: 11px; line-height: 1.45; }
      .swm-field-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
      .swm-footer { margin-top: 18px; color: var(--swm-muted); font-size: 11px; }
      .swm-modal {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: var(--dsw-alias-bg-mask-1, rgba(4, 7, 14, .82));
      }
      .swm-modal-inner {
        width: min(960px, 94vw);
        max-height: 92vh;
        overflow: auto;
        padding: 12px;
        border: 1px solid var(--swm-border);
        background: var(--swm-bg);
        border-radius: var(--swm-radius-md);
      }
      .swm-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
      .swm-modal-head h3 { margin: 0; font-size: 14px; }
      .swm-modal-inner img { display: block; width: 100%; height: auto; }
      .swm-modal-error { padding: 24px; text-align: center; color: var(--swm-muted); font-size: 12px; }
      @media (max-width: 620px) {
        .swm-header { flex-direction: column; }
        .swm-official { align-items: flex-start; flex-direction: column; }
        .swm-grid { grid-template-columns: 1fr; }
      }
    `;

    function installManagerStyle() {
      const style = document.createElement('style');
      style.dataset.swManagerStyle = '';
      style.textContent = MANAGER_STYLE;
      document.head.appendChild(style);
      return () => style.remove();
    }

    function createManagerSection(ctx) {
      const h = React.createElement;

      function deriveActive(skins, stored) {
        const enabled = skins.filter((skin) => !skin.manager && skin.enabled === true);
        if (enabled.length === 1) return enabled[0].id;
        if (enabled.length > 1) {
          return (enabled.find((skin) => skin.id === stored) || enabled[0]).id;
        }
        if (stored === OFFICIAL_ID) return OFFICIAL_ID;
        if (stored === SKIN_ID) return SKIN_ID;
        return SKIN_ID;
      }

      function SkinThumb({ skin }) {
        const [failed, setFailed] = React.useState(false);
        if (!skin.preview || failed) {
          return h('div', { className: 'swm-thumb-fallback', 'aria-hidden': 'true' }, skin.name.slice(0, 1));
        }
        return h('img', {
          src: new URL(skin.preview, document.baseURI).href,
          alt: `${skin.name} 预览`,
          loading: 'lazy',
          onError: () => setFailed(true),
        });
      }

      function ManagerSection() {
        const [data, setData] = React.useState({
          phase: 'loading',
          skins: [],
          managerPackage: '',
          active: readActiveSkin(),
        });
        const [error, setError] = React.useState('');
        const [notice, setNotice] = React.useState('');
        const [busy, setBusy] = React.useState('');
        const [preview, setPreview] = React.useState(null);
        const [previewFailed, setPreviewFailed] = React.useState(false);
        const [confirmId, setConfirmId] = React.useState('');
        const [pendingId, setPendingId] = React.useState('');
        const [refresh, setRefresh] = React.useState(0);
        const [tweaks, setTweaks] = React.useState(readSkinSettings);
        const [maxDraft, setMaxDraft] = React.useState(() => String(readHackMaxWindows()));
        const busyRef = React.useRef(false);

        const startBusy = (label) => {
          if (busyRef.current) return false;
          busyRef.current = true;
          setBusy(label);
          return true;
        };
        const stopBusy = () => {
          busyRef.current = false;
          setBusy('');
        };

        React.useEffect(() => {
          let cancelled = false;
          managerRequest('list')
            .then((response) => {
              if (cancelled) return;
              const skins = Array.isArray(response.skins) ? response.skins : [];
              const stored = readActiveSkin();
              const active =
                typeof response.active === 'string' && response.active.length > 0
                  ? response.active
                  : deriveActive(skins, stored);
              writeActiveSkin(active);
              setData({
                phase: 'ready',
                skins,
                managerPackage: typeof response.managerPackage === 'string' ? response.managerPackage : '',
                active,
              });
              setError('');
            })
            .catch((reason) => {
              if (cancelled) return;
              const message = reason instanceof Error ? reason.message : '读取皮肤列表失败';
              setData((previous) => ({ ...previous, phase: previous.skins.length > 0 ? 'ready' : 'error' }));
              setError(message);
            });
          return () => {
            cancelled = true;
          };
        }, [refresh]);

        React.useEffect(() => {
          if (!preview) return undefined;
          const onKeyDown = (event) => {
            if (event.key === 'Escape') setPreview(null);
          };
          window.addEventListener('keydown', onKeyDown);
          return () => window.removeEventListener('keydown', onKeyDown);
        }, [preview]);

        React.useEffect(() => {
          if (!confirmId) return undefined;
          const timer = window.setTimeout(() => setConfirmId(''), 5000);
          return () => window.clearTimeout(timer);
        }, [confirmId]);

        const updateTweaks = (patch) => {
          const next = patchSkinSettings(patch);
          setTweaks(next);
          debug.customization = true;
        };

        const commitMaxDraft = () => {
          const parsed = Number(maxDraft);
          if (!Number.isFinite(parsed) || maxDraft.trim() === '') {
            setMaxDraft(String(tweaks.hackMaxWindows));
            return;
          }
          const clamped = clampNumber(parsed, HACK_MAX_MIN, HACK_MAX_LIMIT, HACK_MAX_DEFAULT);
          setMaxDraft(String(clamped));
          if (clamped !== tweaks.hackMaxWindows) updateTweaks({ hackMaxWindows: clamped });
        };

        const switchTo = async (id, packageName) => {
          if (!startBusy(`activate:${id}`)) return;
          setError('');
          setNotice('');
          setConfirmId('');
          try {
            const payload = { active: id };
            if (typeof packageName === 'string' && packageName.length > 0) payload.package = packageName;
            const result = await managerRequest('activate', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            if (!result || typeof result.active !== 'string' || result.active !== id) {
              throw new Error('皮肤管理器返回了意外结果');
            }
            writeActiveSkin(id);
            setData((previous) => ({ ...previous, active: id }));
            if (result.restartRequired === true) {
              setPendingId(id);
              setNotice('切换已保存；请完全退出 DSH 并重新打开后生效。');
              setRefresh((value) => value + 1);
              stopBusy();
              return;
            }
            setPendingId('');
            setNotice('已切换，正在重新载入界面…');
            stopBusy();
            window.setTimeout(() => window.location.reload(), 250);
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '切换皮肤失败');
            stopBusy();
            setRefresh((value) => value + 1);
          }
        };

        const importSkin = async () => {
          if (!startBusy('import')) return;
          setError('');
          setNotice('');
          setConfirmId('');
          try {
            const workspace = ctx.get('uiWorkspace');
            if (workspace === undefined || typeof workspace.pickDirectory !== 'function') {
              throw new Error('当前环境不支持目录选择');
            }
            const directory = await workspace.pickDirectory();
            if (!directory) {
              stopBusy();
              return;
            }
            const result = await managerRequest('import', {
              method: 'POST',
              body: JSON.stringify({ path: directory }),
            });
            setNotice(
              result && result.restartRequired === true
                ? '已导入本地皮肤；请完全退出 DSH 并重新打开后再切换。'
                : '已导入本地皮肤。刷新列表后可切换使用。',
            );
            setRefresh((value) => value + 1);
            stopBusy();
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '导入皮肤失败');
            stopBusy();
          }
        };

        const uninstall = async (skin) => {
          if (busyRef.current) return;
          if (confirmId !== skin.id) {
            setConfirmId(skin.id);
            setNotice(`再次点击「确认卸载」将卸载 ${skin.name}（5 秒内有效）。`);
            return;
          }
          if (!startBusy(`uninstall:${skin.id}`)) return;
          setConfirmId('');
          setError('');
          setNotice('');
          const wasActive = data.active === skin.id;
          try {
            if (wasActive) {
              const activated = await managerRequest('activate', {
                method: 'POST',
                body: JSON.stringify({ active: OFFICIAL_ID }),
              });
              if (!activated || activated.active !== OFFICIAL_ID) throw new Error('恢复官方外观失败');
              writeActiveSkin(OFFICIAL_ID);
              setData((previous) => ({ ...previous, active: OFFICIAL_ID }));
              if (activated.restartRequired === true) {
                setPendingId(OFFICIAL_ID);
                setNotice('已恢复官方；请完全退出 DSH 并重新打开后再卸载这个皮肤。');
                setRefresh((value) => value + 1);
                stopBusy();
                return;
              }
            }
            const removed = await managerRequest('uninstall', {
              method: 'POST',
              body: JSON.stringify({ id: skin.id, package: skin.package }),
            });
            setPendingId('');
            setNotice(
              removed && removed.restartRequired === true
                ? `已卸载 ${skin.name}；请完全退出 DSH 并重新打开以完全生效。`
                : `已卸载 ${skin.name}。`,
            );
            setRefresh((value) => value + 1);
            stopBusy();
            if (wasActive && !(removed && removed.restartRequired === true)) {
              window.setTimeout(() => window.location.reload(), 300);
            }
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '卸载皮肤失败');
            stopBusy();
            setRefresh((value) => value + 1);
          }
        };

        const openPreview = (skin) => {
          if (!skin.preview) return;
          setPreviewFailed(false);
          setPreview({
            title: skin.name,
            url: new URL(skin.preview, document.baseURI).href,
          });
        };

        const renderCard = (skin) => {
          const current = data.active === skin.id;
          const pending = pendingId === skin.id;
          const manageable = skin.manage === true;
          const activeBadge = pending
            ? h('span', { className: 'swm-badge' }, '待重启生效')
            : current
              ? h('span', { className: 'swm-badge' }, '当前使用')
              : null;
          const managerBadge = skin.manager ? h('span', { className: 'swm-badge' }, '管理器') : null;
          const conflictBadge = skin.idConflict ? h('span', { className: 'swm-badge' }, 'id 冲突') : null;
          const actionLabel = current ? '当前使用' : manageable ? '使用' : '不可切换';
          const canUninstall = !skin.manager && skin.removable !== false && manageable;
          return h(
            'article',
            { key: skin.package || skin.id, className: `swm-card${current ? ' swm-card--active' : ''}` },
            h('div', { className: 'swm-thumb' }, h(SkinThumb, { skin })),
            h(
              'div',
              { className: 'swm-card-body' },
              h(
                'div',
                { className: 'swm-card-head' },
                h('h3', { title: skin.name }, skin.name),
                activeBadge,
                managerBadge,
                conflictBadge,
              ),
              h('p', { className: 'swm-desc', title: skin.description }, skin.description),
              h(
                'div',
                { className: 'swm-meta' },
                skin.version ? `v${skin.version}` : '',
                skin.manager ? ' · 内置管理器' : '',
                skin.manage === false ? ' · 不是可切换组合包' : '',
                skin.error ? ` · ${skin.error}` : '',
              ),
              h(
                'div',
                { className: 'swm-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'swm-btn swm-btn--primary',
                    disabled: Boolean(busy) || current || !manageable,
                    'aria-label': `${actionLabel} ${skin.name}`,
                    onClick: () => switchTo(skin.id, skin.package),
                  },
                  actionLabel,
                ),
                skin.preview
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'swm-btn',
                        'aria-label': `预览 ${skin.name}`,
                        onClick: () => openPreview(skin),
                      },
                      '预览',
                    )
                  : null,
                canUninstall
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'swm-btn swm-btn--danger',
                        disabled: Boolean(busy),
                        'aria-label': `卸载 ${skin.name}`,
                        onClick: () => uninstall(skin),
                      },
                      confirmId === skin.id ? '确认卸载' : '卸载',
                    )
                  : null,
              ),
            ),
          );
        };

        const renderSegmented = (label, options, current, onPick) =>
          h(
            'div',
            { className: 'swm-seg', role: 'group', 'aria-label': label },
            options.map(([id, text]) =>
              h(
                'button',
                {
                  key: id,
                  type: 'button',
                  'aria-pressed': current === id ? 'true' : 'false',
                  onClick: () => onPick(id),
                },
                text,
              ),
            ),
          );

        const renderTweaks = () =>
          h(
            'section',
            { className: 'swm-tweaks', 'aria-labelledby': 'swm-tweaks-title' },
            h(
              'div',
              { className: 'swm-tweaks-head' },
              h(
                'div',
                null,
                h('h3', { id: 'swm-tweaks-title' }, '银狼 · 主题调校'),
                h('p', null, '以下设置即时生效并保存在本机，只影响银狼皮肤，无需重启。'),
              ),
            ),
            h(
              'div',
              { className: 'swm-tweak-grid' },
              h(
                'fieldset',
                { className: 'swm-fieldset' },
                h('legend', null, '配色'),
                renderSegmented('强调色', ACCENT_OPTIONS, tweaks.accent, (id) => updateTweaks({ accent: id })),
                h('p', { className: 'swm-hint' }, '保留蓝紫深色画布，只切换主强调色；粉红继续只用于停止与活动标记。'),
              ),
              h(
                'fieldset',
                { className: 'swm-fieldset' },
                h('legend', null, '动效强度'),
                renderSegmented('动效强度', MOTION_OPTIONS, tweaks.motion, (id) => updateTweaks({ motion: id })),
                h('p', { className: 'swm-hint' }, '精简：保留静态像素扫描线，停用闪烁与骇入动画；关闭：全部静止。系统「减少动态效果」始终优先。'),
              ),
              h(
                'fieldset',
                { className: 'swm-fieldset' },
                h('legend', null, '壁纸'),
                h(
                  'label',
                  { className: 'swm-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: tweaks.wallpaperEnabled,
                    onChange: (event) => updateTweaks({ wallpaperEnabled: event.target.checked }),
                  }),
                  '显示中央银狼壁纸',
                ),
                h(
                  'label',
                  { className: 'swm-row', htmlFor: 'swm-wallpaper-opacity' },
                  h('span', null, '不透明度'),
                  h('input', {
                    id: 'swm-wallpaper-opacity',
                    className: 'swm-range',
                    type: 'range',
                    min: WALLPAPER_OPACITY_MIN,
                    max: WALLPAPER_OPACITY_MAX,
                    step: 1,
                    value: tweaks.wallpaperOpacity,
                    disabled: !tweaks.wallpaperEnabled,
                    onChange: (event) => updateTweaks({ wallpaperOpacity: Number(event.target.value) }),
                  }),
                  h('output', { htmlFor: 'swm-wallpaper-opacity' }, `${tweaks.wallpaperOpacity}%`),
                ),
                h(
                  'div',
                  { className: 'swm-row' },
                  h('span', null, '位置'),
                  renderSegmented('壁纸位置', POSITION_OPTIONS, tweaks.wallpaperPosition, (id) =>
                    updateTweaks({ wallpaperPosition: id }),
                  ),
                ),
              ),
              h(
                'fieldset',
                { className: 'swm-fieldset' },
                h('legend', null, '骇入窗口'),
                h(
                  'label',
                  { className: 'swm-check' },
                  h('input', {
                    type: 'checkbox',
                    checked: tweaks.hackEnabled,
                    onChange: (event) => updateTweaks({ hackEnabled: event.target.checked }),
                  }),
                  '工作时显示银狼骇入窗口',
                ),
                h(
                  'div',
                  { className: 'swm-row' },
                  h('label', { htmlFor: 'swm-hack-range' }, '小窗口上限'),
                  h('input', {
                    id: 'swm-hack-range',
                    className: 'swm-range',
                    type: 'range',
                    min: HACK_MAX_MIN,
                    max: HACK_MAX_LIMIT,
                    step: 1,
                    value: tweaks.hackMaxWindows,
                    disabled: !tweaks.hackEnabled,
                    'aria-describedby': 'swm-hack-hint',
                    onChange: (event) => {
                      const value = Number(event.target.value);
                      setMaxDraft(String(value));
                      updateTweaks({ hackMaxWindows: value });
                    },
                  }),
                  h('output', { htmlFor: 'swm-hack-range' }, String(tweaks.hackMaxWindows)),
                ),
                h(
                  'div',
                  { className: 'swm-field-actions' },
                  h(
                    'label',
                    { className: 'swm-row', htmlFor: 'swm-hack-max' },
                    h('span', null, '精确值'),
                    h('input', {
                      id: 'swm-hack-max',
                      className: 'swm-input',
                      type: 'number',
                      min: HACK_MAX_MIN,
                      max: HACK_MAX_LIMIT,
                      step: 1,
                      value: maxDraft,
                      disabled: !tweaks.hackEnabled,
                      'aria-describedby': 'swm-hack-hint',
                      onChange: (event) => setMaxDraft(event.target.value),
                      onBlur: commitMaxDraft,
                      onKeyDown: (event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          commitMaxDraft();
                        }
                      },
                    }),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'swm-btn',
                      disabled: !tweaks.hackEnabled,
                      onClick: () => dispatchSkinCommand('hack-clear'),
                    },
                    '清空小窗口',
                  ),
                ),
                h(
                  'p',
                  { className: 'swm-hint', id: 'swm-hack-hint' },
                  `同时出现的小窗口数量上限（${HACK_MAX_MIN}–${HACK_MAX_LIMIT}，默认 ${HACK_MAX_DEFAULT}）；「清空小窗口」不会改变上限。`,
                ),
              ),
            ),
          );

        if (data.phase === 'loading') {
          return h(
            'div',
            { className: 'swm-root' },
            h('p', { className: 'swm-sub', role: 'status' }, '正在读取皮肤列表…'),
          );
        }

        if (data.phase === 'error' && data.skins.length === 0) {
          return h(
            'div',
            { className: 'swm-root' },
            h('h2', { className: 'swm-title' }, '皮肤'),
            h(
              'div',
              { className: 'swm-error-box', role: 'alert' },
              h('p', null, error || '读取皮肤列表失败'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'swm-btn swm-btn--primary',
                  onClick: () => {
                    setError('');
                    setData((previous) => ({ ...previous, phase: 'loading' }));
                    setRefresh((value) => value + 1);
                  },
                },
                '重试',
              ),
            ),
            renderTweaks(),
          );
        }

        return h(
          'div',
          { className: 'swm-root' },
          h(
            'header',
            { className: 'swm-header' },
            h(
              'div',
              null,
              h('h2', { className: 'swm-title' }, '皮肤'),
              h(
                'p',
                { className: 'swm-sub' },
                '管理已安装的皮肤。管理器内置在银狼皮肤包中；切换其他皮肤或恢复官方外观时，仍然保留这个设置页。',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'swm-btn',
                disabled: Boolean(busy),
                onClick: importSkin,
              },
              busy === 'import' ? '正在导入…' : '导入本地皮肤',
            ),
          ),
          error ? h('div', { className: 'swm-error', role: 'alert' }, error) : null,
          notice ? h('div', { className: 'swm-notice', role: 'status', 'aria-live': 'polite' }, notice) : null,
          h(
            'section',
            {
              className: `swm-official${data.active === OFFICIAL_ID ? ' swm-official--active' : ''}`,
            },
            h(
              'div',
              { className: 'swm-official-copy' },
              h('h3', null, '官方外观'),
              h(
                'p',
                null,
                data.active === OFFICIAL_ID
                  ? '当前正在使用 DSH 官方外观；皮肤管理器仍然可用。'
                  : '关闭皮肤视觉层，恢复 DSH 官方外观。',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: `swm-btn${data.active === OFFICIAL_ID ? '' : ' swm-btn--primary'}`,
                disabled: Boolean(busy) || data.active === OFFICIAL_ID,
                onClick: () => switchTo(OFFICIAL_ID),
              },
              data.active === OFFICIAL_ID ? '当前使用' : '恢复官方',
            ),
          ),
          data.skins.length === 0
            ? h('div', { className: 'swm-empty' }, '没有发现已安装的皮肤包。')
            : h('div', { className: 'swm-grid' }, data.skins.map(renderCard)),
          renderTweaks(),
          h(
            'p',
            { className: 'swm-footer' },
            `管理器位于 ${data.managerPackage || '银狼皮肤包'}；皮肤切换后需要重载界面。`,
          ),
          preview
            ? h(
                'div',
                {
                  className: 'swm-modal',
                  role: 'presentation',
                  onClick: () => setPreview(null),
                },
                h(
                  'div',
                  {
                    className: 'swm-modal-inner',
                    role: 'dialog',
                    'aria-modal': 'true',
                    'aria-labelledby': 'swm-preview-title',
                    onClick: (event) => event.stopPropagation(),
                  },
                  h(
                    'div',
                    { className: 'swm-modal-head' },
                    h('h3', { id: 'swm-preview-title' }, preview.title),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'swm-btn',
                        autoFocus: true,
                        onClick: () => setPreview(null),
                      },
                      '关闭',
                    ),
                  ),
                  previewFailed
                    ? h('div', { className: 'swm-modal-error', role: 'alert' }, '预览图加载失败')
                    : h('img', {
                        src: preview.url,
                        alt: `${preview.title} 预览`,
                        onError: () => setPreviewFailed(true),
                      }),
                ),
              )
            : null,
        );
      }

      return ManagerSection;
    }

    function installManagerSection(ctx) {
      if (!ctx.slots || typeof ctx.slots.inject !== 'function') {
        noteError('settings slot service is unavailable');
        return null;
      }
      const ManagerSection = createManagerSection(ctx);
      return ctx.slots.inject('settings.section', () =>
        ctx.slots.register(
          {
            name: 'settings.section',
            id: MANAGER_SECTION_ID,
            order: 20,
            label: () => '皮肤',
          },
          ManagerSection,
        ),
      );
    }

    // ---------------------------------------------------------------------
    // Silver Wolf hack overlay
    //
    // Decorative in-page windows mirroring the "work" panel from the game:
    // the big window shows elapsed work time and the latest activity; each
    // tool call opens a small window that reports running / done / failed.
    // ---------------------------------------------------------------------
    const HACK_ASSET_SMALL = `${ASSET_BASE}assets/hack/child_window_logo.png?v=${VERSION}`;
    const HACK_ASSET_MAIN = `${ASSET_BASE}assets/hack/main_window_logo.svg?v=${VERSION}`;
    const HACK_IDLE_LINE = '银狼骇入中...';
    const HACK_RUNNING_MAX = 3;
    const HACK_SLOT_POSITIONS = [
      [2, 10], [72, 6], [4, 40], [74, 34], [1, 66], [70, 62],
      [14, 6], [60, 12], [20, 76], [62, 78], [26, 4], [84, 20],
      [6, 22], [66, 24], [10, 54], [80, 48], [30, 64], [54, 68],
    ];
    const HACK_WINDOW_TITLES = ['接入', '扫描', '覆写', '桥接', '解析', '同步', '劫持', '镜像'];
    const HACK_STATUS_TEXT = { running: '运行中…', done: '已完成√', error: '失败×' };

    function hackClamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function hackTruncate(text, limit) {
      const flat = String(text || '').replace(/\s+/g, ' ').trim();
      return flat.length > limit ? `${flat.slice(0, limit - 1)}…` : flat;
    }

    function createHackOverlay() {
      const state = {
        mounted: false,
        visible: false,
        asking: false,
        activeDrags: 0,
        root: null,
        main: null,
        cancelMainDrag: null,
        askEl: null,
        timeValue: null,
        startedAt: 0,
        activityTag: null,
        activityText: null,
        activity: { tag: '', kind: '', text: HACK_IDLE_LINE },
        thinking: '',
        windows: [],
        toolWindows: new Map(),
        pendingSpawns: new Set(),
        timers: new Set(),
        lineTimer: 0,
        lastBurst: 0,
        spawnSeq: 0,
        titleIndex: 0,
        maxWindows: readHackMaxWindows(),
      };

      const later = (fn, ms) => {
        const id = window.setTimeout(() => {
          state.timers.delete(id);
          if (state.mounted) fn();
        }, ms);
        state.timers.add(id);
        return id;
      };

      const formatElapsed = () => {
        const total = state.startedAt ? Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)) : 0;
        const hours = Math.floor(total / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;
        const pad = (value) => String(value).padStart(2, '0');
        return hours > 0
          ? `${hours}:${pad(minutes)}:${pad(seconds)}`
          : `${pad(minutes)}:${pad(seconds)}`;
      };

      const draw = () => {
        if (state.timeValue) state.timeValue.textContent = formatElapsed();
        if (state.askEl) state.askEl.hidden = !state.asking;
        if (debug.hack) debug.hack.windows = state.windows.length;
      };

      // One single activity line: the newest event always replaces the last.
      // Repaint at most ~8 times per second; streaming chunks arrive far faster.
      let activityPainted = 0;
      let activityTimer = 0;
      const paintActivity = () => {
        activityTimer = 0;
        activityPainted = Date.now();
        if (state.activityTag) {
          state.activityTag.textContent = state.activity.tag;
          state.activityTag.dataset.kind = state.activity.kind || 'idle';
          state.activityTag.hidden = !state.activity.tag;
        }
        if (state.activityText && state.activityText.textContent !== state.activity.text) {
          state.activityText.textContent = state.activity.text;
        }
      };
      const setActivity = (kind, tag, text) => {
        const flat = hackTruncate(text, 64);
        state.activity = { kind: kind || '', tag: tag || '', text: flat || HACK_IDLE_LINE };
        const now = Date.now();
        if (now - activityPainted >= 120) paintActivity();
        else if (activityTimer === 0) {
          activityTimer = window.setTimeout(paintActivity, 120);
        }
      };

      const appendThinking = (chunk) => {
        if (!state.visible || state.asking) return;
        state.thinking = `${state.thinking}${chunk}`.slice(-240);
        const tail = state.thinking.length > 60 ? `…${state.thinking.slice(-59)}` : state.thinking;
        setActivity('think', '思考', tail);
      };

      const resetThinking = () => {
        state.thinking = '';
      };

      const cancelPendingSpawns = () => {
        for (const id of state.pendingSpawns) window.clearTimeout(id);
        state.pendingSpawns.clear();
      };

      const removeWindow = (item, immediate = false) => {
        if (!item || item.removed) return;
        item.removed = true;
        if (typeof item.cancelDrag === 'function') item.cancelDrag();
        state.windows = state.windows.filter((entry) => entry !== item);
        if (item.callId) {
          for (const [key, value] of state.toolWindows) {
            if (value === item) state.toolWindows.delete(key);
          }
        }
        if (immediate || !item.el.isConnected) {
          item.el.remove();
        } else {
          item.el.classList.add('is-out');
          later(() => item.el.remove(), 420);
        }
        draw();
      };

      const clearWindows = (immediate = true) => {
        cancelPendingSpawns();
        for (const item of state.windows.splice(0)) {
          item.removed = true;
          if (typeof item.cancelDrag === 'function') item.cancelDrag();
          item.el.remove();
          void immediate;
        }
        state.toolWindows.clear();
        draw();
      };

      const markWindow = (item, status) => {
        if (!item || item.removed || item.state === status) return;
        item.state = status;
        item.el.dataset.swhState = status;
        const label = item.el.querySelector('[data-swh-status]');
        if (label) label.textContent = HACK_STATUS_TEXT[status] || HACK_STATUS_TEXT.done;
        if (status !== 'error') item.el.classList.remove('is-error');
      };

      const bindDrag = (el, onTap) => {
        let drag = null;
        const applyMove = () => {
          if (!drag) return;
          drag.raf = 0;
          // Only a compositor-only transform is written per frame; layout is
          // read once at drag start, so a busy chat/terminal stream cannot
          // force a synchronous reflow on every pointer move.
          el.style.transform = `translate3d(${drag.tx}px, ${drag.ty}px, 0)`;
        };
        const onGlobalUp = (event) => {
          if (drag && event.pointerId === drag.id) finish(false);
        };
        const onGlobalCancel = (event) => {
          if (drag && event.pointerId === drag.id) finish(false);
        };
        const onGlobalBlur = () => {
          if (drag) finish(false);
        };
        const detachGlobal = () => {
          window.removeEventListener('pointerup', onGlobalUp);
          window.removeEventListener('pointercancel', onGlobalCancel);
          window.removeEventListener('blur', onGlobalBlur);
        };
        const start = (event) => {
          if (drag) return;
          if (event.button !== 0) return;
          if (event.target && event.target.closest && event.target.closest('[data-swh-close]')) return;
          const rect = el.getBoundingClientRect();
          const rootRect = state.root
            ? state.root.getBoundingClientRect()
            : { width: window.innerWidth, height: window.innerHeight };
          const maxLeft = Math.max(0, rootRect.width - rect.width);
          const maxTop = Math.max(0, rootRect.height - rect.height);
          drag = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            left: Math.min(Math.max(0, rect.left), maxLeft),
            top: Math.min(Math.max(0, rect.top), maxTop),
            maxLeft,
            maxTop,
            tx: 0,
            ty: 0,
            moved: 0,
            raf: 0,
            captureEl: el,
          };
          // Small windows are pointer-transparent except for their header, so
          // capture the pointer on the header (the actual hit target) to keep
          // receiving move/up events while dragging outside of it.
          const handle = event.target && typeof event.target.closest === 'function'
            ? event.target.closest('[data-swh-handle]')
            : null;
          if (handle) drag.captureEl = handle;
          state.activeDrags += 1;
          window.addEventListener('pointerup', onGlobalUp);
          window.addEventListener('pointercancel', onGlobalCancel);
          window.addEventListener('blur', onGlobalBlur);
          el.style.transition = 'none';
          el.style.left = `${drag.left}px`;
          el.style.top = `${drag.top}px`;
          el.style.transform = 'translate3d(0, 0, 0)';
          el.style.willChange = 'transform';
          el.classList.add('is-dragging');
          try { drag.captureEl.setPointerCapture(event.pointerId); } catch (error) { /* noop */ }
        };
        const move = (event) => {
          if (!drag || event.pointerId !== drag.id) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
          drag.tx = Math.min(Math.max(0, drag.left + dx), drag.maxLeft) - drag.left;
          drag.ty = Math.min(Math.max(0, drag.top + dy), drag.maxTop) - drag.top;
          if (!drag.raf) drag.raf = window.requestAnimationFrame(applyMove);
        };
        const finish = (allowTap) => {
          if (!drag) return;
          const moved = drag.moved;
          const pointerId = drag.id;
          const captureEl = drag.captureEl || el;
          if (drag.raf) window.cancelAnimationFrame(drag.raf);
          el.style.left = `${drag.left + drag.tx}px`;
          el.style.top = `${drag.top + drag.ty}px`;
          el.style.transform = 'translate3d(0, 0, 0)';
          el.style.willChange = '';
          el.classList.remove('is-dragging');
          el.style.transition = '';
          drag = null;
          state.activeDrags = Math.max(0, state.activeDrags - 1);
          detachGlobal();
          try { captureEl.releasePointerCapture(pointerId); } catch (error) { /* noop */ }
          if (allowTap && moved < 4 && typeof onTap === 'function') onTap();
        };
        const cancelDrag = () => {
          if (!drag) return;
          if (drag.raf) window.cancelAnimationFrame(drag.raf);
          const captureEl = drag.captureEl || el;
          const pointerId = drag.id;
          drag = null;
          state.activeDrags = Math.max(0, state.activeDrags - 1);
          detachGlobal();
          try { captureEl.releasePointerCapture(pointerId); } catch (error) { /* noop */ }
          el.classList.remove('is-dragging');
          el.style.willChange = '';
          el.style.transition = '';
        };
        el.addEventListener('dragstart', (event) => event.preventDefault());
        el.addEventListener('pointerdown', start);
        el.addEventListener('pointermove', move, { passive: true });
        el.addEventListener('pointerup', () => finish(true));
        el.addEventListener('pointercancel', () => finish(false));
        return cancelDrag;
      };

      const spawnWindow = (options = {}) => {
        if (!state.root || !state.visible || state.asking || state.activeDrags > 0 || document.hidden) return null;
        const status = options.status === 'running' ? 'running' : 'done';
        const maxWindows = Math.max(1, state.maxWindows);
        if (status === 'running') {
          const running = state.windows.filter((entry) => entry.state === 'running');
          if (running.length >= HACK_RUNNING_MAX) markWindow(running[0], 'done');
        }
        while (state.windows.length && state.windows.length >= maxWindows) removeWindow(state.windows[0], true);

        const slot = HACK_SLOT_POSITIONS[state.spawnSeq % HACK_SLOT_POSITIONS.length];
        state.spawnSeq += 1;
        const title = HACK_WINDOW_TITLES[state.titleIndex % HACK_WINDOW_TITLES.length];
        state.titleIndex += 1;

        const el = document.createElement('div');
        el.className = 'swh-window';
        el.dataset.swhState = status;
        el.setAttribute('aria-hidden', 'true');
        el.innerHTML =
          '<div class="swh-window-head" data-swh-handle><span class="swh-window-title"></span>' +
          '<span class="swh-window-status" data-swh-status></span>' +
          '<button class="swh-window-close" type="button" data-swh-close aria-label="关闭" title="关闭" tabindex="-1">×</button></div>' +
          '<div class="swh-window-body"><img class="swh-window-logo" alt="" draggable="false"></div>';
        el.querySelector('.swh-window-title').textContent = title;
        el.querySelector('[data-swh-status]').textContent = HACK_STATUS_TEXT[status];
        const logo = el.querySelector('.swh-window-logo');
        logo.src = HACK_ASSET_SMALL;

        state.root.appendChild(el);
        const rootWidth = state.root.clientWidth || window.innerWidth;
        const rootHeight = state.root.clientHeight || window.innerHeight;
        const width = el.offsetWidth || 300;
        const height = el.offsetHeight || 96;
        const jitterX = (Math.random() - 0.5) * 3;
        const jitterY = (Math.random() - 0.5) * 3;
        const left = hackClamp((slot[0] / 100) * rootWidth + jitterX, 4, Math.max(4, rootWidth - width - 4));
        const top = hackClamp((slot[1] / 100) * rootHeight + jitterY, 4, Math.max(4, rootHeight - height - 4));
        el.style.left = `${Math.round(left)}px`;
        el.style.top = `${Math.round(top)}px`;

        const item = { el, state: status, callId: options.callId || null, removed: false };
        state.windows.push(item);
        item.cancelDrag = bindDrag(el, () => {
          if (item.state !== 'running') removeWindow(item);
        });
        const closeButton = el.querySelector('[data-swh-close]');
        if (closeButton) {
          closeButton.addEventListener('click', (event) => {
            event.stopPropagation();
            removeWindow(item);
          });
        }
        window.requestAnimationFrame(() => {
          if (!item.removed) el.classList.add('is-in');
        });
        later(() => {
          if (!item.removed) el.classList.add('is-live');
        }, 600);
        draw();
        return item;
      };

      const toolStarted = (callId, name) => {
        if (!callId) {
          // No call id to pair a result with: show a short-lived running
          // window that settles itself instead of staying "running" forever.
          const fallback = spawnWindow({ status: 'running', callId: null });
          if (fallback) later(() => markWindow(fallback, 'done'), 1400);
          return fallback;
        }
        const existing = state.toolWindows.get(callId);
        if (existing && !existing.removed) {
          markWindow(existing, 'running');
          return existing;
        }
        const item = spawnWindow({ status: 'running', callId });
        if (item) state.toolWindows.set(callId, item);
        return item;
      };

      const toolFinished = (callId, failed) => {
        if (!callId) return;
        const item = state.toolWindows.get(callId);
        if (!item) return;
        markWindow(item, failed ? 'error' : 'done');
        state.toolWindows.delete(callId);
      };

      const settleRunning = (failed = false) => {
        for (const item of state.windows) {
          if (item.state === 'running') markWindow(item, failed ? 'error' : 'done');
        }
        state.toolWindows.clear();
      };

      const burst = (count) => {
        if (!state.root || !state.visible || state.asking || state.activeDrags > 0 || document.hidden) return;
        const now = Date.now();
        if (now - state.lastBurst < 900) return;
        state.lastBurst = now;
        const amount = hackClamp(Number(count) || 1, 1, 2);
        for (let index = 0; index < amount; index += 1) {
          const id = window.setTimeout(() => {
            state.pendingSpawns.delete(id);
            spawnWindow({ status: 'done' });
          }, index * 180);
          state.pendingSpawns.add(id);
        }
      };

      const startLineTimer = () => {
        if (state.lineTimer !== 0) return;
        state.lineTimer = window.setInterval(() => {
          if (state.root && state.visible) draw();
        }, 1000);
      };

      const stopLineTimer = () => {
        if (state.lineTimer !== 0) {
          window.clearInterval(state.lineTimer);
          state.lineTimer = 0;
        }
      };

      const mount = () => {
        if (state.mounted || !document.body) return;
        const root = document.createElement('div');
        root.className = 'swh-root';
        root.dataset.swHack = '';
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML =
          '<div class="swh-main">' +
          '<div class="swh-main-head"><span class="swh-main-title">银狼工作中</span>' +
          '<span class="swh-main-flag">SW // HACK</span></div>' +
          '<div class="swh-main-stage"><img class="swh-main-logo" alt="" draggable="false">' +
          '<div class="swh-main-core"><div class="swh-main-ask" data-swh-ask hidden>问你点事，回答我就行</div>' +
          '<div class="swh-main-caption">工作时间</div>' +
          '<div class="swh-main-clock"><span data-swh-time>00:00</span></div>' +
          '<div class="swh-main-runner-track"><i class="swh-main-runner"></i></div></div></div>' +
          '<div class="swh-main-activity"><span class="swh-act-tag" data-swh-tag hidden></span>' +
          '<span class="swh-act-text" data-swh-activity>银狼骇入中...</span></div></div>';
        root.querySelector('.swh-main-logo').src = HACK_ASSET_MAIN;
        document.body.appendChild(root);

        state.root = root;
        state.main = root.querySelector('.swh-main');
        if (state.main) state.cancelMainDrag = bindDrag(state.main);
        state.timeValue = root.querySelector('[data-swh-time]');
        state.askEl = root.querySelector('[data-swh-ask]');
        state.activityTag = root.querySelector('[data-swh-tag]');
        state.activityText = root.querySelector('[data-swh-activity]');
        state.activityText.textContent = state.activity.text;
        state.mounted = true;
        draw();
        root.classList.toggle('is-ready', state.visible);
        window.requestAnimationFrame(() => {
          if (state.root === root) root.classList.add('is-in');
        });
        if (state.visible) startLineTimer();
      };

      const resetMainPosition = () => {
        if (!state.main) return;
        state.main.style.left = '';
        state.main.style.top = '';
        state.main.style.transform = '';
        state.main.style.transition = '';
        state.main.classList.remove('is-dragging');
      };

      const setVisible = (visible) => {
        const next = Boolean(visible);
        if (next === state.visible) {
          if (state.root) state.root.classList.toggle('is-ready', next);
          return;
        }
        state.visible = next;
        // Every time the panel enters or leaves the working state, forget any
        // manual drag so it parks off-desktop while idle and snaps to center
        // when work starts.
        resetMainPosition();
        if (next) {
          state.startedAt = Date.now();
          startLineTimer();
          if (state.root) state.root.classList.add('is-ready');
        } else {
          state.startedAt = 0;
          state.thinking = '';
          stopLineTimer();
          clearWindows(true);
          if (state.root) state.root.classList.remove('is-ready');
        }
        draw();
      };

      const unmount = () => {
        if (!state.mounted) return;
        state.mounted = false;
        stopLineTimer();
        if (typeof state.cancelMainDrag === 'function') state.cancelMainDrag();
        state.cancelMainDrag = null;
        if (activityTimer !== 0) {
          window.clearTimeout(activityTimer);
          activityTimer = 0;
        }
        cancelPendingSpawns();
        for (const id of state.timers) window.clearTimeout(id);
        state.timers.clear();
        clearWindows(true);
        if (state.root && state.root.parentNode) state.root.parentNode.removeChild(state.root);
        state.root = null;
        state.main = null;
        state.askEl = null;
        state.timeValue = null;
        state.activityTag = null;
        state.activityText = null;
        state.activeDrags = 0;
      };

      const setAsking = (asking) => {
        const next = Boolean(asking);
        if (next === state.asking) return;
        state.asking = next;
        if (next) clearWindows(true);
        draw();
      };

      const setMaxWindows = (value) => {
        state.maxWindows = clampNumber(value, HACK_MAX_MIN, HACK_MAX_LIMIT, HACK_MAX_DEFAULT);
        enforceLimit();
      };

      const enforceLimit = () => {
        while (state.windows.length > state.maxWindows) removeWindow(state.windows[0], true);
        draw();
      };

      return {
        mount,
        unmount,
        burst,
        spawnWindow,
        toolStarted,
        toolFinished,
        settleRunning,
        clearWindows,
        setVisible,
        setActivity,
        appendThinking,
        resetThinking,
        setAsking,
        setMaxWindows,
        enforceLimit,
      };
    }

    function installHackOverlay(ctx) {
      const overlay = createHackOverlay();
      let active = false;
      let currentSessionId = null;
      let disposed = false;
      let unsubscribeEvents = null;
      let listUnsub = null;
      let statusUnsub = null;
      let retryTimer = 0;
      let retryAttempts = 0;
      let lastSeq = -1;
      let boundSessionId = null;
      let askingByEvent = false;

      window.addEventListener(SKIN_SETTING_EVENT, onSettingChange);
      window.addEventListener(SKIN_COMMAND_EVENT, onCommand);

      const sessionsService = () => {
        try {
          if (ctx.sessions) return ctx.sessions;
          return typeof ctx.get === 'function' ? ctx.get('sessions') || null : null;
        } catch (error) {
          noteError('sessions service unavailable', error);
          return null;
        }
      };

      const uiSessionService = () => {
        try {
          const lookup = typeof ctx.get === 'function' ? ctx.get('uiSession') : null;
          if (lookup) return lookup;
        } catch (error) {
          noteError('uiSession lookup failed', error);
        }
        try {
          return ctx.uiSession || null;
        } catch (error) {
          return null;
        }
      };

      // DSH 0.4 exposes the status table as the `uiSession:sessionStatus`
      // service (read as ctx.uiSession.sessionStatus); older DSH versions put
      // it directly on uiSession. Try every shape without requiring injection
      // of a service that older hosts do not provide.
      const sessionStatusStore = () => {
        const names = ['uiSession:sessionStatus', 'uiSession.sessionStatus'];
        for (const name of names) {
          try {
            const direct = typeof ctx.get === 'function' ? ctx.get(name) : null;
            if (direct) return direct;
          } catch (error) {
            /* service is optional on older hosts */
          }
        }
        try {
          const service = uiSessionService();
          if (service && service.sessionStatus) return service.sessionStatus;
        } catch (error) {
          /* not injected on this host */
        }
        try {
          const nested = ctx.uiSession && ctx.uiSession.sessionStatus;
          if (nested) return nested;
        } catch (error) {
          /* uiSession.sessionStatus is not injected in this DSH version */
        }
        return null;
      };

      const askingState = (sessionId) => {
        if (!sessionId) return { known: false, asking: false };
        try {
          const store = sessionStatusStore();
          const snapshot = store && typeof store.getSnapshot === 'function' ? store.getSnapshot() : null;
          const row = snapshot && typeof snapshot.get === 'function' ? snapshot.get(sessionId) : null;
          if (!row) return { known: false, asking: false };
          const pending = row && row.pendingInteraction;
          if (!pending) return { known: true, asking: false };
          const asking = pending.kind === 'question' || pending.kind === 'plan-review' || pending.kind === undefined;
          return { known: true, asking };
        } catch (error) {
          noteError('hack overlay question state failed', error);
          return { known: false, asking: false };
        }
      };

      const listStore = () => {
        try {
          const service = sessionsService();
          return service && service.list ? service.list : null;
        } catch (error) {
          noteError('hack overlay session list unavailable', error);
          return null;
        }
      };

      const isRunning = (sessionId) => {
        if (!sessionId) return false;
        try {
          const store = listStore();
          const snapshot = store && typeof store.getSnapshot === 'function' ? store.getSnapshot() : null;
          const row = snapshot && snapshot.byId ? snapshot.byId[sessionId] : null;
          return Boolean(row && row.running);
        } catch (error) {
          noteError('hack overlay running state failed', error);
          return false;
        }
      };

      const syncVisibility = () => {
        if (!active) return;
        const status = askingState(boundSessionId);
        // The live status table is authoritative when it knows this session;
        // the event flag only covers hosts without that table or before the
        // first status row arrives.
        const asking = status.known ? status.asking : askingByEvent;
        overlay.setAsking(asking);
        overlay.setVisible(asking || isRunning(boundSessionId));
      };

      const COMMAND_TOOLS = /^(bash|shell|terminal|pwsh|powershell|cmd|exec|run_command|command)/i;
      const PLUGIN_TOOLS = /^(mcp|plugin|skill)/i;

      const summarizeArgs = (args) => {
        if (!args) return '';
        if (typeof args === 'string') {
          const trimmed = args.trim();
          if (trimmed.startsWith('{')) {
            try {
              const parsed = JSON.parse(trimmed);
              if (parsed && typeof parsed === 'object') return summarizeArgs(parsed);
            } catch (error) {
              /* not valid JSON: show the raw text */
            }
          }
          return args;
        }
        if (typeof args === 'object') {
          const pick =
            args.command || args.cmd || args.path || args.file_path || args.query ||
            args.pattern || args.url || args.name;
          if (typeof pick === 'string' && pick) return pick;
          try {
            return JSON.stringify(args);
          } catch (error) {
            return '';
          }
        }
        return String(args);
      };

      const showTool = (data) => {
        const name = String(data.name || data.toolName || data.tool || 'tool');
        const argsText = hackTruncate(summarizeArgs(data.arguments || data.args || data.input), 48);
        const detail = `${name}${argsText ? ` · ${argsText}` : ''}`;
        if (COMMAND_TOOLS.test(name)) overlay.setActivity('command', '命令', detail);
        else if (PLUGIN_TOOLS.test(name)) overlay.setActivity('plugin', '插件', detail);
        else overlay.setActivity('tool', '工具', detail);
        overlay.resetThinking();
      };

      const consume = (snapshot) => {
        if (!snapshot || !Array.isArray(snapshot.entries)) return;
        const entries = snapshot.entries;
        // Transcripts grow without bound; walking them from the tail keeps the
        // per-event cost O(new) instead of O(total) during streaming.
        const fresh = [];
        for (let index = entries.length - 1; index >= 0; index -= 1) {
          const entry = entries[index];
          const event = entry && entry.event;
          if (!event || typeof event.seq !== 'number') continue;
          if (event.seq <= lastSeq) break;
          fresh.push(entry);
        }
        for (let index = fresh.length - 1; index >= 0; index -= 1) {
          const entry = fresh[index];
          const event = entry.event;
          lastSeq = event.seq;
          const data = event.data || {};
          if (entry.type === 'transient') {
            const chunk = data.chunk || {};
            const chunkType = String(chunk.type || '');
            const text = typeof chunk.text === 'string' ? chunk.text : typeof chunk.delta === 'string' ? chunk.delta : '';
            if (chunkType.indexOf('reason') >= 0 || chunkType.indexOf('think') >= 0) {
              if (text) {
                overlay.appendThinking(text);
                overlay.burst(1);
              }
            }
            continue;
          }
          if (event.type === 'tool/call') {
            const name = String(data.name || data.toolName || data.tool || 'tool');
            const callId = typeof data.callId === 'string' ? data.callId : '';
            showTool(data);
            overlay.toolStarted(callId, name);
            if (/ask_user_question|user_question|request_user_input/i.test(name)) {
              askingByEvent = true;
              syncVisibility();
            }
          } else if (event.type === 'assistant/message') {
            overlay.resetThinking();
            overlay.burst(1);
          } else if (event.type === 'turn/start' || event.type === 'turn-start') {
            askingByEvent = false;
            overlay.settleRunning(false);
            overlay.setActivity('think', '思考', '骇入开始');
            overlay.burst(2);
          } else if (event.type === 'tool/result') {
            const message = data.message && typeof data.message === 'object' ? data.message : {};
            const callId =
              typeof message.toolCallId === 'string'
                ? message.toolCallId
                : typeof data.callId === 'string'
                  ? data.callId
                  : data.source && typeof data.source.callId === 'string'
                    ? data.source.callId
                    : '';
            const failed = data.error !== undefined || message.isError === true;
            overlay.toolFinished(callId, failed);
            if (askingByEvent) {
              askingByEvent = false;
              syncVisibility();
            }
          } else if (event.type === 'turn/end' || event.type === 'turn-end') {
            overlay.settleRunning(false);
            if (askingByEvent) {
              askingByEvent = false;
            }
          } else if (event.type === 'user/message') {
            if (askingByEvent) {
              askingByEvent = false;
              syncVisibility();
            }
          }
        }
      };

      const unbind = () => {
        window.clearTimeout(retryTimer);
        retryTimer = 0;
        retryAttempts = 0;
        if (typeof unsubscribeEvents === 'function') {
          try {
            unsubscribeEvents();
          } catch (error) {
            noteError('hack overlay unsubscribe failed', error);
          }
        }
        unsubscribeEvents = null;
        if (typeof listUnsub === 'function') {
          try {
            listUnsub();
          } catch (error) {
            noteError('hack overlay session list unsubscribe failed', error);
          }
        }
        listUnsub = null;
        if (typeof statusUnsub === 'function') {
          try {
            statusUnsub();
          } catch (error) {
            noteError('hack overlay question unsubscribe failed', error);
          }
        }
        statusUnsub = null;
        boundSessionId = null;
        askingByEvent = false;
        overlay.setAsking(false);
        overlay.setVisible(false);
        overlay.resetThinking();
        overlay.setActivity('', '', HACK_IDLE_LINE);
      };

      const bind = (sessionId) => {
        if (disposed || !active || !sessionId || sessionId === boundSessionId) return;
        unbind();
        const service = sessionsService();
        const binding = service && typeof service.binding === 'function' ? service.binding(sessionId) : null;
        if (!binding || !binding.eventSource) {
          // The conversation header can mount a beat before the shell retains
          // the Session; retry a bounded number of times instead of polling forever.
          overlay.setVisible(false);
          retryAttempts += 1;
          if (retryAttempts <= 20) {
            retryTimer = window.setTimeout(() => bind(sessionId), 700);
          } else {
            noteError('hack overlay could not bind to the conversation session');
          }
          return;
        }
        retryAttempts = 0;
        boundSessionId = sessionId;
        const snapshot = binding.eventSource.getSnapshot();
        // Mark existing history as already seen: binding to a running or
        // finished conversation must not replay old tool calls as new windows
        // or resurrect a stale ask_user_question flag.
        lastSeq = -1;
        if (snapshot && Array.isArray(snapshot.entries)) {
          for (let index = snapshot.entries.length - 1; index >= 0; index -= 1) {
            const seq = snapshot.entries[index] && snapshot.entries[index].event && snapshot.entries[index].event.seq;
            if (typeof seq === 'number') {
              lastSeq = seq;
              break;
            }
          }
        }
        unsubscribeEvents = binding.eventSource.subscribe(() => {
          syncVisibility();
          consume(binding.eventSource.getSnapshot());
          syncVisibility();
        });
        const store = listStore();
        if (store && typeof store.subscribe === 'function') {
          listUnsub = store.subscribe(syncVisibility);
        }
        const statusStore = sessionStatusStore();
        if (statusStore && typeof statusStore.subscribe === 'function') {
          statusUnsub = statusStore.subscribe(syncVisibility);
        }
        syncVisibility();
      };

      const enable = () => {
        if (disposed || active) return;
        active = true;
        overlay.setMaxWindows(readHackMaxWindows());
        overlay.mount();
        debug.hack = { mounted: true, windows: 0 };
        if (currentSessionId) bind(currentSessionId);
      };

      const disable = () => {
        if (!active) return;
        active = false;
        unbind();
        overlay.unmount();
        delete debug.hack;
      };

      function onSettingChange(event) {
        const detail = event && event.detail;
        const settings = detail && detail.settings ? detail.settings : readSkinSettings();
        overlay.setMaxWindows(settings.hackMaxWindows);
        if (settings.hackEnabled) enable();
        else disable();
      }

      function onCommand(event) {
        const detail = event && event.detail;
        if (detail && detail.command === 'hack-clear') overlay.clearWindows(true);
      }

      let bridgeDispose = null;
      const HackBridge = (props) => {
        const sessionId = props && props.sessionId;
        React.useEffect(() => {
          currentSessionId = sessionId || null;
          if (active && currentSessionId) bind(currentSessionId);
          return () => {
            if (currentSessionId === sessionId) currentSessionId = null;
            if (boundSessionId === sessionId || retryTimer !== 0) unbind();
          };
        }, [sessionId]);
        return null;
      };

      if (ctx.slots && typeof ctx.slots.inject === 'function') {
        try {
          bridgeDispose = ctx.slots.inject('conversation.session.header.utilities', () =>
            ctx.slots.register(
              {
                name: 'conversation.session.header.utilities',
                id: 'silver-wolf-hack-bridge',
                order: 900,
              },
              HackBridge,
            ),
          );
        } catch (error) {
          noteError('hack overlay session bridge registration failed', error);
        }
      }

      if (readSkinSettings().hackEnabled) enable();

      return () => {
        disposed = true;
        disable();
        try {
          if (typeof bridgeDispose === 'function') bridgeDispose();
        } catch (error) {
          console.error('[silver-wolf] hack bridge cleanup failed', error);
        }
        window.removeEventListener(SKIN_SETTING_EVENT, onSettingChange);
        window.removeEventListener(SKIN_COMMAND_EVENT, onCommand);
        overlay.unmount();
        delete debug.hack;
      };
    }

    function apply(ctx) {
      let disposed = false;
      let bootCleanup = null;
      let skinStyles = null;
      let visualsRequested = false;
      let visualsStarted = false;
      let hub = null;
      let removeManagerStyle = null;
      let disposeManagerSection = null;
      const visualCleanups = [];

      try {
        removeManagerStyle = installManagerStyle();
      } catch (error) {
        noteError('manager stylesheet injection failed', error);
      }
      try {
        disposeManagerSection = installManagerSection(ctx);
      } catch (error) {
        noteError('manager settings section registration failed', error);
      }

      const disposeManager = () => {
        try {
          if (typeof disposeManagerSection === 'function') disposeManagerSection();
        } catch (error) {
          console.error('[silver-wolf] manager section cleanup failed', error);
        }
        try {
          if (typeof removeManagerStyle === 'function') removeManagerStyle();
        } catch (error) {
          console.error('[silver-wolf] manager stylesheet cleanup failed', error);
        }
        disposeManagerSection = null;
        removeManagerStyle = null;
      };

      const removeBootGuard = () => {
        if (bootCleanup !== null) {
          try {
            bootCleanup();
          } catch {
            /* already gone */
          }
          bootCleanup = null;
        }
      };

      const startVisuals = () => {
        if (disposed || !visualsRequested || visualsStarted) return;
        if (document.body.hasAttribute(ATTR)) return;
        document.querySelectorAll('[data-sw-debug]').forEach((node) => node.remove());
        applyBodyAppearance(readSkinSettings());
        document.body.setAttribute(ATTR, '');
        document.body.dataset.swTheme = 'dark';
        hub = createDomHub();
        for (const install of [
          installForcedDarkTheme,
          () => installWindowsCaptionStyle(hub),
          () => installWallpaper(hub),
          () => installAvatarPins(hub),
          () => installComposerAddOffset(hub),
          () => installFlicker(hub),
          () => installHackOverlay(ctx),
        ]) {
          try {
            visualCleanups.push(install());
          } catch (error) {
            noteError(`${install.name || 'installer'} failed`, error);
          }
        }
        const onSettings = (event) => {
          const detail = event && event.detail;
          const next = detail && detail.settings ? normalizeSkinSettings(detail.settings) : readSkinSettings();
          applyBodyAppearance(next);
        };
        window.addEventListener(SKIN_SETTING_EVENT, onSettings);
        visualCleanups.push(() => window.removeEventListener(SKIN_SETTING_EVENT, onSettings));
        visualsStarted = true;
        removeBootGuard();
        document.documentElement.dataset.dshSilverWolfActive = VERSION;
      };

      const teardownVisuals = () => {
        visualsRequested = false;
        if (visualsStarted) {
          visualsStarted = false;
          for (const cleanup of visualCleanups.splice(0).reverse()) {
            try {
              cleanup();
            } catch (error) {
              console.error('[silver-wolf] cleanup failed', error);
            }
          }
          if (hub !== null) {
            try {
              hub.cleanup();
            } catch (error) {
              console.error('[silver-wolf] DOM hub cleanup failed', error);
            }
            hub = null;
          }
        }
        if (skinStyles !== null) {
          try {
            skinStyles();
          } catch (error) {
            console.error('[silver-wolf] stylesheet cleanup failed', error);
          }
          skinStyles = null;
        }
        if (document.body && document.body.hasAttribute(ATTR)) {
          document.body.removeAttribute(ATTR);
          delete document.body.dataset.swTheme;
          document.body.removeAttribute('data-sw-accent');
          document.body.removeAttribute('data-sw-motion');
          document.body.style.removeProperty('--sw-wallpaper-opacity');
          document.body.style.removeProperty('--sw-wallpaper-top');
          delete document.documentElement.dataset.dshSilverWolfActive;
        }
        removeBootGuard();
      };

      const beginSkin = () => {
        if (disposed || visualsRequested) return;
        visualsRequested = true;
        if (bootCleanup === null) bootCleanup = installBootGuard();
        try {
          skinStyles = installStylesheet(startVisuals, () => {
            visualsRequested = false;
            removeBootGuard();
          });
        } catch (error) {
          noteError('stylesheet injection failed', error);
          removeBootGuard();
        }
      };

      // The Host persists the authoritative selection (which bundle is enabled
      // and whether the bundled skin is showing). localStorage is only an
      // optimistic cache so the first paint can avoid a white flash.
      const cachedActive = readActiveSkin();
      if (cachedActive === SKIN_ID) bootCleanup = installBootGuard();

      ctx.effect(() => {
        return () => {
          disposed = true;
          teardownVisuals();
          disposeManager();
          delete window.__DSH_SILVER_WOLF__;
        };
      }, 'ui-skin-silver-wolf: stylesheet, ornament, avatar frame, flicker and settings');

      managerRequest('list', {}, 10000)
        .then((response) => {
          if (disposed) return;
          const active =
            typeof response.active === 'string' && response.active.length > 0
              ? response.active
              : cachedActive;
          writeActiveSkin(active);
          if (active === SKIN_ID) beginSkin();
          else removeBootGuard();
        })
        .catch((error) => {
          if (disposed) return;
          noteError('could not read the active skin from the host', error);
          // Host unreachable/manager unavailable: honour the cached choice so
          // the skin still works rather than silently disappearing.
          if (cachedActive === SKIN_ID) beginSkin();
          else removeBootGuard();
        });
    }

    exports.inject = ['slots', 'uiWorkspace', 'sessions', 'uiSession', 'uiSession:sessionStatus'];
    exports.apply = apply;
    return module.exports;
  },
});
