const { PI, max, min, sin } = Math;

export const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
export const rgb = color => `rgb(${color.map(Math.round).join(",")})`;

// Blue hour is the base between starlight, warm low-angle sunlight and full day.
export function palette({ night, day, warmth, moonlight, sun }) {
  const color = (dark, twilight, golden, noon) =>
    mix(mix(mix(twilight, dark, night), golden, warmth), noon, day);
  const evening = 0.5 - 0.5 * sin(sun.azimuth * PI / 180);
  return {
    zenith: color([3, 7, 23], [17, 31, 70], [39, 64, 101], [12, 80, 134]),
    middle: color([9, 22, 51], [69, 80, 138], mix([157, 122, 138], [191, 100, 106], evening), [60, 155, 196]),
    horizon: color([29, 61, 91], [240, 144, 128], mix([255, 189, 117], [255, 153, 82], evening), [184, 229, 236]),
    cloud: color([50, 67, 99], [157, 121, 170], [255, 184, 132], [246, 252, 255]),
    near: color([5, 12, 26], [14, 22, 42], [30, 34, 50], [12, 42, 54]),
    far: color([15, 32, 57], [54, 56, 95], [106, 76, 88], [53, 110, 132]),
    contour: color(mix([78, 115, 172], [121, 176, 217], moonlight),
      [137, 150, 212], [222, 165, 134], [128, 226, 221]),
    highlight: color([166, 215, 255], [249, 167, 145], [255, 210, 138], [255, 249, 204]),
    water: color([11, 47, 84], [58, 79, 137], [136, 104, 111], [9, 127, 168]),
  };
}

function surface(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}

// Repeatable textures keep the sky stable on resize and when motion is reduced.
function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function glow(ctx, x, y, w, h, color, strength) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.22, color + "88");
  gradient.addColorStop(0.55, color + "29");
  gradient.addColorStop(1, color + "00");
  ctx.globalAlpha *= strength;
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function starField(width, height, ratio) {
  const stars = surface(Math.ceil(width * ratio), Math.ceil(height * ratio));
  stars.scale(ratio, ratio);
  const random = randomSequence(298);
  // A faint, uneven band behind the bright stars.
  for (let i = 0; i < 34; i++) {
    const t = random();
    glow(stars, width * (0.25 + 0.48 * t), height * (t + 0.16 * random() - 0.08),
      width * (0.08 + 0.16 * random()), height * 0.48, i % 2 ? "#697aea" : "#449bcc", 0.04);
  }
  const count = min(1800, width * height / 540);
  const bright = [];
  for (let i = 0; i < count * 2; i++) {
    const y = random() * height;
    const dust = i > count;
    const x = width * (dust ? 0.25 + 0.48 * y / height + 0.19 * (random() - random()) : random());
    const r = dust ? 0.25 : 0.22 + 0.94 * random() ** 5;
    stars.globalAlpha = (0.35 + random() * 0.65) * (1 - (y / height) ** 3);
    stars.fillStyle = i % 7 ? "#cfe6ff" : "#ffdcad";
    stars.beginPath();
    stars.arc(x, y, r, 0, PI * 2);
    stars.fill();
    if (r > 1) {
      glow(stars, x, y, 5, 5, "#afdafe", 0.42);
      bright.push({ x, y, opacity: stars.globalAlpha });
    }
  }
  return { canvas: stars.canvas, bright };
}

// Build a seamless cloud mask once. Blend successively finer noise on the
// canvas, then keep the dense parts, with wispy edges and gaps between banks.
function cloudMask() {
  const w = 768, h = 192;
  const mask = surface(w, h);
  const random = randomSequence(964);
  for (let size = 8; size <= 256; size *= 2) {
    const grid = surface(size + 1, size / 2);
    const pixels = grid.createImageData(size + 1, size / 2);
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = (i / 4) % (size + 1) === size ? pixels.data[i - size * 4] : random() * 255;
      pixels.data[i + 3] = 255;
    }
    grid.putImageData(pixels, 0, 0);
    mask.globalAlpha = (8 / size) ** 0.85;
    mask.drawImage(grid.canvas, -w / (2 * size), 0, w + w / size, h);
  }
  const pixels = mask.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const y = i / pixels.data.length;
    pixels.data[i + 3] = max(0, (pixels.data[i] - 128) * 5) * sin(PI * y);
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 255;
  }
  mask.putImageData(pixels, 0, 0);
  return mask;
}

function drawMoon(ctx, x, y, r, moon) {
  const { visibility, rotation, fraction } = moon;
  if (!visibility || fraction < 0.01) return;
  ctx.save();
  ctx.globalAlpha *= visibility;
  glow(ctx, x, y, r * 9, r * 9, "#89c9ff", 0.42 * fraction);
  glow(ctx, x, y, r * 2, r * 2, "#b3deff", 0.5 * fraction);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, PI * 2);
  ctx.fillStyle = "#192e49";
  const opacity = ctx.globalAlpha;
  ctx.globalAlpha *= visibility;
  ctx.fill();
  ctx.globalAlpha = opacity;
  // One circular limb and one elliptical terminator, from crescent to full.
  const terminator = 1 - 2 * fraction;
  ctx.beginPath();
  ctx.arc(0, 0, r, -PI / 2, PI / 2);
  ctx.ellipse(0, 0, Math.abs(terminator) * r, r, 0, PI / 2, -PI / 2, terminator > 0);
  const disk = ctx.createRadialGradient(r * 0.27, -r * 0.15, 0, 0, 0, r);
  disk.addColorStop(0, "#fcfeff");
  disk.addColorStop(1, "#bbdcf5");
  ctx.fillStyle = disk;
  ctx.fill();
  ctx.clip();
  for (const [x, y, size] of [[-0.46,-0.22,0.36], [-0.19,-0.43,0.27], [0.31,-0.2,0.25],
    [0.52,0.09,0.21], [-0.37,0.47,0.16], [0.74,-0.26,0.12]]) {
    glow(ctx, x * r, y * r, r * size * 1.3, r * size, "#5484ad", 0.36);
  }
  ctx.restore();
}

export function createSky(ctx) {
  let stars, clouds, pattern, lastTint;
  return function drawSky(width, height, ratio, skyline, seconds, opacity, light, colors) {
    const { sun, moon, warmth, day } = light;
    const span = height * 0.36;
    const radius = min(height * 0.023, width * 0.033);
    const level = skyline - min(width, height) * 0.028;
    // Leave room below the toolbar on narrow screens, even at high noon.
    const arc = width < 640 ? max(span * 0.44, min(span * 0.74, level - 82 - radius)) : span * 0.74;
    const y = body => level - arc * body.lift;
    const x = width * sun.x;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = opacity;
    // Below the horizon the river and banks need a dark ground plane, since
    // the water slices are translucent and gaps open between contour lines.
    const sky = ctx.createLinearGradient(0, skyline - span, 0, skyline + span * 0.25);
    sky.addColorStop(0, rgb(colors.zenith));
    sky.addColorStop(0.46, rgb(colors.middle));
    sky.addColorStop(0.76, rgb(colors.horizon));
    sky.addColorStop(1, rgb(colors.near));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, skyline);
    ctx.clip();
    if (light.stars > 0) {
      stars ??= starField(width, span, ratio);
      ctx.globalAlpha = opacity * light.stars;
      const top = skyline - span;
      ctx.drawImage(stars.canvas, 0, top, width, span);
      ctx.fillStyle = "#ffffff";
      for (const star of stars.bright) {
        const twinkle = sin(star.x + seconds * (0.8 + star.y / span));
        ctx.globalAlpha = opacity * light.stars * star.opacity * (0.45 + 0.4 * twinkle);
        ctx.fillRect(star.x - 0.75, star.y + top - 0.75, 1.5, 1.5);
      }
      ctx.globalAlpha = opacity;
    }
    drawMoon(ctx, width * moon.x, y(moon), radius * 0.9, moon);
    if (light.clouds > 0) {
      glow(ctx, x, level, width * 0.53, span, "#ff9c5b", warmth * 0.76);
      if (sun.altitude > -5) {
        glow(ctx, x, y(sun), radius * 16, radius * 13, "#fffad7", light.sunlight * 0.72);
        glow(ctx, x, y(sun), radius * 4, radius * 4, "#fffad7", light.sunlight);
        ctx.globalAlpha = opacity * light.sunlight;
        ctx.fillStyle = "#fffde6";
        ctx.beginPath();
        ctx.arc(x, y(sun), radius, 0, PI * 2);
        ctx.fill();
      }
      clouds ??= cloudMask();
      const tint = rgb(colors.cloud);
      if (lastTint !== tint) {
        lastTint = tint;
        clouds.globalAlpha = 1;
        clouds.globalCompositeOperation = "source-in";
        clouds.fillStyle = tint;
        clouds.fillRect(0, 0, clouds.canvas.width, clouds.canvas.height);
        pattern = ctx.createPattern(clouds.canvas, "repeat-x");
      }
      for (const layer of [1, 2]) {
        const w = max(width, span * 4) / layer;
        const h = span * (layer === 1 ? 1.12 : 0.43);
        const offset = (seconds * (layer === 1 ? 3.5 : 1.1) + 0.35 * w * layer) % w;
        ctx.save();
        ctx.globalAlpha = opacity * light.clouds * (0.38 + 0.26 * day) / layer;
        ctx.translate(offset, skyline - h);
        ctx.scale(w / clouds.canvas.width, h / clouds.canvas.height);
        ctx.fillStyle = pattern;
        ctx.fillRect(-clouds.canvas.width, 0, clouds.canvas.width * (layer + 1), clouds.canvas.height);
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };
}
