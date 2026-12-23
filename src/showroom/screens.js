// What the devices show. Each project gets a title card in its own colour.
// Give a project a `screen` image in content.js and that screenshot is shown instead.

const FACE = '"Archivo Variable", "Arial Black", system-ui, sans-serif';

function type(c, weight, size, wide = false) {
  c.font = `${weight} ${size}px ${FACE}`;
  if ('fontStretch' in c) c.fontStretch = wide ? 'expanded' : 'normal';
  if ('letterSpacing' in c) c.letterSpacing = wide ? `${-size * 0.02}px` : '0px';
}

function wrap(c, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Draws text at the largest size (up to `max`) whose longest word still fits, and returns the y after it.
function headline(c, text, x, y, maxWidth, max, min, leading = 1.02) {
  let size = max;
  for (; size > min; size -= 4) {
    type(c, 800, size, true);
    if (text.split(' ').every((w) => c.measureText(w).width <= maxWidth) && wrap(c, text, maxWidth).length <= 3) break;
  }
  type(c, 800, size, true);
  const lines = wrap(c, text, maxWidth);
  for (const [i, ln] of lines.entries()) c.fillText(ln, x, y + size * 0.82 + i * size * leading);
  return y + lines.length * size * leading;
}

function pills(c, labels, x, y, { size, fill, stroke, color, maxWidth }) {
  type(c, 600, size);
  let cx = x;
  let cy = y;
  const padX = size * 0.75;
  const height = size * 2;
  for (const label of labels) {
    const w = c.measureText(label).width + padX * 2;
    if (cx > x && cx + w > x + maxWidth) {
      cx = x;
      cy += height + size * 0.5;
    }
    c.beginPath();
    c.roundRect(cx, cy, w, height, height / 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = 2.5;
      c.strokeStyle = stroke;
      c.stroke();
    }
    c.fillStyle = color;
    c.fillText(label, cx + padX, cy + height / 2 + size * 0.36);
    cx += w + size * 0.5;
  }
  return cy + height;
}

function cover(c, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  c.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

const address = (item) =>
  item.links?.find((l) => l.type === 'site')?.label ?? item.name.toLowerCase().replaceAll(' ', '');

export function drawBrowser(canvas, item, color, images = {}) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const bar = 76;
  c.textBaseline = 'alphabetic';

  // Window chrome
  c.fillStyle = '#f3f4f6';
  c.fillRect(0, 0, W, bar);
  c.fillStyle = '#c6c9d0';
  for (const x of [42, 76, 110]) {
    c.beginPath();
    c.arc(x, bar / 2, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(172, 17, 720, 42, 21);
  c.fill();
  type(c, 500, 22);
  c.fillStyle = '#3c4048';
  c.fillText(address(item), 198, 46);

  if (images.screen) {
    cover(c, images.screen, 0, bar, W, H - bar);
    return;
  }

  // Title card
  c.fillStyle = color.tint;
  c.fillRect(0, bar, W, H - bar);

  // With a phone standing in front, the right-hand side is hidden, so the swatch is left out.
  const panelX = W - 470;
  if (!images.shared) {
    c.fillStyle = color.deep;
    c.beginPath();
    c.roundRect(panelX, bar + 56, 414, H - bar - 112, 30);
    c.fill();
    c.save();
    c.clip();
    if (images.photo) cover(c, images.photo, panelX, bar + 56, 414, H - bar - 112);
    else {
      type(c, 800, 460, true);
      c.fillStyle = color.glow;
      c.fillText(item.name[0], panelX + 28, H - 110);
    }
    c.restore();
  }

  const x = 64;
  const textW = panelX - x - 56;
  c.fillStyle = color.deep;
  let y = headline(c, item.name, x, bar + 96, textW, 128, 64);
  type(c, 500, 38);
  for (const [i, ln] of wrap(c, item.kind, textW).entries()) c.fillText(ln, x, y + 50 + i * 48);
  pills(c, item.facts.slice(0, 3), x, H - 230, {
    size: 30,
    stroke: color.deep,
    color: color.deep,
    maxWidth: textW,
  });
}

export function drawPhone(canvas, item, color, images = {}) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  c.textBaseline = 'alphabetic';

  if (images.screen && images.ownStatusBar) {
    // An app screenshot: it already has its clock and battery, so it fills the screen.
    cover(c, images.screen, 0, 0, W, H);
  } else if (images.screen) {
    // A mobile-website capture: a strip in the page's own top colour keeps the camera cut-out off its header.
    const strip = 92;
    c.drawImage(images.screen, 0, 0, 1, 1, 0, 0, W, strip);
    cover(c, images.screen, 0, strip, W, H - strip);
  } else {
    c.fillStyle = color.deep;
    c.fillRect(0, 0, W, H);

    const x = 48;
    let y = 150;
    if (images.photo) {
      c.save();
      c.beginPath();
      c.roundRect(x, y, W - x * 2, W - x * 2, 40);
      c.clip();
      cover(c, images.photo, x, y, W - x * 2, W - x * 2);
      c.restore();
      y += W - x * 2 + 30;
    } else {
      type(c, 800, 420, true);
      c.fillStyle = color.glow;
      c.fillText(item.name[0], x - 14, y + 360);
      y += 440;
    }

    c.fillStyle = '#ffffff';
    y = headline(c, item.name, x, y, W - x * 2, 84, 44);
    type(c, 500, 36);
    c.globalAlpha = 0.86;
    for (const [i, ln] of wrap(c, item.kind, W - x * 2).entries()) c.fillText(ln, x, y + 44 + i * 46);
    c.globalAlpha = 1;

    const stores = (item.links ?? [])
      .filter((l) => l.type === 'play' || l.type === 'appstore')
      .map((l) => (l.type === 'play' ? 'Google Play' : 'App Store'));
    const labels = stores.length ? [...new Set(stores)] : item.facts.slice(0, 2);
    pills(c, labels, x, H - 270, {
      size: 32,
      fill: stores.length ? '#ffffff' : null,
      stroke: stores.length ? null : 'rgba(255,255,255,0.7)',
      color: stores.length ? color.deep : '#ffffff',
      maxWidth: W - x * 2,
    });
  }

  // Camera cut-out and home bar
  c.fillStyle = '#050608';
  c.beginPath();
  c.roundRect(W / 2 - 84, 30, 168, 46, 23);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.beginPath();
  c.roundRect(W / 2 - 110, H - 34, 220, 9, 5);
  c.fill();
}
