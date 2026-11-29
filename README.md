# web-audio-player

A small HTML5 audio player that replaces the old Flash `player.swf` (the
"1 Pixel Out" Audio Player) used on the blog. It takes the same input, a
comma-separated list of MP3 URLs, and plays the files one after another.

It has no dependencies or build step: just one JavaScript file,
[`audio-player.js`](audio-player.js).

## What it does

The player keeps the "fold-out" idea of the Flash original, with a modern design:

- **Closed:** a single round play button.
- **Playing:** pressing play slides the bar open to show the track name,
  elapsed / total time and a progress bar. The bar shows how much has loaded,
  previews the time under the mouse, and supports click/drag seeking and
  arrow keys (±5 s).
- **Pausing:** the bar folds back into the button once the mouse leaves. A
  ring around the button then shows how far into the track you are.
- **⏮ / ⏭ buttons:** appear when there is more than one track. ⏮ restarts the
  current track if more than 3 seconds have played; otherwise it goes to the
  previous track.
- **Playlist button:** opens a dropdown of all tracks. The current one is
  highlighted with a small animated equaliser; click any track to play it.
- **Volume:** hover the speaker button for a volume slider; click it to mute.
  On phones and tablets the button is hidden, since they use the device volume.
- **Track order:** when a track ends the next one starts. After the last track
  the player stops and goes back to track 1, or keeps going if `loop` is on.
- **Broken files:** a URL that fails to load shows "Couldn't load this track"
  and is skipped.
- **Empty list:** if no URLs are given, the player shows "No files to play".
- **One at a time:** starting a player pauses any other player on the page, as
  the original did.
- **System media controls:** play, pause, next and previous work from the
  lock screen and keyboard media keys (Media Session API).
- **Light, dark or automatic theme**, a layout that fits phone screens, and
  reduced motion when the visitor's system asks for it.

## Ways to use it

### 1. Upgrade the old Flash posts without editing them

Add the script to the page. In Blogger, use **Layout → Add a Gadget →
HTML/JavaScript**, or the theme HTML just before `</body>`:

```html
<script src="https://cdn.jsdelivr.net/gh/lbecken/web-audio-player@main/audio-player.js"></script>
```

When the page loads, every Flash `<object>` / `<embed>` whose `FlashVars`
contain `soundFile=` is replaced with the new player, using the same song list
and options. Old markup like this keeps working as it is:

```html
<object data="https://sites.google.com/site/chmasbreak/player.swf" type="application/x-shockwave-flash" width="290" height="24">
  <param name="movie" value="https://sites.google.com/site/chmasbreak/player.swf">
  <param name="FlashVars" value="playerID=1&amp;soundFile=https://…/01.mp3?dl=1,https://…/02.mp3?dl=1">
</object>
```

To turn the automatic upgrade off, add `data-upgrade-flash="false"` to the
`<script>` tag. You can also call `upgradeFlashPlayers()` yourself, for
example after adding content dynamically.

### 2. Use the new tag directly

```html
<script src="https://cdn.jsdelivr.net/gh/lbecken/web-audio-player@main/audio-player.js"></script>

<audio-player soundfile="https://…/01.mp3?dl=1,https://…/02.mp3?dl=1"></audio-player>
```

You can also paste the old FlashVars string unchanged:

```html
<audio-player flashvars="playerID=1&amp;soundFile=https://…/01.mp3?dl=1,https://…/02.mp3?dl=1"></audio-player>
```

### 3. As an iframe

[`embed.html`](embed.html) reads everything after `?` the same way the Flash
player read FlashVars:

```html
<iframe src="https://lbecken.github.io/web-audio-player/embed.html?soundFile=https://…/01.mp3?dl=1,https://…/02.mp3?dl=1"
        width="380" height="64" style="border:0" allow="autoplay"></iframe>
```

An iframe cuts off anything outside its box, so the playlist dropdown and the
volume slider need a taller iframe (for example `height="360"`). Otherwise add
`&playlist=no` to the URL. Using the script directly (options 1 and 2) has no
such limit.

### Try it / make embed code

Open [`index.html`](index.html) (for example on GitHub Pages), paste the MP3
URLs, and press **Load player**. The page also generates the embed code. You
can pre-fill it with `index.html?soundFile=url1,url2,…`.

## Options

Each option can be set as an attribute or inside `flashvars`. Names are the
same as in the original player and are case-insensitive.

| Option          | Example                    | Meaning |
|-----------------|----------------------------|---------|
| `soundFile`     | `a.mp3,b.mp3`              | Comma-separated list of audio URLs (required). |
| `titles`        | `First,Second`             | Comma-separated titles, in the same order. Default: "Track N of M". |
| `artists`       | `Artist A,Artist B`        | Comma-separated artists, shown as "Artist — Title". |
| `autostart`     | `yes`                      | Start playing on load. Most browsers block sound before the user clicks something, so this often has no effect. |
| `loop`          | `yes`                      | Go back to the first track after the last one. |
| `animation`     | `no`                       | Keep the bar open all the time (no folding). |
| `remaining`     | `yes`                      | Show time remaining instead of elapsed / total. |
| `initialvolume` | `80`                       | Starting volume, 0–100 (default 60). |
| `width`         | `400`                      | Width when open, in px (default 360), or any CSS length such as `100%`. |
| `theme`         | `dark`                     | `light` (default), `dark`, or `auto` (follows the visitor's system setting). |
| `playlist`      | `no`                       | Hide the playlist button. |
| Old colours     | `rightbg=0x2288BB`         | The Flash colour options still work: `rightbg` is the accent colour, `righticon` the play icon colour, `bg` the background, `text` the text colour, `border`, `lefticon` (icon colour), `track`, `tracker` (played part) and `loader` (loaded part). Others are ignored. |

`playerID` is accepted and ignored; it isn't needed any more.

### Styling with CSS

Every colour and size is a CSS custom property you can set from the page:

```css
audio-player {
  --ap-accent: #c0392b;      /* play button, progress, highlights */
  --ap-on-accent: #fff;      /* icon on the play button */
  --ap-surface: #fff;        /* background */
  --ap-text: #1f2328;
  --ap-muted: #6b7280;       /* time and track numbers */
  --ap-icon: #4b5563;        /* small buttons */
  --ap-border: rgba(15, 23, 42, .1);
  --ap-track: rgba(15, 23, 42, .1);     /* empty part of the progress bar */
  --ap-buffered: rgba(15, 23, 42, .16); /* loaded part */
  --ap-progress: var(--ap-accent);      /* played part */
  --ap-height: 48px;
  --ap-width: 360px;
}
```

For deeper changes, the main pieces are exposed as CSS `::part()`s: `player`,
`play-button`, `display`, `title`, `time`, `progress`, `controls`,
`prev-button`, `next-button`, `playlist-button`, `volume-button`, `volume` and
`playlist`. For example: `audio-player::part(title) { font-family: Georgia, serif; }`.

## JavaScript API

```js
const p = document.querySelector('audio-player');
p.play();         // or p.play(3) to start the 4th track
p.pause();
p.toggle();
p.next();
p.previous();
p.tracks;         // array of URLs; assigning an array or comma-separated string replaces the list
p.currentIndex;
p.audio;          // the underlying <audio> element
p.addEventListener('trackchange', (e) => console.log(e.detail.index, e.detail.url));
```

## Hosting the script

- **jsDelivr** (no setup): `https://cdn.jsdelivr.net/gh/lbecken/web-audio-player@main/audio-player.js`.
  It serves files from the GitHub repo. Branch URLs are cached for up to about
  12 hours, so for a stable link create a release tag such as `v1.0.0` and use
  `@v1.0.0` instead of `@main`.
- **GitHub Pages:** enable Pages for the repo (Settings → Pages → deploy from
  branch `main`, folder `/`). The files are then at
  `https://lbecken.github.io/web-audio-player/`, which is also needed for the
  iframe and the demo page.
- Don't link to `raw.githubusercontent.com`. Browsers refuse to run scripts
  from there.

## Notes on Dropbox links

Paste Dropbox share links as they are (`…?dl=1`, `…?dl=0` or the newer
`/scl/fi/…?rlkey=…` links). The player rewrites them to `?raw=1` before playing.
Dropbox answers `dl=1` (forced download) with an HTML page in Safari and on
iPhone/iPad, which can't be played. `raw=1` streams the file as `audio/mpeg`
in every browser and supports byte ranges, so seeking works without
downloading the whole file. The URLs you give the player, and the `tracks`
property, are not changed.

## Files

- `audio-player.js`: the player (custom element `<audio-player>`) plus the automatic Flash upgrade.
- `index.html`: demo / test page and embed-code generator.
- `embed.html`: page for iframe embedding.

No song URLs are stored in this repository. Playlists stay on the blog.
