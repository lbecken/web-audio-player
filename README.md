# web-audio-player

A small HTML5 audio player that replaces the old Flash `player.swf` (the
"1 Pixel Out" Audio Player) used on the blog. It takes the same input, a
comma-separated list of MP3 URLs, and plays the files one after another.

It has no dependencies or build step: just one JavaScript file,
[`audio-player.js`](audio-player.js).

## What it does

Like the Flash player, it is a 290 × 24 px bar:

- **Right button:** play / pause. Before the first play the bar is folded up;
  pressing play opens it.
- **Middle:** "Track #N" (or the title, if given), elapsed time, a progress bar
  that shows how much has loaded, and seeking by clicking or dragging.
- **Left button (speaker):** opens a volume slider. Default volume is 60%, as
  in the original.
- **⏮ / ⏭ buttons:** appear when there is more than one track. ⏮ restarts the
  current track if more than 3 seconds have played; otherwise it goes to the
  previous track.
- **Empty list:** if no URLs are given, the player shows "No files to play".
- **Track order:** when a track ends the next one starts. After the last track
  the player stops and goes back to track 1, or keeps going if `loop` is on.
- **Broken files:** a URL that fails to load shows "Error opening file" and is
  skipped.
- **One at a time:** starting a player pauses any other player on the page, as
  the original did.
- **System media controls:** play, pause, next and previous work from the
  lock screen and keyboard media keys (Media Session API).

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
        width="290" height="24" style="border:0" allow="autoplay"></iframe>
```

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
| `titles`        | `First,Second`             | Comma-separated titles, in the same order. Default: "Track #N". |
| `artists`       | `Artist A,Artist B`        | Comma-separated artists, shown as "Artist - Title". |
| `autostart`     | `yes`                      | Start playing on load. Most browsers block sound before the user clicks something, so this often has no effect. |
| `loop`          | `yes`                      | Go back to the first track after the last one. |
| `animation`     | `no`                       | Start with the bar open instead of folded. |
| `remaining`     | `yes`                      | Show time remaining instead of elapsed. |
| `initialvolume` | `80`                       | Starting volume, 0–100 (default 60). |
| `width`         | `400`                      | Width in px (default 290), or any CSS length such as `100%`. |
| Colours         | `rightbg=0x2288BB`         | `bg`, `leftbg`, `lefticon`, `voltrack`, `volslider`, `rightbg`, `rightbghover`, `righticon`, `righticonhover`, `loader`, `track`, `tracker`, `border`, `text`. Hex values with `0x` or `#`, or none. |

Colours can also be set from CSS with custom properties such as
`audio-player { --ap-rightbg: #2288bb; --ap-height: 30px; }`.

`playerID` is accepted and ignored; it isn't needed any more.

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
