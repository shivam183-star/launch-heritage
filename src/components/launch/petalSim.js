/*
 * Pushp varsha: lotus petals drift down and settle on the floor. Pretend physics, stepped by time:
 * gravity with drag (slow terminal speed), per-petal flutter, a shared slow breeze, spin, and a tumbling
 * flip (one axis scaled by cos). Each petal lands on its own line near the bottom edge, eases flat and stays,
 * so the floor collects a soft drift of petals.
 */

const G = 150; // px/s²

// small seeded RNG so the shower looks the same on every run (and in tests)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const easeOut = (x) => 1 - (1 - x) ** 3;
const SETTLE = 0.6; // seconds a landed petal takes to lie flat (see `done`)
const SAFETY = 0.25; // slack for frame steps

/**
 * @param {{ width: number, height: number, imageCount: number, count?: number, duration?: number,
 *           finishBy?: number, staticOnly?: boolean, seed?: number }} opts
 * `duration` is the spawn window; with `finishBy`, any petal that would drift down too slowly to have landed
 * and settled by then falls a little faster (early petals keep their gentle pace, the last ones hurry).
 */
export function createShower({
  width, height, imageCount, count, duration = 7, finishBy, staticOnly = false, seed = 2026,
}) {
  const rand = rng(seed);
  let w = width;
  let h = height;
  const area = Math.min(1.2, Math.max(0.55, (w * h) / (1440 * 900)));
  const n = count ?? Math.round((staticOnly ? 40 : 190) * area);
  const sizeK = Math.min(1, Math.max(0.6, w / 1440)); // smaller petals on small screens
  let t = 0;

  const petals = Array.from({ length: n }, (_, i) => {
    const far = rand() < 0.22; // smaller, fainter, slower: reads as further away
    let terminal = (far ? 62 : 78) + rand() * 44;
    const floorOff = 3 + 40 * rand() ** 1.9; // weighted toward the very bottom
    const y0 = -30 - rand() * 60;
    const spawnAt = staticOnly ? -1 : duration * (i / n) ** 1.35 + rand() * 0.25; // dense at first, then tapering
    if (finishBy && !staticOnly) {
      const left = Math.max(0.5, finishBy - SETTLE - SAFETY - spawnAt);
      terminal = Math.max(terminal, (h - floorOff - y0) / left);
    }
    const p = {
      img: Math.floor(rand() * imageCount),
      x: rand() * w,
      y: y0,
      vy: terminal, // enters from above the screen already drifting at its own pace
      drag: G / terminal,
      swayAmp: 18 + rand() * 34, // px/s of side-to-side drift
      swayFreq: 0.9 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 2.4,
      flip: rand() * Math.PI * 2,
      flipSpeed: 1.6 + rand() * 2.6,
      scale: ((far ? 0.5 : 0.75) + rand() * (far ? 0.25 : 0.5)) * sizeK,
      alpha: far ? 0.75 : 1,
      floorOff,
      spawnAt,
      landed: staticOnly,
      landedAt: staticOnly ? -10 : 0,
      restFlip: 0.55 + rand() * 0.25,
      restRot: (rand() - 0.5) * 0.9, // near-horizontal resting angle (either way round)
      fromFlip: 1,
      fromRot: 0,
    };
    if (staticOnly) {
      p.y = h - floorOff;
      p.rot = p.restRot;
      p.fromRot = p.restRot;
      p.fromFlip = p.restFlip;
    }
    return p;
  });

  const breeze = () => 16 * Math.sin(t * 0.33) + 9 * Math.sin(t * 0.87 + 1.3);

  return {
    get done() {
      return petals.every((p) => p.landed && t - p.landedAt > SETTLE);
    },

    resize(nw, nh) {
      const rx = nw / w;
      for (const p of petals) {
        p.x *= rx;
        if (p.landed) p.y = nh - p.floorOff;
      }
      w = nw;
      h = nh;
    },

    step(dt) {
      t += dt;
      const wind = breeze();
      for (const p of petals) {
        if (p.landed || t < p.spawnAt) continue;
        p.vy += (G - p.drag * p.vy) * dt;
        p.y += p.vy * dt;
        p.x += (wind + p.swayAmp * Math.cos(p.phase + t * p.swayFreq)) * dt;
        p.rot += p.rotSpeed * dt;
        p.flip += p.flipSpeed * dt;
        const floor = h - p.floorOff;
        if (p.y >= floor) {
          p.y = floor;
          p.landed = true;
          p.landedAt = t;
          p.fromFlip = Math.cos(p.flip);
          p.fromRot = p.rot;
          // settle to the lying angle closest to how it came down (no petals left standing upright)
          p.restRot += Math.PI * Math.round((p.rot - p.restRot) / Math.PI);
        }
      }
    },

    /** Draw every petal. `images` are loaded HTMLImageElements; incomplete ones are skipped. */
    draw(ctx, images, dpr) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      for (const p of petals) {
        if (!p.landed && t < p.spawnAt) continue;
        const img = images[p.img];
        if (!img || !img.complete || !img.naturalWidth) continue;
        let flip;
        let rot;
        if (p.landed) {
          const k = easeOut(Math.min(1, (t - p.landedAt) / 0.5));
          flip = p.fromFlip + (p.restFlip * Math.sign(p.fromFlip || 1) - p.fromFlip) * k;
          rot = p.fromRot + (p.restRot - p.fromRot) * k;
        } else {
          flip = Math.cos(p.flip);
          rot = p.rot;
        }
        // never fully edge-on (a petal has some thickness)
        flip = Math.sign(flip || 1) * Math.max(Math.abs(flip), 0.12);
        const iw = img.naturalWidth * p.scale;
        const ih = img.naturalHeight * p.scale;
        ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
        ctx.rotate(rot);
        ctx.scale(1, flip);
        ctx.globalAlpha = p.alpha * (p.landed ? 1 : Math.min(1, (t - p.spawnAt) / 0.4));
        ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      }
      ctx.globalAlpha = 1;
    },
  };
}
