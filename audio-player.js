/*!
 * audio-player.js
 * A modern HTML5 replacement for the old Flash "player.swf" audio player
 * (the 1 Pixel Out Audio Player). It takes the same list of MP3 URLs and
 * plays them in sequence.
 *
 * Usage:
 *   <script src="audio-player.js"></script>
 *   <audio-player soundfile="https://example.com/a.mp3,https://example.com/b.mp3"></audio-player>
 *
 * Or keep the old Flash markup: when this script is on the page, every
 * <object>/<embed> whose FlashVars contain "soundFile=" is replaced with an
 * <audio-player> automatically. See README.md for all options.
 */
(() => {
  'use strict';

  const TAG = 'audio-player';
  if (customElements.get(TAG)) return;

  // Captured now, because document.currentScript is null once the script has run.
  const thisScript = document.currentScript;

  // Colour options of the original Flash player and the theme token each one sets.
  const LEGACY_COLORS = {
    bg: 'surface', text: 'text', border: 'border', lefticon: 'icon', rightbg: 'accent',
    righticon: 'on-accent', track: 'track', tracker: 'progress', loader: 'buffered',
    leftbg: null, voltrack: null, volslider: null, rightbghover: null, righticonhover: null,
  };
  const OPTIONS = [
    'soundfile', 'titles', 'artists', 'autostart', 'loop', 'animation', 'remaining',
    'initialvolume', 'width', 'theme', 'playlist', ...Object.keys(LEGACY_COLORS),
  ];

  const svg = (body, cls = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${body}</svg>`;
  const ICONS = {
    play: svg('<path d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10.2-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6z"/>', 'i-play'),
    pause: svg('<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>', 'i-pause'),
    prev: svg('<rect x="5" y="5" width="2.4" height="14" rx="1.2"/><path d="M19 6.3v11.4a1 1 0 0 1-1.54.84l-8.6-5.7a1 1 0 0 1 0-1.68l8.6-5.7A1 1 0 0 1 19 6.3z"/>'),
    next: svg('<rect x="16.6" y="5" width="2.4" height="14" rx="1.2"/><path d="M5 6.3v11.4a1 1 0 0 0 1.54.84l8.6-5.7a1 1 0 0 0 0-1.68l-8.6-5.7A1 1 0 0 0 5 6.3z"/>'),
    list: svg('<path d="M4 6.5h12M4 11.5h12M4 16.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M15 14.2v5.6a.6.6 0 0 0 .9.5l4.5-2.8a.6.6 0 0 0 0-1l-4.5-2.8a.6.6 0 0 0-.9.5z"/>'),
    volume: svg('<path d="M3.5 9.8v4.4a1 1 0 0 0 1 1h2.9l4.27 3.56a.8.8 0 0 0 1.33-.62V5.86a.8.8 0 0 0-1.33-.62L7.4 8.8H4.5a1 1 0 0 0-1 1z"/>'
      + '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">'
      + '<path class="w1" d="M16 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/>'
      + '<path class="x" d="M16.5 9.5l5 5m0-5l-5 5"/></g>'),
  };

  const LIGHT = {
    surface: '#ffffff', text: '#1f2328', muted: '#6b7280', icon: '#4b5563',
    border: 'rgba(15, 23, 42, .10)', track: 'rgba(15, 23, 42, .10)', buffered: 'rgba(15, 23, 42, .16)',
    hover: 'rgba(15, 23, 42, .06)', accent: '#2563eb', 'on-accent': '#ffffff', error: '#d93025',
    shadow: '0 1px 2px rgba(15, 23, 42, .06), 0 4px 16px rgba(15, 23, 42, .08)',
  };
  const DARK = {
    surface: '#1e2228', text: '#e8eaed', muted: '#9aa1ab', icon: '#c3c8cf',
    border: 'rgba(255, 255, 255, .10)', track: 'rgba(255, 255, 255, .14)', buffered: 'rgba(255, 255, 255, .24)',
    hover: 'rgba(255, 255, 255, .08)', accent: '#5b93ff', 'on-accent': '#0b1220', error: '#ff7b72',
    shadow: '0 1px 2px rgba(0, 0, 0, .3), 0 6px 20px rgba(0, 0, 0, .35)',
  };
  // Every token can be overridden from the page with --ap-<name>.
  const tokens = (t) => Object.entries(t).map(([k, v]) => `--_${k}: var(--ap-${k}, ${v});`).join('\n');

  const STYLE = `
    :host {
      display: inline-block;
      position: relative;
      vertical-align: middle;
      width: var(--ap-width, 360px);
      max-width: 100%;
      container-type: inline-size;
      font: 13px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      text-align: left;
      -webkit-tap-highlight-color: transparent;
    }
    :host([hidden]) { display: none; }
    * { box-sizing: border-box; }
    .ap {
      ${tokens(LIGHT)}
      --_h: var(--ap-height, 48px);
      --_btn: calc(var(--_h) - 12px);
      --_progress: var(--ap-progress, var(--_accent));
      color: var(--_text);
    }
    .ap.dark { ${tokens(DARK)} }
    @media (prefers-color-scheme: dark) { .ap.auto { ${tokens(DARK)} } }

    /* ---- shell: a pill that folds into a round play button ---- */
    .player {
      position: relative;
      height: var(--_h);
      width: 100%;
      background: var(--_surface);
      border: 1px solid var(--_border);
      border-radius: calc(var(--_h) / 2);
      box-shadow: var(--_shadow);
      overflow: hidden;
      transition: width .5s cubic-bezier(.22, 1, .36, 1);
    }
    .player.closed { width: var(--_h); }
    .inner {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 100%;
      width: calc(100cqw - 2px);   /* fixed width, so contents slide instead of reflowing */
      padding: 0 6px 0 5px;
    }
    .content, .controls { transition: opacity .3s ease .12s; }
    .player.closed .content, .player.closed .controls {
      opacity: 0;
      visibility: hidden;
      transition: opacity .12s ease, visibility 0s linear .12s;
    }

    button {
      all: unset;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      flex: none;
      cursor: pointer;
      -webkit-user-select: none;
      user-select: none;
    }
    button:focus-visible { outline: 2px solid var(--_accent); outline-offset: 2px; }
    svg { display: block; fill: currentColor; }

    /* ---- play button with progress / loading ring ---- */
    .play-wrap { position: relative; flex: none; width: var(--_btn); height: var(--_btn); }
    .play {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      background: var(--_accent);
      color: var(--_on-accent);
      transition: transform .15s ease, filter .15s ease;
    }
    .play:hover { filter: brightness(1.08); }
    .play:active { transform: scale(.93); }
    .play svg { width: 46%; height: 46%; }
    .play .i-play { margin-left: 6%; }
    .play .i-pause, .ap.playing .play .i-play { display: none; }
    .ap.playing .play .i-pause { display: block; }
    .ring {
      position: absolute;
      inset: -4px;
      width: calc(100% + 8px);
      height: calc(100% + 8px);
      transform: rotate(-90deg);
      pointer-events: none;
      fill: none;
      stroke-width: 2.5;
      stroke-linecap: round;
    }
    .ring circle { opacity: 0; transition: opacity .3s ease; }
    .ring-track { stroke: var(--_track); }
    .ring-progress {
      stroke: var(--_progress);
      stroke-dasharray: 125.66;
      stroke-dashoffset: calc(125.66 * (1 - var(--_p, 0)));
    }
    .player.closed .ring-track, .player.closed .ring-progress { opacity: 1; }
    .ap:not(.started) .ring-track, .ap:not(.started) .ring-progress { opacity: 0; }
    .ring-spin {
      stroke: var(--_accent);
      stroke-dasharray: 28 98;
      transform-box: fill-box;
      transform-origin: center;
      animation: ap-spin .9s linear infinite;
    }
    .ap.loading .ring-spin { opacity: 1; }
    .ap.loading .ring-progress { opacity: 0; }
    @keyframes ap-spin { to { transform: rotate(360deg); } }

    /* ---- title, time and scrubber ---- */
    .content { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .info { display: flex; align-items: baseline; gap: 10px; white-space: nowrap; }
    .title-wrap { flex: 1; min-width: 0; overflow: hidden; }
    .title-wrap.fade {
      -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 18px), transparent);
      mask-image: linear-gradient(90deg, #000 calc(100% - 18px), transparent);
    }
    .title { display: inline-block; font-weight: 600; letter-spacing: -.005em; }
    .title.error { color: var(--_error); font-weight: 500; }
    .title.scroll { animation: ap-marquee var(--_dur, 8s) ease-in-out infinite alternate; }
    @keyframes ap-marquee {
      0%, 18% { transform: translateX(0); }
      82%, 100% { transform: translateX(var(--_shift, 0)); }
    }
    .time { flex: none; font-size: 11.5px; color: var(--_muted); font-variant-numeric: tabular-nums; }
    @container (max-width: 300px) { .dur { display: none; } }

    .bar { position: relative; height: 14px; margin: -5px 0; cursor: pointer; touch-action: none; }
    .rail {
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 4px;
      transform: translateY(-50%);
      border-radius: 999px;
      background: var(--_track);
      transition: height .15s ease;
    }
    .bar:hover .rail, .bar.dragging .rail { height: 6px; }
    .bar:has(.seek:focus-visible) .rail { outline: 2px solid var(--_accent); outline-offset: 3px; }
    .buffered, .played { position: absolute; inset: 0 auto 0 0; width: 0; border-radius: inherit; }
    .buffered { background: var(--_buffered); }
    .played { background: var(--_progress); }
    .thumb {
      position: absolute;
      right: -6px;
      top: 50%;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--_progress);
      box-shadow: 0 0 0 2px var(--_surface), 0 1px 3px rgba(0, 0, 0, .25);
      transform: translateY(-50%) scale(0);
      transition: transform .15s ease;
    }
    .bar:hover .thumb, .bar.dragging .thumb, .bar:focus-within .thumb { transform: translateY(-50%) scale(1); }
    .tip {
      position: absolute;
      bottom: calc(100% + 2px);
      left: 0;
      padding: 2px 6px;
      border-radius: 4px;
      background: var(--_text);
      color: var(--_surface);
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      transform: translateX(-50%);
      opacity: 0;
      pointer-events: none;
      transition: opacity .12s ease;
    }
    .tip.on { opacity: 1; }
    input[type=range] { -webkit-appearance: none; appearance: none; margin: 0; background: transparent; cursor: pointer; }
    .seek { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }

    /* ---- small buttons ---- */
    .controls { display: flex; align-items: center; gap: 2px; flex: none; }
    .btn {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: var(--_icon);
      transition: background-color .15s ease, color .15s ease, transform .1s ease;
    }
    .btn svg { width: 18px; height: 18px; }
    .prev svg, .next svg { width: 16px; height: 16px; }
    .btn:hover, .btn[aria-expanded=true] { background: var(--_hover); color: var(--_text); }
    .btn:active { transform: scale(.92); }
    .ap.single .prev, .ap.single .next, .ap.single .list, .ap.no-list .list { display: none; }
    @media (hover: none) { .mute { display: none; } }   /* phones and tablets: use the device volume */
    @container (max-width: 340px) {
      .inner { gap: 8px; }
      .btn { width: 30px; }
    }

    .volpop {
      position: absolute;
      top: calc(100% + 8px);
      right: 4px;
      z-index: 21;
      display: flex;
      align-items: center;
      height: 36px;
      padding: 0 14px;
      background: var(--_surface);
      border: 1px solid var(--_border);
      border-radius: 18px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, .14), 0 2px 6px rgba(15, 23, 42, .08);
      animation: ap-pop .14s ease-out;
    }
    .volpop::before {          /* invisible bridge so the pointer can travel from the button */
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 100%;
      height: 20px;
    }
    .volpop[hidden] { display: none; }
    input.vol {
      width: 112px;
      height: 4px;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--_progress) var(--_v, 60%), var(--_track) var(--_v, 60%));
    }
    .vol::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; border-radius: 50%; background: var(--_progress); border: 0; }
    .vol::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; background: var(--_progress); border: 0; }
    .vol:focus-visible { outline: 2px solid var(--_accent); outline-offset: 4px; }
    .mute .x, .ap.muted .mute .w1, .ap.muted .mute .w2, .ap.quiet .mute .w2 { display: none; }
    .ap.muted .mute .x { display: inline; }

    /* ---- playlist dropdown ---- */
    .panel {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      z-index: 20;
      max-height: 288px;
      overflow: auto;
      overscroll-behavior: contain;
      padding: 6px;
      background: var(--_surface);
      border: 1px solid var(--_border);
      border-radius: 14px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, .16), 0 2px 6px rgba(15, 23, 42, .08);
      transform-origin: top left;
      animation: ap-pop .16s ease-out;
      scrollbar-width: thin;
    }
    .panel[hidden] { display: none; }
    @keyframes ap-pop { from { opacity: 0; transform: translateY(-4px) scale(.98); } }
    .tracks { list-style: none; margin: 0; padding: 0; }
    .track {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 8px 10px;
      border-radius: 8px;
      color: var(--_text);
    }
    .track:hover { background: var(--_hover); }
    .num { width: 20px; text-align: right; color: var(--_muted); font-variant-numeric: tabular-nums; font-size: 12px; }
    .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .track.current { color: var(--_accent); font-weight: 600; }
    .eq { display: none; width: 20px; height: 12px; justify-content: flex-end; align-items: flex-end; gap: 2px; }
    .eq i { width: 3px; height: 100%; border-radius: 1px; background: var(--_accent); transform-origin: bottom; animation: ap-eq .9s ease-in-out infinite; }
    .eq i:nth-child(2) { animation-delay: -.3s; }
    .eq i:nth-child(3) { animation-delay: -.6s; }
    @keyframes ap-eq { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
    .ap.playing .track.current .num { display: none; }
    .ap.playing .track.current .eq { display: flex; }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }
      .ring-spin { animation: ap-spin 2s linear infinite !important; }
    }
  `;

  const TEMPLATE = `
    <style>${STYLE}</style>
    <div class="ap single">
      <div class="player closed" part="player">
        <div class="inner">
          <div class="play-wrap">
            <svg class="ring" viewBox="0 0 44 44" aria-hidden="true">
              <circle class="ring-track" cx="22" cy="22" r="20"/>
              <circle class="ring-progress" cx="22" cy="22" r="20"/>
              <circle class="ring-spin" cx="22" cy="22" r="20"/>
            </svg>
            <button class="play" part="play-button" aria-label="Play">${ICONS.play}${ICONS.pause}</button>
          </div>
          <div class="content" part="display">
            <div class="info">
              <span class="title-wrap"><span class="title" part="title"></span></span>
              <span class="time" part="time"><span class="cur">0:00</span><span class="dur"></span></span>
            </div>
            <div class="bar" part="progress">
              <div class="rail">
                <div class="buffered"></div>
                <div class="played"><span class="thumb"></span></div>
              </div>
              <span class="tip" aria-hidden="true"></span>
              <input class="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">
            </div>
          </div>
          <div class="controls" part="controls">
            <button class="btn prev" part="prev-button" aria-label="Previous track">${ICONS.prev}</button>
            <button class="btn next" part="next-button" aria-label="Next track">${ICONS.next}</button>
            <button class="btn list" part="playlist-button" aria-label="Playlist" aria-expanded="false" aria-haspopup="true">${ICONS.list}</button>
            <button class="btn mute" part="volume-button" aria-label="Mute" aria-pressed="false">${ICONS.volume}</button>
          </div>
        </div>
      </div>
      <div class="volpop" part="volume" hidden><input class="vol" type="range" min="0" max="100" step="1" aria-label="Volume"></div>
      <div class="panel" part="playlist" hidden><ol class="tracks" aria-label="Playlist"></ol></div>
    </div>
    <audio preload="none"></audio>
  `;

  const instances = new Set();

  const isYes = (v) => /^(yes|true|1|on)$/i.test(String(v ?? '').trim());
  const isNo = (v) => /^(no|false|0|off)$/i.test(String(v ?? '').trim());
  const splitList = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
    const s = Math.floor(seconds);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  }

  /**
   * Makes a URL playable by <audio>. Dropbox share links ending in "?dl=1"
   * (forced download) are answered with an HTML page in Safari/iOS and with a
   * non-audio Content-Type elsewhere; "?raw=1" streams the file as audio/mpeg
   * in every browser. Works for old (/s/…) and new (/scl/fi/…?rlkey=…) links.
   */
  function playableUrl(url) {
    try {
      const u = new URL(url, document.baseURI);
      if (/(^|\.)dropbox\.com$/i.test(u.hostname)) {
        u.searchParams.delete('dl');
        u.searchParams.set('raw', '1');
        return u.href;
      }
    } catch { /* not a valid URL: use it as given */ }
    return url;
  }

  /** Parses a FlashVars string ("a=1&b=2") into a map with lower-case keys. */
  function parseFlashVars(str) {
    const out = {};
    if (!str) return out;
    for (const [k, v] of new URLSearchParams(String(str).trim())) out[k.trim().toLowerCase()] = v;
    return out;
  }

  class AudioPlayer extends HTMLElement {
    static get observedAttributes() { return ['flashvars', ...OPTIONS]; }

    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = TEMPLATE;
      const $ = (sel) => root.querySelector(sel);
      this._el = {
        ap: $('.ap'), player: $('.player'), play: $('.play'), prev: $('.prev'), next: $('.next'),
        list: $('.list'), mute: $('.mute'), vol: $('.vol'), title: $('.title'), titleWrap: $('.title-wrap'),
        cur: $('.cur'), dur: $('.dur'), bar: $('.bar'), buffered: $('.buffered'), played: $('.played'),
        seek: $('.seek'), tip: $('.tip'), panel: $('.panel'), tracks: $('.tracks'), volpop: $('.volpop'),
      };
      this.audio = $('audio');
      this._tracks = [];
      this._titles = [];
      this._artists = [];
      this._index = 0;
      this._errors = 0;
      this._seeking = false;
      this._opts = {};

      // iOS ignores programmatic volume changes; hide the slider there.
      this.audio.volume = 0.5;
      if (this.audio.volume !== 0.5) this._el.ap.classList.add('no-volume');

      this._bindControls();
      this._bindAudio();
      this._onDocPointer = (e) => {
        if (!this._el.panel.hidden && !e.composedPath().includes(this)) this._togglePanel(false);
      };
      new ResizeObserver(() => this._updateMarquee()).observe(this._el.titleWrap);
    }

    connectedCallback() {
      instances.add(this);
      document.addEventListener('pointerdown', this._onDocPointer);
      if (!this._configured) this._configure();
    }

    disconnectedCallback() {
      instances.delete(this);
      document.removeEventListener('pointerdown', this._onDocPointer);
      this.audio.pause();
    }

    attributeChangedCallback() {
      if (this.isConnected) this._configure();
    }

    // ---- public API -------------------------------------------------------

    /** The playlist as an array of URLs. Can also be set to an array or a comma-separated string. */
    get tracks() { return [...this._tracks]; }
    set tracks(list) { this.setAttribute('soundfile', Array.isArray(list) ? list.join(',') : String(list)); }

    get currentIndex() { return this._index; }

    play(index) {
      this._open();
      if (!this._tracks.length) {
        this._setText('No files to play', true);
        return Promise.resolve();
      }
      if (index != null && index !== this._index) this._load(index);
      else if (!this.audio.getAttribute('src')) this._load(this._index);
      this._setState('loading', true);
      return this.audio.play().catch(() => this._renderState());
    }

    pause() { this.audio.pause(); }

    toggle() { return this.audio.paused ? this.play() : this.pause(); }

    next() { this._go(this._index + 1, !this.audio.paused); }

    previous() {
      // Like most players: restart the current track if we are a few seconds in.
      if (this.audio.currentTime > 3) { this.audio.currentTime = 0; return; }
      this._go(this._index - 1, !this.audio.paused);
    }

    // ---- setup ------------------------------------------------------------

    _bindControls() {
      const { play, prev, next, list, mute, vol, seek, bar, tip, player, panel } = this._el;
      play.addEventListener('click', () => this.toggle());
      prev.addEventListener('click', () => this.previous());
      next.addEventListener('click', () => this.next());
      list.addEventListener('click', () => this._togglePanel());
      mute.addEventListener('click', () => {
        const a = this.audio;
        if (a.muted || a.volume === 0) {
          a.muted = false;
          if (a.volume === 0) a.volume = 0.6;
        } else {
          a.muted = true;
        }
      });
      vol.addEventListener('input', () => {
        this.audio.volume = vol.value / 100;
        this.audio.muted = false;
      });

      const { volpop } = this._el;
      const canHover = matchMedia('(hover: hover)');
      const showVol = () => {
        clearTimeout(this._volTimer);
        if (!canHover.matches || this._el.ap.classList.contains('no-volume')) return;
        this._togglePanel(false);
        volpop.hidden = false;
      };
      const hideVol = (delay = 250) => {
        clearTimeout(this._volTimer);
        this._volTimer = setTimeout(() => {
          const focused = this.shadowRoot.activeElement;
          if (volpop.matches(':hover') || mute.matches(':hover') || (focused === vol && vol.matches(':focus-visible'))) return;
          volpop.hidden = true;
          if (this.audio.paused) this._scheduleClose();
        }, delay);
      };
      for (const el of [mute, volpop]) {
        el.addEventListener('pointerenter', showVol);
        el.addEventListener('pointerleave', () => hideVol());
      }
      mute.addEventListener('focus', () => { if (mute.matches(':focus-visible')) showVol(); });
      mute.addEventListener('blur', () => hideVol(0));
      vol.addEventListener('blur', () => hideVol(0));

      const seekTo = (pct) => {
        const d = this.audio.duration;
        if (Number.isFinite(d)) this.audio.currentTime = Math.min(d - 0.05, Math.max(0, pct * d));
      };
      seek.addEventListener('input', () => {
        this._seeking = true;
        const d = this.audio.duration;
        if (Number.isFinite(d)) this._renderProgress((seek.value / 1000) * d, d);
      });
      seek.addEventListener('change', () => {
        this._seeking = false;
        seekTo(seek.value / 1000);
      });
      seek.addEventListener('keydown', (e) => {
        const a = this.audio;
        const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -30, PageUp: 30 }[e.key];
        if (step) a.currentTime = Math.max(0, Math.min((a.duration || 0) - 0.05, a.currentTime + step));
        else if (e.key === 'Home') a.currentTime = 0;
        else if (e.key === 'End' && Number.isFinite(a.duration)) a.currentTime = a.duration - 0.05;
        else return;
        e.preventDefault();
      });

      bar.addEventListener('pointerdown', () => bar.classList.add('dragging'));
      const endDrag = () => bar.classList.remove('dragging');
      bar.addEventListener('pointerup', endDrag);
      bar.addEventListener('pointercancel', endDrag);
      bar.addEventListener('pointermove', (e) => {
        const d = this.audio.duration;
        if (!Number.isFinite(d) || e.pointerType === 'touch') return;
        const r = bar.getBoundingClientRect();
        const pct = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        tip.textContent = formatTime(pct * d);
        const half = tip.offsetWidth / 2;
        tip.style.left = `${Math.min(r.width - half, Math.max(half, pct * r.width))}px`;
        tip.classList.add('on');
      });
      bar.addEventListener('pointerleave', () => { tip.classList.remove('on'); endDrag(); });

      // Fold back up once paused and the pointer leaves.
      player.addEventListener('pointerleave', () => { if (this.audio.paused) this._scheduleClose(); });
      player.addEventListener('pointerenter', () => clearTimeout(this._closeTimer));

      this.shadowRoot.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (!panel.hidden) { this._togglePanel(false); list.focus(); }
        if (!this._el.volpop.hidden) { this._el.volpop.hidden = true; this._el.mute.focus(); }
      });
      this._el.tracks.addEventListener('click', (e) => {
        const item = e.target.closest('[data-index]');
        if (!item) return;
        this._togglePanel(false);
        this._el.list.focus();
        this.play(Number(item.dataset.index));
      });
    }

    _configure() {
      this._configured = true;
      const o = parseFlashVars(this.getAttribute('flashvars'));
      for (const name of OPTIONS) if (this.hasAttribute(name)) o[name] = this.getAttribute(name);
      this._opts = o;
      const { ap } = this._el;

      for (const [legacy, token] of Object.entries(LEGACY_COLORS)) {
        if (token && o[legacy]) this.style.setProperty(`--ap-${token}`, '#' + String(o[legacy]).replace(/^(0x|#)/i, ''));
      }
      if (o.width) this.style.setProperty('--ap-width', /^\d+$/.test(o.width) ? `${o.width}px` : o.width);

      const theme = String(o.theme || 'light').toLowerCase();
      ap.classList.toggle('dark', theme === 'dark');
      ap.classList.toggle('auto', theme === 'auto');
      ap.classList.toggle('no-list', isNo(o.playlist));

      const tracks = splitList(o.soundfile);
      const changed = !this._loadedOnce || tracks.join('\n') !== this._tracks.join('\n');
      this._loadedOnce = true;
      this._tracks = tracks;
      this._titles = splitList(o.titles);
      this._artists = splitList(o.artists);
      ap.classList.toggle('single', tracks.length < 2);

      if (!this._volumeSet) {
        const vol = Number.parseInt(o.initialvolume ?? '60', 10);
        this.audio.volume = Math.min(100, Math.max(0, Number.isFinite(vol) ? vol : 60)) / 100;
        this._volumeSet = true;
      }
      this._renderVolume();

      if (isNo(o.animation)) this._open();

      if (changed) {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
        this._index = 0;
        this._setState('started', false);
        this._renderProgress(0, NaN);
        this._el.buffered.style.width = '0';
        if (!tracks.length) this._setText('No files to play', true);
        else this._setText(this._label(0));
        if (isYes(o.autostart) && tracks.length) this.play();
      } else {
        this._setText(this._label(this._index));
      }
      this._renderList();
      this._renderState();
    }

    // ---- playback ---------------------------------------------------------

    _name(i) {
      const title = this._titles[i];
      const artist = this._artists[i];
      if (title && artist) return `${artist} — ${title}`;
      if (title) return title;
      if (artist) return `${artist} — Track ${i + 1}`;
      return `Track ${i + 1}`;
    }

    _label(i) {
      const n = this._tracks.length;
      if (!this._titles[i] && !this._artists[i] && n > 1) return `Track ${i + 1} of ${n}`;
      return this._name(i);
    }

    _load(i) {
      this._index = i;
      this._hasError = false;
      this.audio.src = playableUrl(this._tracks[i]);
      this._renderProgress(0, NaN);
      this._el.buffered.style.width = '0';
      this._setText(this._label(i));
      this._renderList();
      this._updateMediaSession();
      this.dispatchEvent(new CustomEvent('trackchange', {
        bubbles: true, composed: true, detail: { index: i, url: this._tracks[i] },
      }));
    }

    /** Moves to track i. Past the end it wraps to the start (and only keeps playing when looping). */
    _go(i, keepPlaying, auto = false) {
      const n = this._tracks.length;
      if (!n) return;
      let play = keepPlaying;
      if (i >= n) {
        i = 0;
        if (auto && !isYes(this._opts.loop)) play = false;
      } else if (i < 0) {
        i = n - 1;
      }
      this._load(i);
      if (play) this.play();
      else { this._renderState(); this._scheduleClose(); }
    }

    _bindAudio() {
      const a = this.audio;
      const showLabel = () => { if (!this._hasError) this._setText(this._label(this._index)); };
      a.addEventListener('play', () => {
        for (const p of instances) if (p !== this) p.pause();
        clearTimeout(this._closeTimer);
        this._setState('started', true);
        this._renderState();
      });
      a.addEventListener('pause', () => {
        this._setState('loading', false);
        showLabel();
        this._renderState();
        this._scheduleClose();
      });
      a.addEventListener('playing', () => {
        this._errors = 0;
        this._setState('loading', false);
        showLabel();
      });
      a.addEventListener('waiting', () => { if (!a.paused) this._setState('loading', true); });
      a.addEventListener('canplay', () => { if (a.paused) this._setState('loading', false); });
      a.addEventListener('timeupdate', () => {
        if (!this._seeking) this._renderProgress(a.currentTime, a.duration);
      });
      a.addEventListener('durationchange', () => this._renderProgress(a.currentTime, a.duration));
      a.addEventListener('progress', () => this._renderBuffered());
      a.addEventListener('loadeddata', () => this._renderBuffered());
      a.addEventListener('volumechange', () => this._renderVolume());
      a.addEventListener('ended', () => this._go(this._index + 1, true, true));
      a.addEventListener('error', () => {
        if (!a.getAttribute('src')) return;
        this._errors += 1;
        this._hasError = true;
        this._setState('loading', false);
        this._setText("Couldn't load this track", true);
        // Skip broken files, but stop if every file in the list fails.
        if (this._errors < this._tracks.length && this._tracks.length > 1) {
          clearTimeout(this._errorTimer);
          this._errorTimer = setTimeout(() => this._go(this._index + 1, true, true), 1500);
        } else {
          this._renderState();
        }
      });
    }

    // ---- open / close -----------------------------------------------------

    _open() {
      clearTimeout(this._closeTimer);
      this._el.player.classList.remove('closed');
    }

    _scheduleClose() {
      if (isNo(this._opts.animation)) return;
      clearTimeout(this._closeTimer);
      this._closeTimer = setTimeout(() => {
        const { player, panel, play } = this._el;
        const focused = this.shadowRoot.activeElement;
        const busy = !this.audio.paused || this._hasError || !panel.hidden || !this._el.volpop.hidden || this._seeking
          || player.matches(':hover') || (focused && focused !== play);
        if (!busy) player.classList.add('closed');
      }, 1200);
    }

    _togglePanel(force) {
      const { panel, list } = this._el;
      const open = force ?? panel.hidden;
      panel.hidden = !open;
      if (open) this._el.volpop.hidden = true;
      list.setAttribute('aria-expanded', String(open));
      if (open) {
        const cur = panel.querySelector('.current');
        if (cur) panel.scrollTop = cur.offsetTop - panel.clientHeight / 2 + cur.offsetHeight / 2;
      } else if (this.audio.paused) {
        this._scheduleClose();
      }
    }

    // ---- rendering --------------------------------------------------------

    _setState(name, on) { this._el.ap.classList.toggle(name, on); }

    _renderState() {
      const playing = !this.audio.paused && !this.audio.ended;
      this._setState('playing', playing);
      this._el.play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      if ('mediaSession' in navigator && AudioPlayer._sessionOwner === this) {
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      }
    }

    _renderProgress(current, duration) {
      const { played, cur, dur, seek, player } = this._el;
      const known = Number.isFinite(duration) && duration > 0;
      const pct = known ? Math.min(1, current / duration) : 0;
      played.style.width = `${pct * 100}%`;
      player.style.setProperty('--_p', pct.toFixed(4));
      if (!this._seeking) seek.value = String(Math.round(pct * 1000));
      seek.setAttribute('aria-valuetext', `${formatTime(current)} of ${formatTime(duration)}`);
      if (isYes(this._opts.remaining) && known) {
        cur.textContent = `-${formatTime(duration - current)}`;
        dur.textContent = '';
      } else {
        cur.textContent = formatTime(current);
        dur.textContent = known ? ` / ${formatTime(duration)}` : '';
      }
    }

    _renderBuffered() {
      const a = this.audio;
      const d = a.duration;
      if (!Number.isFinite(d) || d <= 0 || !a.buffered.length) return;
      // Show how far the file has loaded from the current position.
      let end = 0;
      for (let i = 0; i < a.buffered.length; i++) {
        if (a.buffered.start(i) <= a.currentTime + 0.5) end = Math.max(end, a.buffered.end(i));
      }
      this._el.buffered.style.width = `${Math.min(1, end / d) * 100}%`;
    }

    _renderVolume() {
      const { vol, mute } = this._el;
      const a = this.audio;
      const muted = a.muted || a.volume === 0;
      const v = muted ? 0 : Math.round(a.volume * 100);
      vol.value = String(v);
      vol.style.setProperty('--_v', `${v}%`);
      this._setState('muted', muted);
      this._setState('quiet', !muted && a.volume < 0.5);
      mute.setAttribute('aria-pressed', String(muted));
      mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    }

    _renderList() {
      const { tracks } = this._el;
      const n = this._tracks.length;
      if (tracks.childElementCount !== n || this._listKey !== this._titles.join() + this._artists.join()) {
        this._listKey = this._titles.join() + this._artists.join();
        tracks.innerHTML = this._tracks.map((_, i) => `
          <li><button class="track" data-index="${i}">
            <span class="num">${i + 1}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="name">${escapeHtml(this._name(i))}</span>
          </button></li>`).join('');
      }
      for (const btn of tracks.querySelectorAll('.track')) {
        const current = Number(btn.dataset.index) === this._index;
        btn.classList.toggle('current', current);
        if (current) btn.setAttribute('aria-current', 'true');
        else btn.removeAttribute('aria-current');
      }
    }

    _setText(str, isError = false) {
      const { title } = this._el;
      title.classList.toggle('error', isError);
      if (title.textContent === str) return;
      title.textContent = str;
      this._updateMarquee();
    }

    _updateMarquee() {
      const { title, titleWrap } = this._el;
      title.classList.remove('scroll');
      const overflow = title.scrollWidth - titleWrap.clientWidth;
      const scroll = overflow > 2 && titleWrap.clientWidth > 40;
      titleWrap.classList.toggle('fade', scroll);
      if (scroll) {
        title.style.setProperty('--_shift', `-${overflow + 20}px`);
        title.style.setProperty('--_dur', `${Math.max(5, overflow / 12)}s`);
        title.classList.add('scroll');
      }
    }

    _updateMediaSession() {
      if (!('mediaSession' in navigator)) return;
      AudioPlayer._sessionOwner = this;
      const ms = navigator.mediaSession;
      try {
        ms.metadata = new MediaMetadata({
          title: this._titles[this._index] || this._label(this._index),
          artist: this._artists[this._index] || '',
        });
        ms.setActionHandler('play', () => this.play());
        ms.setActionHandler('pause', () => this.pause());
        ms.setActionHandler('previoustrack', () => this.previous());
        ms.setActionHandler('nexttrack', () => this.next());
        ms.setActionHandler('seekto', (e) => { this.audio.currentTime = e.seekTime; });
      } catch { /* some actions are not supported everywhere */ }
    }
  }

  customElements.define(TAG, AudioPlayer);
  window.AudioPlayerElement = AudioPlayer;

  // ---- automatic upgrade of old Flash embeds --------------------------------

  /** Reads the FlashVars of an <object> or <embed>, or returns '' if there are none. */
  function flashVarsOf(node) {
    if (node.tagName === 'EMBED') return node.getAttribute('flashvars') || '';
    const param = [...node.querySelectorAll('param')]
      .find((p) => (p.getAttribute('name') || '').toLowerCase() === 'flashvars');
    if (param) return param.getAttribute('value') || '';
    const embed = node.querySelector('embed');
    return embed ? embed.getAttribute('flashvars') || '' : '';
  }

  /**
   * Replaces every Flash <object>/<embed> under `root` whose FlashVars contain
   * "soundFile=" with an equivalent <audio-player>. Returns the new players.
   */
  function upgradeFlashPlayers(root = document) {
    const created = [];
    for (const node of root.querySelectorAll('object, embed')) {
      if (!node.isConnected) continue;
      if (node.tagName === 'EMBED' && node.parentElement?.closest('object')) continue;
      const vars = flashVarsOf(node).trim();
      if (!/(^|&)\s*soundfile=/i.test(vars)) continue;
      const player = document.createElement(TAG);
      player.setAttribute('flashvars', vars);
      node.replaceWith(player);
      created.push(player);
    }
    return created;
  }

  window.upgradeFlashPlayers = upgradeFlashPlayers;

  if (!thisScript || thisScript.dataset.upgradeFlash !== 'false') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => upgradeFlashPlayers());
    } else {
      upgradeFlashPlayers();
    }
  }
})();
