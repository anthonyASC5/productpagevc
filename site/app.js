const contact = document.querySelector('#contact');
const form = document.querySelector('#contactForm');
const preview = document.querySelector('#preview');
const player = preview.querySelector('video');
const names = { '808er': '808er', deathtous: 'Death To Us', eq: 'Liquid EQ+' };
document.querySelectorAll('[data-preview]').forEach(button => button.onclick = () => {
  const id = button.dataset.preview;
  preview.querySelector('strong').textContent = names[id] + ' preview';
  player.src = `assets/${id}.mp4`;
  preview.showModal();
  player.play().catch(() => {});
});
// Browsers can refuse or pause the silent loops, so nudge them back on.
document.querySelectorAll('.art video').forEach(clip => {
  clip.muted = true;
  const start = () => { if (clip.paused) clip.play().catch(() => {}); };
  start();
  document.addEventListener('pointerdown', start, { once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
});
preview.addEventListener('close', () => { player.pause(); player.removeAttribute('src'); player.load(); });
const fields = form.querySelector('.fields');
const download = form.querySelector('.download');
// The subject decides what the form is for: a download, a release reminder or a message.
const FORMS = {
  download: { title: 'Download Ready', submit: 'Submit to download' },
  notify: { title: 'Get notified', submit: 'Notify me' },
  message: { title: 'Get in touch', submit: 'Send message' }
};
// The files each "early access" subject unlocks, and how to install them.
// A file that is not in site/downloads yet shows as "coming soon" until it is added.
const DOWNLOADS = {
  'SAMPLEGRAB early access': {
    mac: {
      file: 'downloads/SAMPLEGRAB-Mac.zip',
      install: 'For Apple silicon and Intel Macs on macOS 14.2 or later. Unzip and quit your DAW. Open Terminal, type bash and a space, drag Install.command into the window, then press Return.'
    },
    windows: {
      file: 'downloads/SAMPLEGRAB-Windows.zip',
      install: 'Test version for 64-bit Windows 10 or 11. Right-click the zip, choose Properties and tick Unblock if it is there. Unzip and quit your DAW. Double-click Install.bat and choose Yes.'
    }
  },
  '808er early access': {
    mac: {
      file: 'downloads/808er-Mac.zip',
      install: 'For Macs with Apple silicon. Unzip, then move the .component file to Library/Audio/Plug-Ins/Components.'
    }
  }
};
const SYSTEMS = { mac: 'Mac', windows: 'Windows' };
const isUploaded = file => fetch(file, { method: 'HEAD' }).then(response => response.ok, () => true);
async function showDownloads(files) {
  await Promise.all(Object.entries(SYSTEMS).map(async ([system, name]) => {
    const option = download.querySelector(`[data-system=${system}]`);
    const item = files[system];
    option.hidden = !item;
    if (!item) return;
    const ready = await isUploaded(item.file);
    const link = option.querySelector('a');
    // A link without an address cannot be clicked or focused.
    if (ready) link.href = item.file; else link.removeAttribute('href');
    link.querySelector('span').textContent = ready ? `Download for ${name}` : `${name} coming soon`;
    option.querySelector('p').textContent = ready ? item.install : '';
  }));
  download.hidden = false;
}
function formKind() {
  const subject = form.subject.value;
  return subject.endsWith(' early access') ? 'download' : subject.endsWith(' release') ? 'notify' : 'message';
}
function updateForm() {
  const kind = formKind();
  form.querySelector('h2').firstChild.data = FORMS[kind].title;
  form.querySelector('.submit').textContent = FORMS[kind].submit;
  form.querySelector('.message-label').textContent = kind === 'message' ? 'Message' : 'Message (optional)';
  form.message.required = kind === 'message';
}
form.subject.onchange = updateForm;
document.querySelectorAll('[data-contact]').forEach(button => button.onclick = () => {
  form.subject.value = button.dataset.contact || 'General inquiry';
  form.querySelector('[role=status]').textContent = '';
  fields.hidden = false;
  download.hidden = true;
  updateForm();
  contact.showModal();
});
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target === dialog && (e.offsetX < 0 || e.offsetX > dialog.clientWidth || e.offsetY < 0 || e.offsetY > dialog.clientHeight)) dialog.close(); };
});
form.onsubmit = async e => {
  e.preventDefault();
  const submit = form.querySelector('.submit');
  const status = form.querySelector('[role=status]');
  const report = (state, text) => { status.dataset.state = state; status.textContent = text; };
  // Remember what was sent, in case the form changes while it is sending.
  const subject = form.subject.value, kind = formKind();
  submit.disabled = true;
  report('sending', 'Sending…');
  try {
    // Netlify Forms only takes URL-encoded data.
    const body = new URLSearchParams(new FormData(form));
    body.set('form-name', 'contact');
    const response = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
    if (response.status === 400) return report('error', 'Please check your details, including the email address, and try again.');
    if (!response.ok) throw new Error();
    if (kind === 'download') {
      await showDownloads(DOWNLOADS[subject]);
      fields.hidden = true;
      form.reset();
      report('sent', 'Thanks! Your plugin is ready.');
      download.querySelector('a[href]')?.focus();
      return;
    }
    if (kind === 'notify') {
      fields.hidden = true;
      form.reset();
      report('sent', "You're on the list. We'll email you when it's out.");
      return;
    }
    form.reset();
    updateForm();
    report('sent', 'Message sent. Thanks for getting in touch.');
  } catch { report('error', 'Your message could not be sent. Please try again in a moment.'); }
  finally { submit.disabled = false; }
};

// The intro plays once per visit. CSS times it; any input skips it.
const intro = document.querySelector('#intro');
const endIntro = () => {
  intro.remove();
  document.documentElement.classList.add('intro-seen');
  try { sessionStorage.introSeen = '1'; } catch {}
};
intro.addEventListener('animationend', e => { if (e.target === intro) endIntro(); });
for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(type, endIntro, { once: true, passive: true });
if (document.documentElement.classList.contains('intro-seen')) endIntro();

// Plugin panels animate in when scrolled to.
const entrance = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('in');
    entrance.unobserve(entry.target);
  }
}, { threshold: .15 });
document.querySelectorAll('.unit').forEach(unit => entrance.observe(unit));

// SAMPLEGRAB animation: a waveform records, then becomes a clip on a DAW playlist, and loops.
const demo = document.querySelector('#demo');
if (demo) {
  const ctx = demo.getContext('2d');
  const toggle = document.querySelector('.toggle');
  const RECORDED = 3.2, PLACED = 4.2, COPIED = 4.7, STOPPED = 8.6, LOOP = 9.4; // seconds
  const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
  const mix = (a, b, m) => a + (b - a) * m;
  // A drum-loop shape: loud hits that die away
  const PEAKS = Array.from({ length: 112 }, (_, i) => {
    const noise = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
    const hit = [1, .55, .8, .45, .95, .6, .75, .5][Math.floor(i / 14)];
    return .07 + hit * Math.exp(-(i % 14) / 5.5) * (.55 + .45 * noise);
  });

  function draw(t) {
    const W = demo.clientWidth, H = demo.clientHeight, dpr = devicePixelRatio || 1;
    if (!W || !H) return;
    if (demo.width !== Math.round(W * dpr) || demo.height !== Math.round(H * dpr)) {
      demo.width = Math.round(W * dpr); demo.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const small = W < 760;
    const styles = getComputedStyle(toggle);
    const side = parseFloat(styles.right) || 20; // same margin as the page text
    const width = W - side * 2;
    const box = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
    const text = (value, x, y, size, colour, weight = 700) => {
      ctx.font = `${weight} ${size}px "Schibsted Grotesk", sans-serif`;
      ctx.textBaseline = 'middle'; ctx.fillStyle = colour; ctx.fillText(value, x, y);
    };
    const m = ease((t - RECORDED) / (PLACED - RECORDED));
    const out = 1 - ease((t - STOPPED) / (LOOP - STOPPED));

    // Playlist: ruler, track names and grid
    const ruler = small ? 18 : 24, names = small ? 66 : 150, bars = 8;
    const gridX = side + names, gridW = width - names, barW = gridW / bars;
    const first = (H - ruler) * .5, rest = (H - ruler) * .25;
    const rows = [[ruler, first, 'Sample'], [ruler + first, rest, 'Drums'], [ruler + first + rest, rest, '808']];
    const clip = (x, y, w, h, title, body, strip) => {
      const top = small ? 13 : 18;
      box(x + 1, y + 2, w - 2, h - 4, body);
      box(x + 1, y + 2, w - 2, top, strip);
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w - 4, h); ctx.clip();
      text(title, x + 7, y + 3 + top / 2, small ? 9 : 12, '#10181d');
      ctx.restore();
      return { x: x + 4, y: y + 2 + top, w: w - 8, h: h - 6 - top };
    };
    const lift = (1 - m) * 36;
    ctx.save();
    ctx.globalAlpha = m * out;
    ctx.translate(0, lift);
    box(side, 0, width, H, '#27333b');
    box(side, 0, width, ruler, '#18211f');
    for (let b = 0; b < bars; b++) {
      const x = gridX + b * barW;
      if (b % 2) box(x, ruler, barW, H - ruler, '#2c3a43');
      for (let q = 0; q < 4; q++) box(Math.round(x + q * barW / 4), ruler, 1, H - ruler, q ? '#35454f' : '#141b20');
      text(b + 1, x + 6, ruler / 2 + 1, small ? 9 : 12, '#9fb0ba');
    }
    for (const [y, h, name] of rows) {
      box(side, y, names, h, '#46565f');
      box(side, y, names, 1, '#5d6f79');
      box(side, Math.round(y + h) - 1, width, 1, '#141b20');
      text(name, side + (small ? 8 : 14), y + h / 2, small ? 11 : 15, '#eef3f5');
      ctx.beginPath(); ctx.arc(gridX - (small ? 10 : 18), y + h / 2, small ? 3 : 5, 0, 7); ctx.fillStyle = '#8be04e'; ctx.fill();
    }
    // Clips that were already in the project
    for (let b = 0; b < bars; b += 2) {
      const d = clip(gridX + b * barW, rows[1][0], barW * 2, rows[1][1], 'Drums', '#4c5a3c', '#a5bd6c');
      for (let s = 0; s < 16; s++) if ([0, 3, 4, 8, 10, 12, 15].includes(s)) box(d.x + s * d.w / 16, d.y + d.h * (s % 4 ? .55 : .2), Math.max(2, d.w / 22), Math.max(2, d.h * .2), '#dcebb4');
    }
    for (let b = 0; b < bars; b += 4) {
      const d = clip(gridX + b * barW, rows[2][0], barW * 4, rows[2][1], '808', '#5b3f58', '#c08bb8');
      [[0, .3, .5], [.32, .2, .2], [.55, .16, .5], [.75, .22, .7]].forEach(([x, w, y]) => box(d.x + x * d.w, d.y + y * d.h, w * d.w, Math.max(2, d.h * .2), '#f0d5ec'));
    }
    const body = clip(gridX, rows[0][0], barW * 4, rows[0][1], 'SAMPLEGRAB_001', '#4a6573', '#9cc0d1');
    ctx.restore();

    // The waveform: spread wide while recording, then it shrinks into the clip
    const wave = (area, shown, alpha) => {
      const step = area.w / PEAKS.length;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff';
      PEAKS.forEach((peak, i) => {
        const grown = Math.min(1, Math.max(0, shown * PEAKS.length - i) / 3);
        const h = Math.max(2, peak * area.h * grown);
        ctx.fillRect(area.x + i * step, area.y + (area.h - h) / 2, Math.max(1, step * .64), h);
      });
      ctx.globalAlpha = 1;
    };
    const pill = small ? 28 : 38;
    const stage = { x: side, y: pill + 6, w: width, h: H - pill - 6 };
    const area = {};
    for (const k in stage) area[k] = mix(stage[k], body[k] + (k === 'y' ? lift : 0), m);
    const recorded = Math.min(1, t / RECORDED);
    wave(area, recorded, out * Math.min(1, t / .25));

    // Paste it again for the second half
    const copy = ease((t - COPIED) / .3);
    if (copy) {
      ctx.globalAlpha = copy * out;
      const again = clip(gridX + barW * 4, rows[0][0], barW * 4, rows[0][1], 'SAMPLEGRAB_001', '#4a6573', '#9cc0d1');
      wave(again, 1, copy * out);
    }

    // Recording sign and record head
    const sign = 1 - ease((t - RECORDED) / .35);
    if (sign) {
      ctx.globalAlpha = sign * Math.min(1, t / .25);
      const size = small ? 13 : 17, w = small ? 104 : 140;
      box(side, 0, w, pill, '#0a0a0b');
      if (t % 1 < .6) { ctx.beginPath(); ctx.arc(side + pill / 2, pill / 2, size * .42, 0, 7); ctx.fillStyle = '#ff2320'; ctx.fill(); }
      text('REC', side + pill, pill / 2 + 1, size, '#fff', 800);
      ctx.textAlign = 'right';
      text(`0:0${(recorded * RECORDED).toFixed(1)}`, side + w - 10, pill / 2 + 1, size, '#fff', 600);
      ctx.textAlign = 'left';
      box(side + recorded * width - 2, stage.y, 3, stage.h, '#e01212');
    }

    // Playhead
    const play = (t - COPIED - .2) / (STOPPED - COPIED - .2);
    if (play > 0) {
      ctx.globalAlpha = out;
      const x = gridX + Math.min(1, play) * gridW;
      box(x - 1, ruler, 2, H - ruler, '#ff8a3c');
      ctx.beginPath(); ctx.moveTo(x - 7, ruler - 10); ctx.lineTo(x + 7, ruler - 10); ctx.lineTo(x, ruler); ctx.fillStyle = '#ff8a3c'; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Always loops from the white waveform; the button under it pauses.
  let playing = true, clock = 0, before = 0, visible = false, frame = 0;
  const run = now => {
    if (!intro.isConnected) clock = (clock + Math.min(.1, (now - before) / 1000)) % LOOP; // wait for the intro
    before = now;
    draw(clock);
    frame = playing && visible ? requestAnimationFrame(run) : 0;
  };
  const start = () => { if (playing && visible && !frame) { before = performance.now(); frame = requestAnimationFrame(run); } };
  const label = () => {
    toggle.classList.toggle('paused', !playing);
    toggle.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  };
  toggle.onclick = () => {
    playing = !playing;
    label();
    start();
  };
  label();
  new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; start(); }).observe(demo);
  new ResizeObserver(() => draw(clock)).observe(demo);
  document.fonts.ready.then(() => draw(clock));
}
