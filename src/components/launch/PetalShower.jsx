import { useEffect, useRef } from 'react';
import { createShower } from './petalSim';

// Lotus petal cut-outs (several, so the falling petals vary).
const PETALS = ['4-5', '4-6', '4-7', '4-11', '4-13', '5-4', '5-9', '5-11', '6-6', '6-10'].map((n) => `/petals/divine${n}.webp`);

/*
 * Full-screen canvas for the pushp varsha after the curtain opens: lotus petals
 * drift down and collect along the bottom edge. With reduced motion, a few petals simply rest on the floor.
 */
export default function PetalShower({ active, reduce = false, length = 9 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active || !canvasRef.current) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const images = PETALS.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });

    // size from the canvas's own box, so the floor is the bottom of the hero it sits in
    let w = canvas.clientWidth || window.innerWidth;
    let h = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    // petals spawn over the first ~45% of the length; every one has landed and settled by `length` seconds
    const shower = createShower({
      width: w,
      height: h,
      imageCount: images.length,
      staticOnly: reduce,
      duration: length * 0.45,
      finishBy: length,
    });

    const fit = () => {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    fit();

    let raf = 0;
    let running = false;
    let last = 0;
    const frame = (now) => {
      // catch up on slow/throttled frames in small, stable sub-steps (at most 1 s per frame)
      let elapsed = last ? Math.min((now - last) / 1000, 1) : 0;
      last = now;
      while (elapsed > 0) {
        const dt = Math.min(elapsed, 1 / 30);
        shower.step(dt);
        elapsed -= dt;
      }
      shower.draw(ctx, images, dpr);
      if (shower.done) running = false;
      else raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const redraw = () => shower.draw(ctx, images, dpr);

    // petals still loading when the loop stops (e.g. the static, reduced-motion scatter) get drawn on load
    images.forEach((img) => img.addEventListener('load', () => !running && redraw()));

    const onResize = () => {
      const nw = canvas.clientWidth || window.innerWidth;
      const nh = canvas.clientHeight || window.innerHeight;
      shower.resize(nw, nh);
      w = nw;
      h = nh;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      fit();
      if (!running) redraw();
    };
    window.addEventListener('resize', onResize);
    start();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [active, reduce, length]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full" aria-hidden />;
}
