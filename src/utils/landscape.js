// World coordinates: x across the valley, z upstream along the flight path.
const { sin, cos, exp, abs, max, min } = Math;
const spacing = 0.65;
const far = 195;
const haze = Array.from({ length: far + 1 }, (_, depth) => {
  const t = min(1, depth / 150);
  return `rgb(${9 + 7 * t}, ${22 + 14 * t}, ${33 + 15 * t})`;
});
const bell = x => exp(-x * x);
const river = z => 5 * sin(z * 0.073) + 3 * sin(z * 0.155 + 1.8) + 7 * sin(z * 0.029);
const cameraX = z => 4 * sin(z * 0.073) + 5 * sin(z * 0.029);

// Two ledges per lake cycle. The camera climbs gradually before each lip.
const ledgeInterval = Math.PI / 0.05;
const firstLedge = 18;
const drop = 3.4;
const level = z => Math.floor((z - firstLedge) / ledgeInterval + 1) * drop;
function flightLevel(z) {
  const stage = Math.round((z - firstLedge) / ledgeInterval);
  const offset = z - firstLedge - stage * ledgeInterval;
  const t = max(0, min(1, (offset + 24) / 32));
  return drop * (stage + t * t * (3 - 2 * t));
}

// Integrate travel time along the channel. A larger time per unit distance
// near the lake center makes the same moving highlight slow down there.
function travelTime(z) {
  const phase = (z - 41) * 0.05;
  return 1.25 * z + 15 * sin(phase) + 2.5 * sin(2 * phase);
}

function crossSection(index) {
  const z = index * spacing;
  const center = river(z);
  const lake = bell(3.5 * sin((z - 41) * 0.025));
  const radius = 1.1 + 0.35 * sin(z * 0.32) + 7.2 * lake;
  const left = center - radius * (1 + 0.15 * sin(z * 0.6));
  const right = center + radius * (1 + 0.13 * cos(z * 0.47));
  const heights = new Path2D();
  const slopes = new Path2D();
  const elevation = level(z);
  const lip = elevation - level(z - spacing) > 1;

  // Sample densely near the river and more sparsely out toward distant ridges.
  for (const side of [-1, 1]) {
    const bank = side < 0 ? left : right;
    const range = (z + side * 37) / 146;
    const cluster = Math.round(range);
    const peakZ = (range - cluster) * 146;
    const peakX = 28 + 9 * sin(cluster * 23 + side);
    const summit = 20 + 7 * cos(cluster * 11 + side);
    heights.moveTo(bank, 0);
    slopes.moveTo(bank, lip ? drop + 1 : 0);
    slopes.lineTo(bank, 0);
    let edge = bank;
    for (let i = 1; i <= 106; i++) {
      const inland = 4.7 * Math.sinh(i / 21);
      const x = bank + side * inland;
      edge = x;
      const fold = sin(x * 0.35 + z * 0.13) + 0.45 * cos(x * 0.81 - z * 0.33);
      const hills = 3.6 + 1.5 * sin(x * 0.22 + z * 0.09) + 1.4 * cos(x * 0.11 - z * 0.18) + fold;
      const ridge = abs(x) - peakX + 2.2 * fold;
      const mountain = summit * exp(-Math.hypot(ridge / 13, peakZ / 17))
        + 10 * bell((ridge - 14) / 11) * bell((peakZ + 13) / 19);
      const foothills = min(1, abs(x - cameraX(z)) / 22);
      const height = (1 - exp(-inland / 4)) * (max(0.3, hills) + foothills ** 2 * mountain);
      heights.lineTo(x, -height);
      slopes.lineTo(x, -height);
    }
    slopes.lineTo(edge, lip ? drop + 1 : 0);
  }

  return { heights, slopes, left, right, elevation, time: travelTime(z), lip, lake };
}

// Coordinates stay in the near row's projection so the current follows both
// banks exactly, even through a turn or a change of elevation.
function drawWater(ctx, row, back, depth, eyeX, altitude, scale, light, seconds) {
  const shrink = depth / (depth + spacing);
  const left = eyeX + (back.left - eyeX) * shrink;
  const right = eyeX + (back.right - eyeX) * shrink;
  const y = altitude * (shrink - 1) - (back.elevation - row.elevation) * shrink;
  const fall = back.lip;
  const width = row.right - row.left;
  const pixel = 1 / scale;
  ctx.beginPath();
  ctx.moveTo(row.left, 0);
  ctx.lineTo(left, y);
  ctx.lineTo(right, y);
  ctx.lineTo(row.right, 0);
  ctx.globalAlpha = light * (fall ? 0.8 : 0.56);
  ctx.fillStyle = fall ? "#176582" : "#07344d";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(row.left, 0);
  ctx.lineTo(left, y);
  ctx.moveTo(row.right, 0);
  ctx.lineTo(right, y);
  ctx.globalAlpha = light * 0.72;
  ctx.strokeStyle = "#79e4f6";
  ctx.lineWidth = pixel;
  ctx.stroke();
  if (depth > 100) return;

  // Stagger the lanes and leave the edges slower than the main channel.
  const lanes = fall ? 23 : 11;
  ctx.beginPath();
  for (let j = 0; j < lanes; j++) {
    const lane = (j + 0.5 + 0.28 * sin(j * 21)) / lanes;
    const nearX = row.left + lane * width;
    const farX = left + lane * (right - left);
    if (fall) {
      const phase = (seconds * (0.84 + j % 5 * 0.08) + j * 0.618) % 1;
      const head = min(1, phase * 1.35) ** 2;
      const tail = max(0, phase * 1.35 - 0.35) ** 2;
      ctx.moveTo(farX + (nearX - farX) * tail, y * (1 - tail));
      ctx.lineTo(farX + (nearX - farX) * head, y * (1 - head));
      continue;
    }
    const speed = 0.65 + 0.46 * sin(lane * Math.PI);
    const cycle = 3.4 + 0.8 * sin(j * 13);
    const phase = (row.time + seconds * speed + j * 7.13) % cycle;
    const span = back.time - row.time;
    const end = (cycle - phase) / span;
    const start = end - (0.52 + 0.22 * sin(j * 23)) / span;
    if (start >= 1) continue;
    const a = max(0, start), b = min(1, end);
    const dx = farX - nearX;
    if (row.lake < 0.25 && j % 3 !== 1) {
      ctx.moveTo(nearX + dx * a, y * a);
      ctx.lineTo(nearX + dx * b, y * b);
    } else if (start >= 0) {
      // Reflections widen and drift across the calmer lake surface.
      const shimmer = sin(j * 15 + seconds * 1.6);
      const ripple = min(width * 0.021, (5 + 3 * shimmer) * pixel);
      const mid = nearX + dx * a + width * 0.017 * shimmer;
      ctx.moveTo(mid - ripple, y * a);
      ctx.lineTo(mid + ripple, y * a);
    }
  }
  ctx.strokeStyle = fall ? "#c2faff" : "#51d5ef";
  ctx.globalAlpha = light * (fall ? 0.9 : 0.55);
  ctx.lineWidth = pixel * (fall ? 1.5 : 1);
  ctx.stroke();

  if (fall) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    for (let j = 0; j < 38; j++) {
      const phase = (seconds * 1.35 + j * 0.713) % 1;
      const x = row.left + width * (j + 0.5) / 38;
      const lift = -0.22 * phase * (1 - phase) * (2 + sin(j * 13));
      ctx.moveTo(x - pixel, lift);
      ctx.lineTo(x + pixel, lift);
    }
    ctx.stroke();
  }
}

export function createLandscape(ctx) {
  const rows = new Map();
  let width, height, focal, horizon, ratio, sky, dawn, mist;
  function resize(w, h, dpr = 1) {
    width = max(1, w);
    height = max(1, h);
    ratio = min(dpr, 1.5, 2200 / width, 1500 / height);
    ctx.canvas.width = Math.round(width * ratio);
    ctx.canvas.height = Math.round(height * ratio);
    focal = min(height * 0.82, width * 0.97);
    horizon = min(height * 0.135, 98);
    sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#070e18");
    sky.addColorStop(horizon / height, "#1e3e4b");
    sky.addColorStop(0.35, "#0b1b27");
    sky.addColorStop(1, "#060f18");
    dawn = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    dawn.addColorStop(0, "#ffe7b0");
    dawn.addColorStop(0.09, "#f8bb85bc");
    dawn.addColorStop(0.34, "#dc897554");
    dawn.addColorStop(0.72, "#637ac426");
    dawn.addColorStop(1, "#637ac400");
    mist = ctx.createLinearGradient(0, -1, 0, 1);
    mist.addColorStop(0, "#7ac8df00");
    mist.addColorStop(0.52, "#7ac8df45");
    mist.addColorStop(1, "#7ac8df00");
  }

  function draw(distance, pan = 0, tilt = 0, seconds = 0, ambient = 0) {
    const nearRow = Math.floor(distance / spacing) + 1;
    const farRow = Math.ceil((distance + far) / spacing);
    for (const index of rows.keys()) {
      if (index < nearRow || index > farRow) rows.delete(index);
    }
    const eyeX = cameraX(distance) + pan * 0.9;
    const eyeY = flightLevel(distance) + 11 + 0.8 * sin(distance * 0.058);
    const skyline = horizon + tilt * 14 + ambient * (height * 0.29 - horizon);
    const rise = skyline - horizon;
    ctx.setTransform(ratio, 0, 0, ratio, 0, rise * ratio);
    ctx.fillStyle = sky;
    ctx.fillRect(0, -rise, width, height);
    const sunX = width * (0.53 + 0.09 * sin(seconds / 84)) - eyeX * focal / far;
    if (ambient > 0.001) {
      ctx.setTransform(width * 0.5 * ratio, 0, 0, height * 0.36 * ratio, sunX * ratio, (skyline - focal * 0.03) * ratio);
      ctx.globalAlpha = ambient * (0.84 + 0.06 * sin(seconds / 19));
      ctx.fillStyle = dawn;
      ctx.fillRect(-1, -1, 2, 2);
    }

    // Project fixed world slices from back to front. Each nearer slope masks
    // contours behind it, including any water upstream of the bend.
    for (let i = farRow; i >= nearRow; i--) {
      const depth = i * spacing - distance;
      if (depth < 0.5) break;
      // Draw haze between the distant peaks and the foreground silhouettes.
      if (ambient > 0.001 && depth <= 81 && depth + spacing > 81) {
        ctx.setTransform(width * ratio, 0, 0, height * ratio * 0.19, 0, skyline * ratio);
        ctx.globalAlpha = ambient * (0.65 + 0.13 * sin(seconds / 14));
        ctx.fillStyle = mist;
        ctx.fillRect(0, -1, 1, 2);
      }
      if (!rows.has(i)) rows.set(i, crossSection(i));
      const row = rows.get(i);
      const scale = focal / depth;
      const x = width / 2 - eyeX * scale;
      const altitude = eyeY - row.elevation;
      const y = skyline + altitude * scale;
      const pixels = ratio * scale;
      const fog = max(0, min(1, (far - depth) / 55));
      const light = fog / (1 + depth * 0.018);
      ctx.setTransform(pixels, 0, 0, pixels, x * ratio, y * ratio);
      ctx.fillStyle = haze[Math.min(far, Math.round(depth))];
      ctx.globalAlpha = fog;
      ctx.fill(row.slopes);
      if (row.lip) {
        ctx.save();
        ctx.strokeStyle = "#6ca5b9";
        ctx.lineWidth = 0.85 / scale;
        for (let band = 1; band <= 6; band++) {
          ctx.translate(0, drop / 7);
          ctx.globalAlpha = light * (0.38 - band * 0.04);
          ctx.stroke(row.heights);
        }
        ctx.restore();
      }
      ctx.globalAlpha = light * (i % 5 === 0 ? 0.68 : 0.34);
      ctx.strokeStyle = "#7cc9cf";
      ctx.lineWidth = (i % 5 === 0 ? 1.25 : 0.9) / scale;
      ctx.stroke(row.heights);

      const back = rows.get(i + 1);
      if (back && skyline + (eyeY - back.elevation) * focal / (depth + spacing) <= height + 2) {
        drawWater(ctx, row, back, depth, eyeX, altitude, scale, light, seconds);
      }
    }
    ctx.globalAlpha = 1;
  }
  return { resize, draw };
}
