// World coordinates: x across the valley, z along the flight path, sea level at 0.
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

function crossSection(index) {
  const z = index * spacing;
  const center = river(z);
  const lake = bell(3.5 * sin((z - 41) * 0.025));
  const radius = 1.1 + 0.35 * sin(z * 0.32) + 7.2 * lake;
  const left = center - radius * (1 + 0.15 * sin(z * 0.6));
  const right = center + radius * (1 + 0.13 * cos(z * 0.47));
  const heights = new Path2D();
  const slopes = new Path2D();
  const water = new Path2D();
  const glints = new Path2D();

  // Sample densely near the river and more sparsely out toward distant ridges.
  for (const side of [-1, 1]) {
    const bank = side < 0 ? left : right;
    const range = (z + side * 37) / 146;
    const cluster = Math.round(range);
    const peakZ = (range - cluster) * 146;
    const peakX = 28 + 9 * sin(cluster * 23 + side);
    const summit = 20 + 7 * cos(cluster * 11 + side);
    heights.moveTo(bank, 0);
    slopes.moveTo(bank, 0);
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
    slopes.lineTo(edge, 0);
  }

  water.moveTo(left, 0);
  water.lineTo(right, 0);
  for (let j = 1; j <= 3; j++) {
    const start = left + (right - left) * (0.44 + 0.43 * sin(index * 35.4 + j * 8));
    glints.moveTo(start, 0);
    glints.lineTo(start + (right - left) * 0.08, 0);
  }
  return { heights, slopes, water, glints, left, right };
}

export function createLandscape(ctx) {
  const rows = new Map();
  let width, height, focal, horizon, ratio, sky;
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
  }

  function draw(distance, pan = 0, tilt = 0) {
    const nearRow = Math.floor(distance / spacing) + 1;
    const farRow = Math.ceil((distance + far) / spacing);
    for (const index of rows.keys()) {
      if (index < nearRow || index > farRow) rows.delete(index);
    }
    const eyeX = cameraX(distance) + pan * 0.9;
    const eyeY = 11 + 0.8 * sin(distance * 0.058);
    const skyline = horizon + tilt * 14;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Project fixed world slices from back to front. Each nearer slope masks
    // contours behind it, while the flat channel catches cyan reflections.
    for (let i = farRow; i >= nearRow; i--) {
      const depth = i * spacing - distance;
      if (depth < 0.5) break;
      if (!rows.has(i)) rows.set(i, crossSection(i));
      const row = rows.get(i);
      const scale = focal / depth;
      const x = width / 2 - eyeX * scale;
      const y = skyline + eyeY * scale;
      const pixels = ratio * scale;
      const fog = max(0, min(1, (far - depth) / 55));
      const light = fog / (1 + depth * 0.018);
      ctx.setTransform(pixels, 0, 0, pixels, x * ratio, y * ratio);
      ctx.fillStyle = haze[Math.min(far, Math.round(depth))];
      ctx.globalAlpha = fog;
      ctx.fill(row.slopes);
      ctx.globalAlpha = light * (i % 5 === 0 ? 0.68 : 0.34);
      ctx.strokeStyle = "#7cc9cf";
      ctx.lineWidth = (i % 5 === 0 ? 1.25 : 0.9) / scale;
      ctx.stroke(row.heights);

      // The near end may already be offscreen while the bank still crosses the frame.
      if (skyline + eyeY * focal / (depth + spacing) > height + 2) continue;
      ctx.globalAlpha = light * 0.48;
      ctx.strokeStyle = "#36caed";
      ctx.lineWidth = 1 / scale;
      ctx.stroke(row.water);
      ctx.strokeStyle = "#a5f7ff";
      ctx.globalAlpha = light * (0.45 + 0.22 * sin(i + distance * 2));
      ctx.stroke(row.glints);
      const back = rows.get(i + 1);
      if (back) {
        const shrink = depth / (depth + spacing);
        ctx.beginPath();
        for (const bank of ["left", "right"]) {
          ctx.moveTo(row[bank], 0);
          ctx.lineTo(eyeX + (back[bank] - eyeX) * shrink, eyeY * (shrink - 1));
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  return { resize, draw };
}
