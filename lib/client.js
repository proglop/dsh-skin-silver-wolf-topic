window.__ModuleLoader__.load({
  id: 'dsh-skin-silver-wolf-topic',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const VERSION = '2.0.3';
    const ATTR = 'data-dsh-silver-wolf';
    const DARK_THEME_ATTR = 'data-ds-dark-theme';
    const CSS_URL = new URL(`skin-assets/silver-wolf/skin.css?v=${VERSION}`, document.baseURI).href;
    const ASSET_BASE = new URL('skin-assets/silver-wolf/', document.baseURI).href;
    const MANAGER_ACTIVE_KEY = 'dsh.skin-manager.active.v1';
    const MANAGER_API_BASE = new URL('api/skin-manager/', document.baseURI).href;
    const MANAGER_SECTION_ID = 'skins';
    const OFFICIAL_ID = 'official';
    const BOOT_GUARD_ID = 'sw-boot-guard';

    const debug = {
      version: VERSION,
      cssUrl: CSS_URL,
      css: 'loading',
      wallpaper: false,
      wallpaperImage: 'loading',
      customization: false,
      flickerTargets: 0,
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
      console.error(`[silver-wolf] ${text}`);
    }

    function readActiveSkin() {
      try {
        return window.localStorage.getItem(MANAGER_ACTIVE_KEY) || 'silver-wolf';
      } catch {
        return 'silver-wolf';
      }
    }

    function writeActiveSkin(id) {
      try {
        window.localStorage.setItem(MANAGER_ACTIVE_KEY, id);
      } catch {
        /* localStorage may be disabled; the page still switches for this load. */
      }
    }

    const SKIN_SETTINGS_KEY = 'dsh.skin-settings.v1';
    const HACK_MAX_DEFAULT = 18;
    const HACK_MAX_LIMIT = 40;
    const HACK_MAX_MIN = 1;

    function readSkinSettings() {
      try {
        const raw = window.localStorage.getItem(SKIN_SETTINGS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    function readHackMaxWindows() {
      const settings = readSkinSettings();
      const skin = settings && settings['silver-wolf'];
      const value = skin && typeof skin === 'object' ? Number(skin.hackMaxWindows) : NaN;
      if (!Number.isFinite(value)) return HACK_MAX_DEFAULT;
      return Math.min(HACK_MAX_LIMIT, Math.max(HACK_MAX_MIN, Math.round(value)));
    }

    function writeHackMaxWindows(value) {
      const next = Math.min(HACK_MAX_LIMIT, Math.max(HACK_MAX_MIN, Math.round(Number(value) || HACK_MAX_DEFAULT)));
      try {
        const settings = readSkinSettings();
        const skin = settings['silver-wolf'] && typeof settings['silver-wolf'] === 'object' ? settings['silver-wolf'] : {};
        settings['silver-wolf'] = { ...skin, hackMaxWindows: next };
        window.localStorage.setItem(SKIN_SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        /* localStorage may be disabled; keep the current page state. */
      }
      try {
        window.dispatchEvent(new CustomEvent('dsh:skin-setting-change', {
          detail: { skinId: 'silver-wolf', key: 'hackMaxWindows', value: next },
        }));
      } catch {
        /* noop */
      }
      return next;
    }

    async function managerRequest(path, options = {}) {
      const response = await fetch(new URL(path.replace(/^\//, ''), MANAGER_API_BASE), {
        cache: 'no-store',
        credentials: 'same-origin',
        ...options,
        headers: {
          ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(options.headers || {}),
        },
      });
      let data = null;
      try {
        data = await response.json();
      } catch {
        /* The error below is more useful than a JSON parse failure. */
      }
      if (!response.ok) {
        throw new Error((data && data.error) || `皮肤管理请求失败（HTTP ${response.status}）`);
      }
      return data;
    }

    /**
     * Inject the real stylesheet as a same-origin <link>. The skin body attr is
     * deliberately set only after load, so a failed request leaves the official
     * UI intact instead of applying half a visual language.
     */
    function installStylesheet(onReady) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CSS_URL;
      link.dataset.dshSilverWolfCss = '';
      let settled = false;
      let timeout = 0;

      const finish = (ok) => {
        if (settled) return;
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
        }
      };

      link.addEventListener('load', () => finish(true), { once: true });
      link.addEventListener('error', () => finish(false), { once: true });
      document.head.appendChild(link);

      timeout = window.setTimeout(() => {
        if (!settled) {
          debug.css = 'timeout';
          document.documentElement.dataset.dshSilverWolfCss = 'timeout';
          noteError(`stylesheet load timed out for ${CSS_URL}`);
        }
      }, 10000);

      return () => {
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
     * the user picks the light appearance. Several third-party plugins (notably
     * dsh-context) key their entire palette off that attribute, so the skin must
     * keep it present while active, even though the main UI already uses the
     * skin's own dark tokens.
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

    function installWindowsCaptionStyle() {
      // Windows' 应用/编辑 caption menu lives in a preload-created open shadow
      // root, so page CSS cannot square its buttons. Inject a small override
      // into that shadow root; colors still inherit the skinned DSH tokens.
      let style = null;
      const attach = () => {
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
          'button:focus-visible { outline: 2px solid var(--sw-pink-500) !important; outline-offset: -2px !important; }',
        ].join('\n');
        shadow.appendChild(style);
        return true;
      };
      attach();
      const observer = new MutationObserver(attach);
      if (document.body) observer.observe(document.body, { childList: true, subtree: true });
      const timer = setInterval(attach, 1500);
      return () => {
        observer.disconnect();
        clearInterval(timer);
        if (style) style.remove();
      };
    }

    function installWallpaper() {
      const frame = document.createElement('div');
      frame.className = 'sw-wallpaper-frame';
      frame.dataset.swWallpaper = '';
      frame.setAttribute('aria-hidden', 'true');

      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      image.draggable = false;
      image.src = `${ASSET_BASE}assets/silver-wolf-chat.png?v=${VERSION}`;
      image.addEventListener('load', () => {
        debug.wallpaperImage = 'ready';
      });
      image.addEventListener('error', () => {
        debug.wallpaperImage = 'error';
        noteError(`wallpaper failed to load from ${image.src}`);
      });
      frame.appendChild(image);

      let raf = 0;
      const mount = () => {
        const host = document.querySelector('[data-conversation-content]');
        if (host === null) return;
        if (frame.parentElement !== host) host.prepend(frame);
        debug.wallpaper = true;
      };
      const schedule = () => {
        if (frame.isConnected || raf !== 0 || document.hidden) return;
        raf = idleQueue(() => {
          raf = 0;
          mount();
        }, 600);
      };

      const observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true });
      mount();

      return () => {
        observer.disconnect();
        idleCancel(raf);
        frame.remove();
        debug.wallpaper = false;
      };
    }

    function installAvatarPins() {
      const PIN = 'sw-avatar-pin';
      let timer = 0;
      const pins = new Set();
      const checked = new WeakSet();

      const eligible = (node) => {
        if (!(node instanceof HTMLElement)) return false;
        if (node.tagName === 'IMG') return false;
        if (!node.matches('[class*="_avatar"]')) return false;
        if (node.querySelector(`:scope > .${PIN}`) !== null) return false;
        const box = node.getBoundingClientRect();
        if (box.width < 16 || box.width > 36 || box.height < 16 || box.height > 36) return false;
        return node.closest('[class*="ET65mq_root"], [data-slot="sidebar.settings"], [role="dialog"]') !== null;
      };

      const scan = () => {
        if (document.hidden) return;
        for (const node of document.querySelectorAll('[class*="_avatar"]')) {
          if (checked.has(node)) continue;
          checked.add(node);
          if (!eligible(node)) continue;
          const pin = document.createElement('span');
          pin.className = PIN;
          pin.setAttribute('aria-hidden', 'true');
          node.appendChild(pin);
          pins.add(pin);
        }
      };

      const schedule = () => {
        if (timer !== 0) return;
        timer = idleQueue(() => {
          timer = 0;
          scan();
        }, 1200);
      };

      const observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true });
      scan();

      return () => {
        observer.disconnect();
        idleCancel(timer);
        for (const pin of pins) pin.remove();
        pins.clear();
      };
    }

    /**
     * Each button gets its own independent 5–60 s one-shot flash. Web Animations
     * gives true randomness; a CSS fallback exists for engines without it.
     * Reduced-motion clears every timer and animation.
     */
    function installFlicker() {
      const entries = new Map();
      let timer = 0;

      const clearEntry = (node) => {
        const entry = entries.get(node);
        if (entry === undefined) return;
        window.clearTimeout(entry.timer);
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

      const schedule = (node) => {
        const entry = entries.get(node);
        if (entry === undefined) return;
        window.clearTimeout(entry.timer);
        entry.timer = window.setTimeout(() => {
          if (!entries.has(node) || !node.isConnected) return;
          if (!reduceMotion.matches) flash(node);
          schedule(node);
        }, 5000 + Math.random() * 55000);
      };

      const flash = (node) => {
        const entry = entries.get(node);
        if (entry === undefined) return;
        if (typeof node.animate !== 'function') {
          const delay = 5000 + Math.random() * 55000;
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

      const ensure = (node) => {
        if (!(node instanceof HTMLElement)) return;
        if (entries.has(node)) return;
        if (!node.matches('button, [role="button"]')) return;
        if (node.closest('.sw-wallpaper-frame') !== null) return;
        if (node.getClientRects().length === 0) return;
        const entry = { timer: 0, animation: null };
        entries.set(node, entry);
        schedule(node);
      };

      const scan = () => {
        if (document.hidden) return;
        for (const node of document.querySelectorAll('button, [role="button"]')) ensure(node);
        debug.flickerTargets = entries.size;
      };

      const queueScan = () => {
        if (timer !== 0) return;
        timer = idleQueue(() => {
          timer = 0;
          scan();
        }, 1200);
      };

      const observer = new MutationObserver(queueScan);
      observer.observe(document.body, { childList: true, subtree: true });
      scan();

      const onMotionChange = () => {
        if (reduceMotion.matches) {
          for (const node of [...entries.keys()]) clearEntry(node);
          debug.flickerTargets = 0;
        } else {
          scan();
        }
      };
      reduceMotion.addEventListener('change', onMotionChange);

      return () => {
        observer.disconnect();
        reduceMotion.removeEventListener('change', onMotionChange);
        idleCancel(timer);
        for (const node of [...entries.keys()]) clearEntry(node);
        debug.flickerTargets = 0;
      };
    }

    /**
     * Move only the add-file affordance inside the resident composer. An inline
     * translation is used because the host's generated utility classes are
     * not stable across releases; the observer reapplies it after re-renders.
     */
    function installComposerAddOffset() {
      const SELECTOR =
        '[data-composer-card] button[class*="RlGAzG_add"], ' +
        '[data-composer-card] [class*="_tools"] > button:first-child';
      const owned = new Set();
      let timer = 0;

      const scan = () => {
        if (document.hidden) return;
        for (const button of document.querySelectorAll(SELECTOR)) {
          if (!(button instanceof HTMLElement)) continue;
          if (button.dataset.swAddOffset !== undefined) continue;
          button.style.setProperty('translate', '10px 0', 'important');
          button.dataset.swAddOffset = '';
          owned.add(button);
        }
      };

      const schedule = () => {
        if (timer !== 0) return;
        timer = idleQueue(() => {
          timer = 0;
          scan();
        }, 900);
      };

      const observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true });
      scan();

      return () => {
        observer.disconnect();
        idleCancel(timer);
        for (const button of owned) {
          if (button.dataset.swAddOffset !== undefined) {
            button.style.removeProperty('translate');
            delete button.dataset.swAddOffset;
          }
        }
        owned.clear();
      };
    }

    const MANAGER_STYLE = `
      .swm-root {
        --swm-bg: var(--dsw-alias-bg-layer-2, #161a22);
        --swm-bg-raised: var(--dsw-alias-bg-layer-1, #1d2230);
        --swm-border: var(--dsw-alias-border-l1, rgba(136, 158, 198, 0.28));
        --swm-text: var(--dsw-alias-label-primary, #e8edf7);
        --swm-muted: var(--dsw-alias-label-secondary, #9aa7bf);
        --swm-accent: var(--dsw-alias-brand-primary, #435cff);
        --swm-cyan: var(--dsw-alias-brand-primary, #5d79ff);
        --swm-radius: var(--dsw-radius-sm, 6px);
        --swm-radius-md: var(--dsw-radius-md, 8px);
        color: var(--swm-text);
        font-size: 13px;
        line-height: 1.55;
        padding: 2px 0 28px;
      }
      body[data-dsh-silver-wolf] .swm-root {
        --swm-accent: #ff4fa3;
        --swm-cyan: #62e6ff;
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
      .swm-btn:focus-visible { outline: 1px solid var(--swm-accent); outline-offset: 2px; }
      .swm-btn:disabled { opacity: .55; cursor: default; }
      .swm-btn--primary { border-color: var(--swm-accent); background: var(--swm-accent); color: var(--dsw-alias-label-primary-inverted, #fff); font-weight: 700; }
      .swm-btn--primary:hover:not(:disabled) { border-color: var(--swm-accent); color: var(--dsw-alias-label-primary-inverted, #fff); filter: brightness(1.12); }
      .swm-btn--danger { border-color: rgba(255, 107, 138, .7); color: #ff9aab; }
      .swm-btn--danger:hover:not(:disabled) { border-color: #ff6b8a; color: #ffc0ca; }
      .swm-notice, .swm-error {
        margin: 0 0 12px;
        padding: 8px 11px;
        border-left: 2px solid var(--swm-accent);
        background: color-mix(in srgb, var(--swm-accent) 10%, transparent);
        color: var(--swm-text);
        font-size: 12px;
        border-radius: var(--swm-radius);
      }
      .swm-error { border-left-color: #ff6b8a; background: rgba(255, 107, 138, .09); }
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
      .swm-card-head h3 { min-width: 0; margin: 0; overflow: hidden; font-size: 14px; text-overflow: ellipsis; white-space: nowrap; }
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
      .swm-settings {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        margin-top: 14px;
        padding: 12px 14px;
        border: 1px solid var(--swm-border);
        background: var(--swm-bg);
        border-radius: var(--swm-radius-md);
      }
      .swm-settings-copy h3 { margin: 0 0 2px; font-size: 14px; }
      .swm-settings-copy p { margin: 0; color: var(--swm-muted); font-size: 12px; }
      .swm-setting-field { display: flex; align-items: center; gap: 8px; flex: none; color: var(--swm-text); font-size: 12px; }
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

      function ManagerSection() {
        const [data, setData] = React.useState({ phase: 'loading', skins: [], managerPackage: '' });
        const [active, setActive] = React.useState(readActiveSkin);
        const [error, setError] = React.useState('');
        const [notice, setNotice] = React.useState('');
        const [busy, setBusy] = React.useState('');
        const [preview, setPreview] = React.useState(null);
        const [confirmId, setConfirmId] = React.useState('');
        const [maxWindows, setMaxWindows] = React.useState(readHackMaxWindows);
        const [refresh, setRefresh] = React.useState(0);

        React.useEffect(() => {
          let cancelled = false;
          managerRequest('list')
            .then((response) => {
              if (cancelled) return;
              const skins = Array.isArray(response && response.skins) ? response.skins : [];
              setData({
                phase: 'ready',
                skins,
                managerPackage: (response && response.managerPackage) || '',
              });
              setActive((previous) => {
                if (previous === OFFICIAL_ID) return previous;
                if (skins.some((skin) => skin.id === previous)) return previous;
                const fallback = skins.some((skin) => skin.id === 'silver-wolf')
                  ? 'silver-wolf'
                  : OFFICIAL_ID;
                writeActiveSkin(fallback);
                return fallback;
              });
            })
            .catch((reason) => {
              if (cancelled) return;
              setData((previous) => ({ ...previous, phase: 'error' }));
              setError(reason instanceof Error ? reason.message : '读取皮肤列表失败');
            });
          return () => {
            cancelled = true;
          };
        }, [refresh]);

        const switchTo = async (id) => {
          if (busy) return;
          setBusy(`activate:${id}`);
          setError('');
          setNotice('');
          try {
            const result = await managerRequest('activate', {
              method: 'POST',
              body: JSON.stringify({ active: id }),
            });
            writeActiveSkin(id);
            setActive(id);
            if (result && result.restartRequired) {
              setNotice('切换已保存；请完全退出 DSH 并重新打开后生效。');
              setBusy('');
              return;
            }
            setNotice('已切换，正在重新载入界面…');
            window.setTimeout(() => window.location.reload(), 250);
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '切换皮肤失败');
            setBusy('');
          }
        };

        const importSkin = async () => {
          if (busy) return;
          setBusy('import');
          setError('');
          setNotice('');
          try {
            const workspace = ctx.get('uiWorkspace');
            if (workspace === undefined || typeof workspace.pickDirectory !== 'function') {
              throw new Error('当前环境不支持目录选择');
            }
            const directory = await workspace.pickDirectory();
            if (!directory) {
              setBusy('');
              return;
            }
            const result = await managerRequest('import', {
              method: 'POST',
              body: JSON.stringify({ path: directory }),
            });
            setNotice(
              result && result.restartRequired
                ? '已导入本地皮肤；请完全退出 DSH 并重新打开后再切换。'
                : '已导入本地皮肤。刷新列表后可切换使用。',
            );
            setRefresh((value) => value + 1);
            setBusy('');
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '导入皮肤失败');
            setBusy('');
          }
        };

        const uninstall = async (skin) => {
          if (busy) return;
          if (confirmId !== skin.id) {
            setConfirmId(skin.id);
            setNotice(`再次点击「确认卸载」将卸载 ${skin.name}。`);
            return;
          }
          const wasActive = active === skin.id;
          setBusy(`uninstall:${skin.id}`);
          setError('');
          setNotice('');
          try {
            if (wasActive) {
              const activated = await managerRequest('activate', {
                method: 'POST',
                body: JSON.stringify({ active: OFFICIAL_ID }),
              });
              writeActiveSkin(OFFICIAL_ID);
              setActive(OFFICIAL_ID);
              if (activated && activated.restartRequired) {
                setNotice('已恢复官方；请完全退出 DSH 并重新打开后再卸载这个皮肤。');
                setBusy('');
                return;
              }
            }
            const removed = await managerRequest('uninstall', {
              method: 'POST',
              body: JSON.stringify({ id: skin.id }),
            });
            setConfirmId('');
            setNotice(
              removed && removed.restartRequired
                ? `已卸载 ${skin.name}；请完全退出 DSH 并重新打开以完全生效。`
                : `已卸载 ${skin.name}。`,
            );
            setRefresh((value) => value + 1);
            setBusy('');
            if (wasActive) window.setTimeout(() => window.location.reload(), 300);
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : '卸载皮肤失败');
            setBusy('');
          }
        };

        const openPreview = (skin) => {
          if (!skin.preview) return;
          setPreview({
            title: skin.name,
            url: new URL(skin.preview, document.baseURI).href,
          });
        };

        const renderCard = (skin) => {
          const current = active === skin.id;
          const manageable = skin.manage === true;
          const activeBadge = current ? h('span', { className: 'swm-badge' }, '当前使用') : null;
          const managerBadge = skin.manager
            ? h('span', { className: 'swm-badge' }, '管理器')
            : null;
          const actionLabel = current ? '当前使用' : manageable ? '使用' : '不可切换';
          const canUninstall = !skin.manager && skin.removable !== false && manageable;
          return h(
            'article',
            { key: skin.id, className: `swm-card${current ? ' swm-card--active' : ''}` },
            h(
              'div',
              { className: 'swm-thumb' },
              skin.preview
                ? h('img', {
                    src: new URL(skin.preview, document.baseURI).href,
                    alt: `${skin.name} 预览`,
                    loading: 'lazy',
                  })
                : h('div', { className: 'swm-thumb-fallback' }, skin.name.slice(0, 1)),
            ),
            h(
              'div',
              { className: 'swm-card-body' },
              h(
                'div',
                { className: 'swm-card-head' },
                h('h3', { title: skin.name }, skin.name),
                activeBadge,
                managerBadge,
              ),
              h('p', { className: 'swm-desc', title: skin.description }, skin.description),
              h(
                'div',
                { className: 'swm-meta' },
                skin.version ? `v${skin.version}` : '',
                skin.manager ? ' · 内置管理器' : '',
                skin.manage === false ? ' · 不是可切换组合包' : '',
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
                    onClick: () => switchTo(skin.id),
                  },
                  actionLabel,
                ),
                skin.preview
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'swm-btn',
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
                        onClick: () => uninstall(skin),
                      },
                      confirmId === skin.id ? '确认卸载' : '卸载',
                    )
                  : null,
              ),
            ),
          );
        };

        if (data.phase === 'loading') {
          return h('div', { className: 'swm-root' }, h('p', { className: 'swm-sub' }, '正在读取皮肤列表…'));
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
          error ? h('div', { className: 'swm-error' }, error) : null,
          notice ? h('div', { className: 'swm-notice' }, notice) : null,
          h(
            'section',
            {
              className: `swm-official${active === OFFICIAL_ID ? ' swm-official--active' : ''}`,
            },
            h(
              'div',
              { className: 'swm-official-copy' },
              h('h3', null, '官方外观'),
              h(
                'p',
                null,
                active === OFFICIAL_ID
                  ? '当前正在使用 DSH 官方外观；皮肤管理器仍然可用。'
                  : '关闭皮肤视觉层，恢复 DSH 官方外观。',
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: `swm-btn${active === OFFICIAL_ID ? '' : ' swm-btn--primary'}`,
                disabled: Boolean(busy) || active === OFFICIAL_ID,
                onClick: () => switchTo(OFFICIAL_ID),
              },
              active === OFFICIAL_ID ? '当前使用' : '恢复官方',
            ),
          ),
          data.skins.length === 0
            ? h('div', { className: 'swm-empty' }, '没有发现已安装的皮肤包。')
            : h('div', { className: 'swm-grid' }, data.skins.map(renderCard)),
          h(
            'section',
            { className: 'swm-settings' },
            h(
              'div',
              { className: 'swm-settings-copy' },
              h('h3', null, '银狼 · 骇入小窗口'),
              h(
                'p',
                null,
                `同时出现的小窗口数量上限（${HACK_MAX_MIN}–${HACK_MAX_LIMIT}，默认 ${HACK_MAX_DEFAULT}）。修改后立即生效。`,
              ),
            ),
            h(
              'label',
              { className: 'swm-setting-field', htmlFor: 'swm-hack-max' },
              h('span', null, '小窗口上限'),
              h('input', {
                id: 'swm-hack-max',
                className: 'swm-input',
                type: 'number',
                min: HACK_MAX_MIN,
                max: HACK_MAX_LIMIT,
                step: 1,
                value: maxWindows,
                onChange: (event) => setMaxWindows(writeHackMaxWindows(event.target.value)),
              }),
            ),
          ),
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
                    onClick: (event) => event.stopPropagation(),
                  },
                  h(
                    'div',
                    { className: 'swm-modal-head' },
                    h('h3', null, preview.title),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'swm-btn',
                        onClick: () => setPreview(null),
                      },
                      '关闭',
                    ),
                  ),
                  h('img', { src: preview.url, alt: `${preview.title} 预览` }),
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
    // An in-page popup swarm that mirrors the "工作" panel from the game. It is
    // driven by the live Session event stream: the big percentage is the token
    // cache hit rate inverted (100 - cache hit), the ticker shows thinking /
    // tool call names, and every burst of activity opens another small window.
    // The layer is purely decorative: pointer-events stay off, and every timer
    // is disposed with the skin.
    // ---------------------------------------------------------------------
    const HACK_ASSET_SMALL = `${ASSET_BASE}assets/hack/child_window_logo.png?v=${VERSION}`;
    const HACK_ASSET_MAIN = `${ASSET_BASE}assets/hack/main_window_logo.svg?v=${VERSION}`;
    const HACK_MAX_WINDOWS = 18;
    const HACK_IDLE_LINE = '银狼骇入中...';
    const HACK_SLOT_POSITIONS = [
      [2, 10], [72, 6], [4, 40], [74, 34], [1, 66], [70, 62],
      [14, 6], [60, 12], [20, 76], [62, 78], [26, 4], [84, 20],
      [6, 22], [66, 24], [10, 54], [80, 48], [30, 64], [54, 68],
    ];
    const HACK_WINDOW_TITLES = ['接入', '扫描', '覆写', '桥接', '解析', '同步', '劫持', '镜像'];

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
        root: null,
        main: null,
        askEl: null,
        timeValue: null,
        startedAt: 0,
        activityTag: null,
        activityText: null,
        activity: { tag: '', kind: '', text: HACK_IDLE_LINE },
        thinking: '',
        countValue: null,
        windows: [],
        lines: [],
        lineIndex: 0,
        lineTimer: 0,
        driftTimer: 0,
        lastBurst: 0,
        spawnSeq: 0,
        titleIndex: 0,
      };

      const pickLine = () => {
        if (!state.lines.length) return HACK_IDLE_LINE;
        if (state.lineIndex >= state.lines.length) state.lineIndex = 0;
        return state.lines[state.lineIndex];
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
        if (state.countValue) state.countValue.textContent = `${state.windows.length}/${readHackMaxWindows()}`;
        if (state.askEl) state.askEl.hidden = !state.asking;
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
        setActivity('think', '思考', state.thinking);
      };

      const resetThinking = () => {
        state.thinking = '';
      };

      const removeWindow = (item) => {
        if (!item) return;
        item.el.classList.add('is-out');
        state.windows = state.windows.filter((entry) => entry !== item);
        window.setTimeout(() => {
          if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
        }, 420);
        draw();
      };

      const clampWindow = (el, left, top) => {
        const rootRect = state.root
          ? state.root.getBoundingClientRect()
          : { width: window.innerWidth, height: window.innerHeight };
        const rect = el.getBoundingClientRect();
        const maxLeft = Math.max(0, rootRect.width - rect.width);
        const maxTop = Math.max(0, rootRect.height - rect.height);
        return [Math.min(Math.max(0, left), maxLeft), Math.min(Math.max(0, top), maxTop)];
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
        const start = (event) => {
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
          };
          state.dragging = true;
          el.style.transition = 'none';
          el.style.left = `${drag.left}px`;
          el.style.top = `${drag.top}px`;
          el.style.transform = 'translate3d(0, 0, 0)';
          el.style.willChange = 'transform';
          el.classList.add('is-dragging');
          try { el.setPointerCapture(event.pointerId); } catch (error) { /* noop */ }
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
        const finish = (event, allowTap) => {
          if (!drag || event.pointerId !== drag.id) return;
          const moved = drag.moved;
          if (drag.raf) window.cancelAnimationFrame(drag.raf);
          el.style.left = `${drag.left + drag.tx}px`;
          el.style.top = `${drag.top + drag.ty}px`;
          el.style.transform = 'translate3d(0, 0, 0)';
          el.style.willChange = '';
          el.classList.remove('is-dragging');
          el.style.transition = '';
          drag = null;
          state.dragging = false;
          try { el.releasePointerCapture(event.pointerId); } catch (error) { /* noop */ }
          if (allowTap && moved < 4 && typeof onTap === 'function') onTap();
        };
        el.addEventListener('dragstart', (event) => event.preventDefault());
        el.addEventListener('pointerdown', start);
        el.addEventListener('pointermove', move, { passive: true });
        el.addEventListener('pointerup', (event) => finish(event, true));
        el.addEventListener('pointercancel', (event) => finish(event, false));
      };

      const spawnWindow = () => {
        if (!state.root || !state.visible || state.asking || state.dragging) return;
        const maxWindows = readHackMaxWindows();
        while (state.windows.length && state.windows.length >= maxWindows) removeWindow(state.windows[0]);

        const slot = HACK_SLOT_POSITIONS[state.spawnSeq % HACK_SLOT_POSITIONS.length];
        state.spawnSeq += 1;
        const jitterX = (Math.random() - 0.5) * 3;
        const jitterY = (Math.random() - 0.5) * 3;
        const title = HACK_WINDOW_TITLES[state.titleIndex % HACK_WINDOW_TITLES.length];
        state.titleIndex += 1;

        const el = document.createElement('div');
        el.className = 'swh-window';
        el.setAttribute('aria-hidden', 'true');
        el.style.left = `${hackClamp(slot[0] + jitterX, 0, 88)}%`;
        el.style.top = `${hackClamp(slot[1] + jitterY, 0, 84)}%`;
        el.innerHTML =
          `<div class="swh-window-head"><span class="swh-window-title">${title}</span>` +
          `<span class="swh-window-status">已完成√</span>` +
          `<button class="swh-window-close" type="button" data-swh-close aria-label="关闭" title="关闭">×</button></div>` +
          `<div class="swh-window-body"><img class="swh-window-logo" src="${HACK_ASSET_SMALL}" alt="" draggable="false"></div>`;

        state.root.appendChild(el);
        const item = { el };
        state.windows.push(item);
        bindDrag(el, () => removeWindow(item));
        const closeButton = el.querySelector('[data-swh-close]');
        if (closeButton) {
          closeButton.addEventListener('click', (event) => {
            event.stopPropagation();
            removeWindow(item);
          });
        }
        window.requestAnimationFrame(() => el.classList.add('is-in'));
        window.setTimeout(() => {
          if (!el.classList.contains('is-out')) el.classList.add('is-live');
        }, 600);
        draw();
      };

      const burst = (count) => {
        if (!state.visible || state.asking || state.dragging) return;
        const now = Date.now();
        if (now - state.lastBurst < 900 || document.hidden) return;
        state.lastBurst = now;
        const amount = hackClamp(Number(count) || 1, 1, 2);
        for (let index = 0; index < amount; index += 1) {
          window.setTimeout(() => spawnWindow(), index * 180);
        }
      };

      const pushLine = (text) => {
        const line = hackTruncate(text, 64);
        if (!line) return;
        if (state.lines[state.lines.length - 1] === line) return;
        state.lines.push(line);
        if (state.lines.length > 6) state.lines.shift();
        state.lineIndex = state.lines.length - 1;
        draw();
      };

      const tick = () => {
        state.lineIndex = state.lines.length ? (state.lineIndex + 1) % state.lines.length : 0;
        draw();
      };

      const mount = () => {
        if (state.mounted || !document.body) return;
        const root = document.createElement('div');
        root.className = 'swh-root';
        root.dataset.swHack = '';
        root.setAttribute('aria-hidden', 'true');
        root.innerHTML =
          `<div class="swh-main">` +
          `<div class="swh-main-head"><span class="swh-main-title">银狼工作中</span>` +
          `<span class="swh-main-flag">SW // HACK</span></div>` +
          `<div class="swh-main-stage"><img class="swh-main-logo" src="${HACK_ASSET_MAIN}" alt="" draggable="false">` +
          `<div class="swh-main-core"><div class="swh-main-ask" data-swh-ask hidden>问你点事，回答我就行</div>` +
          `<div class="swh-main-caption">工作时间</div>` +
          `<div class="swh-main-clock"><span data-swh-time>00:00</span></div>` +
          `<div class="swh-main-runner-track"><i class="swh-main-runner"></i></div></div></div>` +
          `<div class="swh-main-activity"><span class="swh-act-tag" data-swh-tag hidden></span>` +
          `<span class="swh-act-text" data-swh-activity>${HACK_IDLE_LINE}</span></div></div>`;
        document.body.appendChild(root);

        state.root = root;
        state.main = root.querySelector('.swh-main');
        if (state.main) bindDrag(state.main);
        state.timeValue = root.querySelector('[data-swh-time]');
        state.askEl = root.querySelector('[data-swh-ask]');
        state.activityTag = root.querySelector('[data-swh-tag]');
        state.activityText = root.querySelector('[data-swh-activity]');
        state.countValue = root.querySelector('[data-swh-count]');
        state.mounted = true;
        draw();
        state.root.classList.toggle('is-ready', state.visible);
        window.requestAnimationFrame(() => root.classList.add('is-in'));
        state.lineTimer = window.setInterval(tick, 1000);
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
        } else {
          state.startedAt = 0;
          state.thinking = '';
          for (const item of state.windows.splice(0)) {
            if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
          }
        }
        if (state.root) state.root.classList.toggle('is-ready', state.visible);
        draw();
      };

      const unmount = () => {
        if (!state.mounted) return;
        state.mounted = false;
        window.clearInterval(state.lineTimer);
        window.clearInterval(state.driftTimer);
        window.clearTimeout(activityTimer);
        activityTimer = 0;
        for (const item of state.windows.splice(0)) {
          if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
        }
        if (state.root && state.root.parentNode) state.root.parentNode.removeChild(state.root);
        state.root = null;
        state.main = null;
      };

      const setAsking = (asking) => {
        const next = Boolean(asking);
        if (next === state.asking) return;
        state.asking = next;
        if (next) {
          for (const item of state.windows.splice(0)) {
            if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
          }
        }
        draw();
      };

      const enforceLimit = () => {
        const maxWindows = readHackMaxWindows();
        while (state.windows.length > maxWindows) removeWindow(state.windows[0]);
      };

      return {
        mount,
        unmount,
        burst,
        pushLine,
        setVisible,
        setActivity,
        appendThinking,
        resetThinking,
        setAsking,
        enforceLimit,
      };
    }

    function installHackOverlay(ctx) {
      const overlay = createHackOverlay();
      overlay.mount();
      const onSettingChange = (event) => {
        const detail = event && event.detail;
        if (!detail || detail.key !== 'hackMaxWindows') return;
        overlay.enforceLimit();
      };
      window.addEventListener('dsh:skin-setting-change', onSettingChange);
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

      // DSH 0.2.x exposed sessionStatus on uiSession; DSH 0.3.0 moved it to
      // the separate `uiSession.sessionStatus` service. Resolve both shapes so
      // the asking-state detection keeps working on old and new installations.
      const sessionStatusStore = () => {
        try {
          const direct = typeof ctx.get === 'function' ? ctx.get('uiSession.sessionStatus') : null;
          if (direct) return direct;
        } catch (error) {
          // Older DSH has no such service; fall through to uiSession.sessionStatus.
        }
        try {
          const service = uiSessionService();
          if (service && service.sessionStatus) return service.sessionStatus;
        } catch (error) {
          // ignore and try the nested Cordis service below
        }
        try {
          const nested = ctx.uiSession && ctx.uiSession.sessionStatus;
          if (nested) return nested;
        } catch (error) {
          // uiSession.sessionStatus is not injected in this DSH version
        }
        return null;
      };

      // A pending user question (the "选择步骤") closes the small windows and
      // switches the big panel into a "waiting for your answer" hint. Approval
      // prompts and other interactions do not trigger it.
      const isAsking = (sessionId) => {
        if (!sessionId) return false;
        try {
          const store = sessionStatusStore();
          const snapshot = store && typeof store.getSnapshot === 'function' ? store.getSnapshot() : null;
          const row = snapshot && typeof snapshot.get === 'function' ? snapshot.get(sessionId) : null;
          const pending = row && row.pendingInteraction;
          if (!pending) return false;
          if (pending.kind === 'question' || pending.kind === 'plan-review') return true;
          return pending.kind === undefined;
        } catch (error) {
          noteError('hack overlay question state failed', error);
          return false;
        }
      };

      let unsubscribe = null;
      let listUnsub = null;
      let statusUnsub = null;
      let retryTimer = 0;
      let lastSeq = -1;
      let boundSessionId = null;
      let askingByEvent = false;

      const listStore = () => {
        try {
          const service = sessionsService();
          return service && service.list ? service.list : null;
        } catch (error) {
          noteError('hack overlay session list unavailable', error);
          return null;
        }
      };

      // Wanted behaviour: the swarm is a *running* indicator. It stays while
      // the bound conversation is actually working and collapses the moment
      // the turn finishes or the user opens an idle conversation.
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
        const asking = askingByEvent || isAsking(boundSessionId);
        overlay.setAsking(asking);
        overlay.setVisible(asking || isRunning(boundSessionId));
      };

      // The overlay only appears once this session actually contains a user
      // message; an untouched new conversation stays clean.
      const isUserEntry = (entry) => {
        const event = entry && entry.event;
        if (!event) return false;
        if (/user/i.test(String(event.type || ''))) return true;
        const data = event.data || {};
        if (data.role === 'user') return true;
        return Boolean(data.message && data.message.role === 'user');
      };

      const COMMAND_TOOLS = /^(bash|shell|terminal|pwsh|powershell|cmd|exec|run_command|command)/i;
      const PLUGIN_TOOLS = /^(mcp|plugin|skill)/i;

      const summarizeArgs = (args) => {
        if (!args) return '';
        if (typeof args === 'string') return args;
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
            const name = data.name || data.toolName || data.tool;
            showTool(data);
            overlay.pushLine(name ? `> ${name}` : '> tool');
            overlay.burst(2);
            if (/ask_user_question|user_question|request_user_input/i.test(String(name || ''))) {
              askingByEvent = true;
              syncVisibility();
            }
          } else if (event.type === 'assistant/message') {
            overlay.resetThinking();
            overlay.burst(1);
          } else if (event.type === 'turn/start' || event.type === 'turn-start') {
            askingByEvent = false;
            overlay.setActivity('think', '思考', '骇入开始');
            overlay.pushLine('骇入开始');
            overlay.burst(2);
          } else if (event.type === 'tool/result' || event.type === 'turn/end' || event.type === 'user/message') {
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
        if (typeof unsubscribe === 'function') {
          try {
            unsubscribe();
          } catch (error) {
            noteError('hack overlay unsubscribe failed', error);
          }
        }
        unsubscribe = null;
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
        if (!sessionId || sessionId === boundSessionId) return;
        unbind();
        const service = sessionsService();
        const binding = service && typeof service.binding === 'function' ? service.binding(sessionId) : null;
        if (!binding || !binding.eventSource) {
          // The conversation header can mount a beat before the shell retains
          // the Session; retry once the binding exists instead of giving up.
          overlay.setVisible(false);
          retryTimer = window.setTimeout(() => bind(sessionId), 700);
          return;
        }
        boundSessionId = sessionId;
        lastSeq = -1;
        const snapshot = binding.eventSource.getSnapshot();
        consume(snapshot);
        unsubscribe = binding.eventSource.subscribe(() => {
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

      let bridgeDispose = null;
      const HackBridge = (props) => {
        const sessionId = props && props.sessionId;
        React.useEffect(() => {
          if (sessionId) bind(sessionId);
          return () => unbind();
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

      debug.hack = { mounted: true, windows: 0 };

      return () => {
        unbind();
        try {
          if (typeof bridgeDispose === 'function') bridgeDispose();
        } catch (error) {
          console.error('[silver-wolf] hack bridge cleanup failed', error);
        }
        window.removeEventListener('dsh:skin-setting-change', onSettingChange);
        overlay.unmount();
        delete debug.hack;
      };
    }

    function apply(ctx) {
      let disposed = false;
      let removeStyles = null;
      let removeManagerStyle = null;
      let disposeManagerSection = null;
      const cleanups = [];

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

      // The manager page lives in this package. When another skin (or the
      // official UI) is active, keep the settings page but skip every skin
      // visual layer below.
      if (readActiveSkin() !== 'silver-wolf') {
        ctx.effect(
          () => () => disposeManager(),
          'ui-skin-silver-wolf: manager page while another appearance is active',
        );
        return;
      }

      const start = () => {
        if (disposed || document.body.hasAttribute(ATTR)) return;
        // Remove diagnostics left behind by an older hot-loaded build.
        document.querySelectorAll('[data-sw-debug]').forEach((node) => node.remove());
        document.body.setAttribute(ATTR, '');
        document.body.dataset.swTheme = 'dark';
        for (const install of [
          installForcedDarkTheme,
          installWindowsCaptionStyle,
          installWallpaper,
          installAvatarPins,
          installComposerAddOffset,
          installFlicker,
        ]) {
          try {
            cleanups.push(install());
          } catch (error) {
            noteError(`${install.name} failed`, error);
          }
        }
        try {
          cleanups.push(installHackOverlay(ctx));
        } catch (error) {
          noteError('installHackOverlay failed', error);
        }
      };

      try {
        // Applied before the stylesheet link so the very first frame is dark.
        cleanups.push(installBootGuard());
        removeStyles = installStylesheet(start);
      } catch (error) {
        noteError('stylesheet injection failed', error);
      }

      ctx.effect(() => {
        return () => {
          disposed = true;
          removeStyles?.();
          for (const cleanup of cleanups.splice(0).reverse()) {
            try {
              cleanup();
            } catch (error) {
              console.error('[silver-wolf] cleanup failed', error);
            }
          }
          disposeManager();
          document.body.removeAttribute(ATTR);
          delete document.body.dataset.swTheme;
          delete window.__DSH_SILVER_WOLF__;
        };
      }, 'ui-skin-silver-wolf: stylesheet, ornament, avatar frame, flicker and settings');
    }

    exports.inject = ['slots', 'uiWorkspace', 'sessions', 'uiSession'];
    exports.apply = apply;
    return module.exports;
  },
});
