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

  // FlashVars colour options of the original player, mapped to CSS custom properties.
  const COLOR_OPTIONS = [
    'bg', 'leftbg', 'lefticon', 'voltrack', 'volslider', 'rightbg', 'rightbghover',
    'righticon', 'righticonhover', 'loader', 'track', 'tracker', 'border', 'text',
  ];
  const OPTIONS = [
    'soundfile', 'titles', 'artists', 'autostart', 'loop', 'animation',
    'remaining', 'initialvolume', 'width', ...COLOR_OPTIONS,
  ];

  const ICONS = {
    speaker: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2z"/><path class="wave" d="M11 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6 6 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true" class="i-play"><path d="M5 3l8 5-8 5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true" class="i-pause"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>',
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h2v10H4zM13 3v10L6.5 8z"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3h2v10h-2zM3 3v10l6.5-5z"/></svg>',
  };

  const STYLE = `
    :host {
      display: inline-block;
      vertical-align: middle;
      font: 11px/1 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      --_bg: var(--ap-bg, #e5e5e5);
      --_leftbg: var(--ap-leftbg, #cccccc);
      --_lefticon: var(--ap-lefticon, #333333);
      --_voltrack: var(--ap-voltrack, #f2f2f2);
      --_volslider: var(--ap-volslider, #666666);
      --_rightbg: var(--ap-rightbg, #b4b4b4);
      --_rightbghover: var(--ap-rightbghover, #999999);
      --_righticon: var(--ap-righticon, #333333);
      --_righticonhover: var(--ap-righticonhover, #ffffff);
      --_loader: var(--ap-loader, #009900);
      --_track: var(--ap-track, #ffffff);
      --_tracker: var(--ap-tracker, #dddddd);
      --_border: var(--ap-border, #cccccc);
      --_text: var(--ap-text, #333333);
      --_width: var(--ap-width, 290px);
      --_height: var(--ap-height, 24px);
    }
    :host([hidden]) { display: none; }
    * { box-sizing: border-box; }
    .player {
      display: flex;
      align-items: stretch;
      height: var(--_height);
      width: var(--_width);
      max-width: 100%;
      background: var(--_bg);
      color: var(--_text);
      overflow: hidden;
      transition: width .35s ease;
    }
    .player.closed { width: calc(var(--_height) * 2 + 4px); }
    .player.closed .display, .player.closed .nav { visibility: hidden; }
    button {
      all: unset;
      flex: none;
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    button:focus-visible, .bar:focus-within, .volume:focus-within {
      outline: 2px solid #2288bb;
      outline-offset: -2px;
    }
    svg { width: 14px; height: 14px; fill: currentColor; }
    .left {
      width: var(--_height);
      background: var(--_leftbg);
      color: var(--_lefticon);
    }
    .player.muted .wave { display: none; }
    .right {
      width: calc(var(--_height) + 4px);
      background: var(--_rightbg);
      color: var(--_righticon);
    }
    .right:hover { background: var(--_rightbghover); color: var(--_righticonhover); }
    .right .i-pause, .player.playing .right .i-play { display: none; }
    .player.playing .right .i-pause { display: block; }
    .nav {
      width: 18px;
      color: var(--_righticon);
      opacity: .75;
    }
    .nav:hover { opacity: 1; }
    .nav svg { width: 10px; height: 10px; }
    .player.single .nav { display: none; }
    .display {
      flex: 1;
      min-width: 0;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 3px;
      padding: 0 6px;
      border: 1px solid var(--_border);
      border-width: 1px 0;
    }
    .info { display: flex; gap: 6px; align-items: baseline; white-space: nowrap; }
    .text-wrap { flex: 1; min-width: 0; overflow: hidden; }
    .text { display: inline-block; }
    .text.scroll { animation: ap-marquee var(--_dur, 8s) linear infinite alternate; }
    @keyframes ap-marquee {
      0%, 15% { transform: translateX(0); }
      85%, 100% { transform: translateX(var(--_shift, 0)); }
    }
    .time { flex: none; font-variant-numeric: tabular-nums; }
    .bar {
      position: relative;
      height: 5px;
      background: var(--_track);
      border: 1px solid var(--_border);
    }
    .loaded, .played { position: absolute; inset: 0 auto 0 0; width: 0; pointer-events: none; }
    .loaded { background: var(--_loader); opacity: .35; }
    .played { background: var(--_tracker); filter: brightness(.6); }
    input[type=range] {
      -webkit-appearance: none;
      appearance: none;
      margin: 0;
      background: transparent;
      cursor: pointer;
    }
    .seek { position: absolute; inset: -5px 0; width: 100%; height: calc(100% + 10px); opacity: 0; }
    .volume {
      position: absolute;
      inset: 0;
      display: none;
      align-items: center;
      gap: 6px;
      padding: 0 6px;
      background: var(--_bg);
    }
    .player.vol-open .volume { display: flex; }
    .vol { flex: 1; height: 8px; background: var(--_voltrack); border: 1px solid var(--_border); }
    .vol::-webkit-slider-thumb { -webkit-appearance: none; width: 8px; height: 12px; background: var(--_volslider); border: 0; }
    .vol::-moz-range-thumb { width: 8px; height: 12px; background: var(--_volslider); border: 0; border-radius: 0; }
    @media (prefers-reduced-motion: reduce) {
      .player { transition: none; }
      .text.scroll { animation: none; }
    }
  `;

  const TEMPLATE = `
    <style>${STYLE}</style>
    <div class="player closed single" part="player">
      <button class="left" part="volume-button" aria-label="Volume" aria-expanded="false">${ICONS.speaker}</button>
      <div class="display" part="display">
        <div class="info">
          <span class="text-wrap"><span class="text" part="title"></span></span>
          <span class="time" part="time">0:00</span>
        </div>
        <div class="bar" part="progress">
          <div class="loaded"></div>
          <div class="played"></div>
          <input class="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">
        </div>
        <div class="volume" part="volume">
          <span aria-hidden="true">Vol</span>
          <input class="vol" type="range" min="0" max="100" step="1" aria-label="Volume">
        </div>
      </div>
      <button class="nav prev" part="prev-button" aria-label="Previous track">${ICONS.prev}</button>
      <button class="nav next" part="next-button" aria-label="Next track">${ICONS.next}</button>
      <button class="right" part="play-button" aria-label="Play">${ICONS.play}${ICONS.pause}</button>
    </div>
    <audio preload="none"></audio>
  `;

  const instances = new Set();

  const isYes = (v) => /^(yes|true|1|on)$/i.test(String(v ?? '').trim());
  const isNo = (v) => /^(no|false|0|off)$/i.test(String(v ?? '').trim());
  const splitList = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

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
        player: $('.player'), left: $('.left'), right: $('.right'), prev: $('.prev'), next: $('.next'),
        text: $('.text'), textWrap: $('.text-wrap'), time: $('.time'), loaded: $('.loaded'),
        played: $('.played'), seek: $('.seek'), vol: $('.vol'),
      };
      this.audio = $('audio');
      this._tracks = [];
      this._index = 0;
      this._errors = 0;
      this._seeking = false;
      this._opts = {};

      const { left, right, prev, next, seek, vol } = this._el;
      right.addEventListener('click', () => this.toggle());
      prev.addEventListener('click', () => this.previous());
      next.addEventListener('click', () => this.next());
      left.addEventListener('click', () => this._toggleVolume());

      seek.addEventListener('input', () => {
        this._seeking = true;
        const d = this.audio.duration;
        if (Number.isFinite(d)) this._renderProgress((seek.value / 1000) * d, d);
      });
      seek.addEventListener('change', () => {
        this._seeking = false;
        const d = this.audio.duration;
        if (Number.isFinite(d)) this.audio.currentTime = (seek.value / 1000) * d;
      });

      vol.addEventListener('input', () => {
        this.audio.volume = vol.value / 100;
        this.audio.muted = false;
        this._armVolumeClose();
      });

      this._bindAudio();
      instances.add(this);
    }

    connectedCallback() {
      instances.add(this);
      if (!this._configured) this._configure();
    }

    disconnectedCallback() {
      instances.delete(this);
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
      if (!this._tracks.length) {
        this._open();
        this._setText('No files to play');
        return Promise.resolve();
      }
      if (index != null && index !== this._index) this._load(index);
      else if (!this.audio.src) this._load(this._index);
      this._open();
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

    // ---- internals --------------------------------------------------------

    _configure() {
      this._configured = true;
      const o = parseFlashVars(this.getAttribute('flashvars'));
      for (const name of OPTIONS) if (this.hasAttribute(name)) o[name] = this.getAttribute(name);
      this._opts = o;

      for (const c of COLOR_OPTIONS) {
        if (o[c]) this.style.setProperty(`--ap-${c}`, '#' + String(o[c]).replace(/^(0x|#)/i, ''));
      }
      if (o.width) this.style.setProperty('--ap-width', /^\d+$/.test(o.width) ? `${o.width}px` : o.width);

      const tracks = splitList(o.soundfile);
      const changed = !this._loadedOnce || tracks.join('\n') !== this._tracks.join('\n');
      this._loadedOnce = true;
      this._tracks = tracks;
      this._titles = splitList(o.titles);
      this._artists = splitList(o.artists);

      const vol = Number.parseInt(o.initialvolume ?? '60', 10);
      if (!this._volumeSet) {
        this.audio.volume = Math.min(100, Math.max(0, Number.isFinite(vol) ? vol : 60)) / 100;
        this._volumeSet = true;
      }
      this._el.vol.value = Math.round(this.audio.volume * 100);

      const { player } = this._el;
      player.classList.toggle('single', tracks.length < 2);
      if (isNo(o.animation)) this._open();

      if (changed) {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
        this._index = 0;
        this._renderProgress(0, NaN);
        this._el.loaded.style.width = '0';
        if (!tracks.length) this._setText('No files to play');
        else this._setText(this._label(0));
        if (isYes(o.autostart) && tracks.length) this.play();
      }
      this._renderState();
    }

    _label(i) {
      const title = this._titles[i];
      const artist = this._artists[i];
      if (title && artist) return `${artist} - ${title}`;
      if (title) return title;
      if (artist) return `${artist} - Track #${i + 1}`;
      return `Track #${i + 1}`;
    }

    _load(i) {
      this._index = i;
      this.audio.src = playableUrl(this._tracks[i]);
      this._renderProgress(0, NaN);
      this._el.loaded.style.width = '0';
      this._setText(this._label(i));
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
      else this._renderState();
    }

    _bindAudio() {
      const a = this.audio;
      a.addEventListener('play', () => {
        for (const p of instances) if (p !== this) p.pause();
        this._renderState();
      });
      const showLabel = () => this._setText(this._label(this._index));
      a.addEventListener('pause', () => { showLabel(); this._renderState(); });
      a.addEventListener('playing', () => { this._errors = 0; showLabel(); });
      a.addEventListener('canplay', showLabel);
      a.addEventListener('waiting', () => { if (!a.paused) this._setText('Buffering…'); });
      a.addEventListener('timeupdate', () => {
        if (!this._seeking) this._renderProgress(a.currentTime, a.duration);
      });
      a.addEventListener('durationchange', () => this._renderProgress(a.currentTime, a.duration));
      a.addEventListener('progress', () => this._renderBuffered());
      a.addEventListener('loadeddata', () => this._renderBuffered());
      a.addEventListener('volumechange', () => {
        this._el.player.classList.toggle('muted', a.muted || a.volume === 0);
      });
      a.addEventListener('ended', () => this._go(this._index + 1, true, true));
      a.addEventListener('error', () => {
        if (!a.getAttribute('src')) return;
        this._errors += 1;
        this._setText('Error opening file');
        // Skip broken files, but stop if every file in the list fails.
        if (this._errors < this._tracks.length && this._tracks.length > 1) {
          clearTimeout(this._errorTimer);
          this._errorTimer = setTimeout(() => this._go(this._index + 1, true, true), 1500);
        } else {
          this._renderState();
        }
      });
    }

    _open() { this._el.player.classList.remove('closed'); }

    _renderState() {
      const playing = !this.audio.paused && !this.audio.ended;
      this._el.player.classList.toggle('playing', playing);
      this._el.right.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      if ('mediaSession' in navigator && this._ownsMediaSession()) {
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      }
    }

    _renderProgress(current, duration) {
      const { played, time, seek } = this._el;
      const pct = Number.isFinite(duration) && duration > 0 ? (current / duration) : 0;
      played.style.width = `${pct * 100}%`;
      if (!this._seeking) seek.value = String(Math.round(pct * 1000));
      seek.setAttribute('aria-valuetext', `${formatTime(current)} of ${formatTime(duration)}`);
      time.textContent = isYes(this._opts.remaining) && Number.isFinite(duration)
        ? `-${formatTime(duration - current)}`
        : formatTime(current);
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
      this._el.loaded.style.width = `${Math.min(1, end / d) * 100}%`;
    }

    _setText(str) {
      const { text, textWrap } = this._el;
      if (text.textContent === str) return;
      text.textContent = str;
      text.classList.remove('scroll');
      requestAnimationFrame(() => {
        const overflow = text.scrollWidth - textWrap.clientWidth;
        if (overflow > 2) {
          text.style.setProperty('--_shift', `-${overflow + 4}px`);
          text.style.setProperty('--_dur', `${Math.max(4, overflow / 15)}s`);
          text.classList.add('scroll');
        }
      });
    }

    _toggleVolume(force) {
      const { player, left, vol } = this._el;
      const open = force ?? !player.classList.contains('vol-open');
      if (open) this._open();
      player.classList.toggle('vol-open', open);
      left.setAttribute('aria-expanded', String(open));
      if (open) { vol.focus(); this._armVolumeClose(); }
    }

    _armVolumeClose() {
      clearTimeout(this._volTimer);
      this._volTimer = setTimeout(() => this._toggleVolume(false), 3000);
    }

    _ownsMediaSession() { return AudioPlayer._sessionOwner === this; }

    _updateMediaSession() {
      if (!('mediaSession' in navigator)) return;
      AudioPlayer._sessionOwner = this;
      const ms = navigator.mediaSession;
      try {
        ms.metadata = new MediaMetadata({
          title: this._titles[this._index] || `Track #${this._index + 1}`,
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
      const width = node.getAttribute('width');
      if (width && !/(^|&)width=/i.test(vars)) player.setAttribute('width', width);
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
