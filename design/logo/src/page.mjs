// The comparison page, design/logo/index.html: all five options side by side at large, phone-header and favicon
// sizes, on navy and on white, and each in a mock of the flat loading screen. Static HTML: no script at all (the
// repo's Content-Security-Policy rules), one <style> block and inline styles. Pictures are the SVG files themselves,
// plus the 32 px PNG renders shown blown up (pixelated) so the small size can be judged.

const PAGE_HEIGHT = 4200; // the page's full height in px at 1480 wide (render.mjs reads it for the PNG)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function page(options) {
  const svg = (o, n) => `svg/${o.slug}/${n}`;
  const col = (fn) => options.map((o, i) => `<div class="cell">${fn(o, i)}</div>`).join('');
  const label = (o, i) => `<div class="lab"><b>${i + 1}. ${esc(o.name)}</b></div>`;
  const tab = (o, bg) => `<div class="tab ${bg}"><img src="${svg(o, 'icon-small.svg')}" width="16" height="16" alt=""><span>Whisker Walk</span></div>`;
  const rows = [
    ['Full lockup on navy', (o) => `<img class="w" src="${svg(o, 'lockup-navy.svg')}" alt="">`],
    ['Full lockup on white', (o) => `<img class="w" src="${svg(o, 'lockup-white.svg')}" alt="">`],
    ['Phone header (one line, 34 px tall), navy and white', (o) => `<div class="phone navy"><img src="${svg(o, 'header-navy.svg')}" height="34" alt=""><i></i></div><div class="phone white"><img src="${svg(o, 'header-white.svg')}" height="34" alt=""><i></i></div>`],
    ['App icon at 120, 60, 40 px', (o) => `<div class="icons"><img src="${svg(o, 'icon-512.svg')}" width="120" alt=""><img src="${svg(o, 'icon-512.svg')}" width="60" alt=""><img src="${svg(o, 'icon-small.svg')}" width="40" alt=""></div>`],
    ['Favicon at 32 and 16 px, in a browser tab (dark and light)', (o) => `<div class="icons"><img src="${svg(o, 'icon-small.svg')}" width="32" alt=""><img src="${svg(o, 'icon-small.svg')}" width="16" alt=""></div>${tab(o, 'dark')}${tab(o, 'light')}`],
    ['How 32 px really reads (the 32 px render, blown up 4x)', (o) => `<img class="px" src="renders/${o.slug}-icon-32.png" width="128" height="128" alt="">`],
    ['In the loading screen (mock of the flat splash; the cat has just batted the last letter)', (o) => `<img class="w" src="${svg(o, 'splash.svg')}" alt="">`],
  ];
  const grid = rows.map(([t, fn]) => `<h3>${esc(t)}</h3><div class="row">${col(fn)}</div>`).join('\n');
  const detail = options.map((o, i) => `
<section class="opt">
  <h2>${i + 1}. ${esc(o.name)}</h2>
  <p class="idea">${esc(o.idea)}</p>
  <div class="big">
    <img src="${svg(o, 'lockup-navy.svg')}" alt="${esc(o.name)} on navy">
    <img src="${svg(o, 'lockup-white.svg')}" alt="${esc(o.name)} on white" class="onwhite">
    <img src="${svg(o, 'icon-512.svg')}" alt="${esc(o.name)} icon" class="ic">
  </div>
</section>`).join('\n');

  return `<!doctype html>
<html lang="en" data-page-height="${PAGE_HEIGHT}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Whisker Walk: five logo directions</title>
<link rel="icon" href="svg/1-peekaboo/icon-small.svg">
<style>
  body { margin: 0; background: #eef0f4; color: #1c2431; font: 15px/1.45 -apple-system, "Helvetica Neue", Arial, sans-serif; }
  main { width: 1440px; margin: 0 auto; padding: 24px 20px 40px; box-sizing: border-box; }
  h1 { font-size: 28px; margin: 4px 0 6px; }
  h2 { font-size: 22px; margin: 0 0 2px; }
  h3 { font-size: 15px; margin: 22px 0 8px; color: #4a5468; text-transform: uppercase; letter-spacing: .04em; }
  .lede { max-width: 1100px; margin: 0 0 6px; }
  .row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; align-items: start; }
  .row.labels .cell { background: none; padding: 0 6px; }
  .cell { background: #fff; border-radius: 12px; padding: 10px; min-height: 40px; box-sizing: border-box; }
  .cell img.w { width: 100%; height: auto; display: block; border-radius: 8px; }
  .phone { display: flex; align-items: center; gap: 8px; height: 52px; padding: 0 12px; border-radius: 10px; margin-bottom: 8px; overflow: hidden; }
  .phone.navy { background: #1c2431; } .phone.white { background: #fff; border: 1px solid #d6dae3; }
  .phone img { max-width: 200px; height: 34px; width: auto; }
  .phone i { margin-left: auto; width: 22px; height: 3px; border-radius: 2px; box-shadow: 0 -7px 0 currentColor, 0 7px 0 currentColor; background: currentColor; }
  .phone.navy i { color: #f1e0c2; } .phone.white i { color: #1c2431; }
  .icons { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .tab { display: flex; align-items: center; gap: 7px; margin-top: 8px; padding: 6px 10px; border-radius: 8px 8px 0 0; width: 150px; font-size: 12px; }
  .tab.dark { background: #2b2f36; color: #e8e8e8; } .tab.light { background: #e3e6eb; color: #222; }
  img.px { image-rendering: pixelated; display: block; }
  .opt { background: #fff; border-radius: 14px; padding: 16px 18px; margin-top: 16px; }
  .idea { margin: 0 0 10px; color: #4a5468; }
  .big { display: grid; grid-template-columns: 1fr 1fr 220px; gap: 14px; align-items: center; }
  .big img { width: 100%; height: auto; border-radius: 10px; display: block; }
  .big img.onwhite { outline: 1px solid #d6dae3; }
  .note { font-size: 13px; color: #4a5468; }
</style>
</head>
<body>
<main>
  <h1>Whisker Walk: five logo directions</h1>
  <p class="lede">The owner's brief (2026-12-10): <b>playful and bold</b>, the <b>cat and the name together</b> (the cat alone is the app icon), and <b>keep the cream tabby</b>.
  All five use the same new drawing of the cream tabby (cream #f1e0c2, caramel stripes, pink ears, a navy outline so she holds up on white) and the same
  hand-drawn rounded letters (drawn as paths: no font is loaded). Read them side by side first, then each one large further down. See README.md for the notes and questions.</p>
  <div class="row labels">${col(label)}</div>
${grid}
  <h3>Each option large</h3>
${detail}
  <p class="note">Built by design/logo/src/build.mjs; pictures in design/logo/renders by design/logo/src/render.mjs (headless shell).</p>
</main>
</body>
</html>
`;
}
