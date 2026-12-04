import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { createCloth } from './clothCurtain';
import PetalShower from './PetalShower';
import './CurtainRaiser.css';

/*
 * Stage-curtain reveal for the launch page.
 *
 * Closed: two wine velvet curtains and a gold-fringed valance cover the screen, with an "Inaugurate" button.
 * On click: the shankh sounds and the curtains are slowly drawn back like PowerPoint's Curtains transition
 * (top first, hem trailing, folds deepening, a settling sway), ending as narrow drapes tied back at each edge.
 * The valance lifts away and `onReveal` fires part-way through so the page content rises as they part.
 *
 * The cloth is drawn with WebGL (clothCurtain.js). Without WebGL, or with reduced motion, simpler CSS drapes
 * (the Drape component below) do the same job.
 *
 * Assets (public/launch/):
 *  - curtain-wine.webp: velvet texture generated for this page.
 *  - shankh.mp3: copyright-free shankh naad (three blasts, ~20 s), re-encoded for the web from the
 *    original supplied file.
 */

const TEXTURE = '/launch/curtain-wine.webp';
const SHANKH = '/launch/shankh.mp3';
const TEXTURE_ASPECT = 1.6; // width / height of the texture

// Inner-edge shapes; both have 7 points so the clip-path can tween. The open shape pinches into a tied waist.
const LEFT = {
  closed: 'polygon(0% 0%, 100% 0%, 100% 30%, 100% 62%, 100% 80%, 100% 100%, 0% 100%)',
  open: 'polygon(0% 0%, 100% 0%, 86% 30%, 44% 62%, 60% 80%, 74% 100%, 0% 100%)',
};
const RIGHT = {
  closed: 'polygon(100% 0%, 0% 0%, 0% 30%, 0% 62%, 0% 80%, 0% 100%, 100% 100%)',
  open: 'polygon(100% 0%, 0% 0%, 14% 30%, 56% 62%, 40% 80%, 26% 100%, 100% 100%)',
};

const EASE = [0.65, 0, 0.35, 1];

// Cloth timing (seconds): a slow, ceremonial pull that starts just after the first shankh note.
const CLOTH_START = 0.8;
const CLOTH_DURATION = 8.5;

// Gentle ease (low peak speed) so the cloth glides rather than snaps.
const easeInOutSine = (r) => -(Math.cos(Math.PI * r) - 1) / 2;

const hasWebGL = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl');
  } catch {
    return false;
  }
};

/** Gold rope + tassel across a gathered drape (used with the WebGL cloth). */
function TieBack({ side, width, show }) {
  const left = side === 'left';
  return (
    <motion.span
      className={`curtain-tie absolute top-[60%] ${left ? 'left-0' : 'right-0'}`}
      style={{ width }}
      initial={false}
      animate={{ opacity: show ? 1 : 0 }}
      transition={{ duration: 0.8 }}
      aria-hidden
    >
      <span className="curtain-tie__rope" />
      <span className={`curtain-tie__tassel ${left ? 'right-0' : 'left-0'}`} />
    </motion.span>
  );
}

function Drape({ side, phase, finalWidth, height, reduce }) {
  const left = side === 'left';
  const shape = left ? LEFT : RIGHT;
  const opened = phase !== 'closed';
  const texW = height * TEXTURE_ASPECT;
  const t = reduce ? { duration: 0.3 } : { duration: 6, delay: 0.8, ease: EASE };

  return (
    <motion.div
      className={`absolute top-0 bottom-0 ${left ? 'left-0' : 'right-0'} ${opened ? 'pointer-events-none' : 'pointer-events-auto'}`}
      style={{ filter: `drop-shadow(${left ? 10 : -10}px 0 22px rgb(10 0 3 / 0.5))` }}
      initial={false}
      animate={{ width: opened ? finalWidth : '51vw' }}
      transition={t}
    >
      <motion.div
        className="curtain-drape absolute inset-0"
        initial={false}
        animate={{
          clipPath: opened ? shape.open : shape.closed,
          // folds bunch up as the fabric gathers
          backgroundSize: opened ? `${texW * 0.32}px 100%` : `${texW}px 100%`,
        }}
        transition={
          reduce
            ? t
            : {
                // slide apart with straight edges first, then pinch into the tie-back near the end
                clipPath: { duration: 3.8, delay: 3, ease: EASE },
                backgroundSize: t,
              }
        }
        style={{
          backgroundImage: `url(${TEXTURE})`,
          backgroundRepeat: 'repeat-x',
          backgroundPosition: left ? 'left top' : 'right top',
        }}
      >
        {/* shadow where the two curtains meet / along the gathered edge */}
        <span
          className={`absolute inset-y-0 w-16 ${left ? 'right-0 bg-gradient-to-l' : 'left-0 bg-gradient-to-r'} from-black/45 to-transparent`}
          aria-hidden
        />
        {/* soft sheen along the outer edge */}
        <span
          className={`absolute inset-y-0 w-24 ${left ? 'left-0 bg-gradient-to-r' : 'right-0 bg-gradient-to-l'} from-white/[0.06] to-transparent`}
          aria-hidden
        />
      </motion.div>

      {/* gold tie-back appears once the drape is gathered */}
      <motion.span
        className={`curtain-tie absolute top-[60%] ${left ? 'left-0' : 'right-0'}`}
        style={{ width: '62%' }}
        initial={false}
        animate={{ opacity: phase === 'open' ? 1 : 0 }}
        transition={{ duration: 0.6 }}
        aria-hidden
      >
        <span className="curtain-tie__rope" />
        <span className={`curtain-tie__tassel ${left ? 'right-0' : 'left-0'}`} />
      </motion.span>
    </motion.div>
  );
}

// Timeline after the click (ms): petals start at 5 s and have all landed by 13 s.
const SHOWER_AT = 5000;
const SHOWER_LENGTH = 8; // seconds from the first petal to the last one settled
// The shankh plays from the click, fades out as the last petal lands and is gone by 17 s.
const SHANKH_FADE_FROM = 12800;
const SHANKH_END = 17000;

export default function CurtainRaiser({ onReveal }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState('closed'); // closed → opening → open
  const [shower, setShower] = useState(false); // pushp varsha once the drapes are gathered

  // No scrolling while the curtain is closed.
  useEffect(() => {
    if (phase !== 'closed') return undefined;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = prev;
    };
  }, [phase]);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [webgl] = useState(hasWebGL);
  const useCloth = webgl && !reduce;
  const audioRef = useRef(null);
  const buttonRef = useRef(null);
  const timers = useRef([]);
  const canvasRef = useRef(null);
  const openedAt = useRef(null); // performance.now() of the click
  const geometry = useRef({ w: 1440, h: 900, fw: 72 });
  const kick = useRef(() => {});

  useEffect(() => {
    const audio = new Audio(SHANKH);
    audio.preload = 'auto';
    audioRef.current = audio;
    buttonRef.current?.focus();

    const measure = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener('resize', measure);
    const pending = timers.current;
    return () => {
      window.removeEventListener('resize', measure);
      pending.forEach(clearTimeout);
      audio.pause();
    };
  }, []);

  // Narrow tied drapes at the very edges; small enough to clear the navbar logo.
  const finalWidth = Math.round(size.w < 640 ? Math.max(12, size.w * 0.035) : Math.min(84, size.w * 0.05));
  const opened = phase !== 'closed';

  useEffect(() => {
    geometry.current = { w: size.w, h: size.h, fw: finalWidth };
    kick.current();
  }, [size, finalWidth]);

  // WebGL cloth: render loop runs while closed (gentle breathing) and through the opening + settle, then stops.
  useEffect(() => {
    if (!useCloth || !canvasRef.current) return undefined;
    const cloth = createCloth(canvasRef.current);
    if (!cloth) return undefined;
    let raf = 0;
    let running = false;
    const t0 = performance.now();

    const frame = (now) => {
      const { w, h, fw } = geometry.current;
      const half = w / 2;
      const final = [(fw * 1.3) / half, (fw * 0.55) / half, (fw * 1.0) / half];
      let p = 0;
      let sway = 0.006; // idle breathing while closed
      let done = false;
      if (openedAt.current != null) {
        const e = (now - openedAt.current) / 1000 - CLOTH_START;
        const r = Math.min(Math.max(e / CLOTH_DURATION, 0), 1);
        p = easeInOutSine(r);
        if (r < 1) {
          // fade breathing out, and build the settle swing in toward the end so it carries on smoothly
          sway = 0.006 * (1 - r) + 0.03 * Math.max(0, (r - 0.7) / 0.3) ** 2;
        } else {
          const s = e - CLOTH_DURATION;
          sway = 0.03 * Math.exp(-s * 1.1);
          done = s > 5;
        }
      }
      cloth.render({ p, time: (now - t0) / 1000, sway, final, width: w, height: h });
      if (done) running = false;
      else raf = requestAnimationFrame(frame);
    };
    kick.current = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    kick.current();
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => {};
      cloth.destroy();
    };
  }, [useCloth]);

  const unveil = () => {
    if (phase !== 'closed') return;
    const shankh = audioRef.current;
    if (shankh) {
      shankh.volume = 1;
      shankh.play().catch(() => {});
      const t0 = performance.now();
      const fade = setInterval(() => {
        const t = performance.now() - t0;
        if (t >= SHANKH_END) {
          shankh.pause();
          clearInterval(fade);
        } else if (t > SHANKH_FADE_FROM) {
          const r = (t - SHANKH_FADE_FROM) / (SHANKH_END - SHANKH_FADE_FROM);
          shankh.volume = Math.max(0, (1 - r) ** 1.5);
        }
      }, 50);
      timers.current.push(fade);
    }
    openedAt.current = performance.now();
    kick.current();
    setPhase('opening');
    const [revealAt, showerAt, openAt] = reduce
      ? [100, 500, 350]
      : useCloth ? [3400, SHOWER_AT, 9600] : [2600, SHOWER_AT, 7200];
    timers.current.push(
      setTimeout(() => onReveal?.(), revealAt),
      setTimeout(() => setShower(true), showerAt),
      setTimeout(() => setPhase('open'), openAt),
    );
  };

  // Space (or Enter) also inaugurates, wherever the focus is while the curtain is closed.
  const unveilRef = useRef(unveil);
  const closedRef = useRef(true);
  useEffect(() => {
    unveilRef.current = unveil;
    closedRef.current = phase === 'closed';
  });
  useEffect(() => {
    const onKey = (e) => {
      if (!closedRef.current || (e.key !== ' ' && e.code !== 'Space') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); // no page scroll, and no second click when the button itself has focus
      unveilRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    // absolute (not fixed): the drapes and the petal drift belong to the hero and scroll away with it
    <div className="pointer-events-none absolute inset-0 z-[60] overflow-hidden" aria-live="polite">
      {useCloth ? (
        <>
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 size-full ${opened ? 'pointer-events-none' : 'pointer-events-auto'}`}
            aria-hidden
          />
          <TieBack side="left" width={Math.round(finalWidth * 0.62)} show={phase === 'open'} />
          <TieBack side="right" width={Math.round(finalWidth * 0.62)} show={phase === 'open'} />
        </>
      ) : (
        <>
          <Drape side="left" phase={phase} finalWidth={finalWidth} height={size.h} reduce={reduce} />
          <Drape side="right" phase={phase} finalWidth={finalWidth} height={size.h} reduce={reduce} />
        </>
      )}

      {/* Pushp varsha: petals fall in front of the drapes and collect on the floor */}
      <PetalShower active={shower} reduce={reduce} length={SHOWER_LENGTH} />

      {/* Valance with gold braid and fringe; lifts away once the curtains are moving */}
      <motion.div
        className="curtain-valance absolute inset-x-0 top-0"
        initial={false}
        animate={{ y: opened ? '-115%' : '0%' }}
        transition={
          reduce
            ? { duration: 0.3 }
            : useCloth
              ? { duration: 3, delay: 4.2, ease: EASE }
              : { duration: 2.4, delay: 3.2, ease: EASE }
        }
        style={{ backgroundImage: `url(${TEXTURE})` }}
        aria-hidden
      >
        <span className="curtain-valance__braid" />
        <span className="curtain-valance__fringe" />
      </motion.div>

      {/* Stage card + unveil button */}
      <motion.div
        className="absolute inset-0 grid place-items-center px-6"
        initial={false}
        animate={opened ? { opacity: 0, scale: 0.96 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        style={{ pointerEvents: opened ? 'none' : 'auto' }}
      >
        <div className="curtain-spotlight pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative flex flex-col items-center text-center text-cream-50 [text-shadow:0_2px_12px_rgb(10_0_3/0.6)]">
          <div className="rounded-full bg-gradient-to-br from-gold-500 via-gold-500 to-terracotta-500 p-[3px] shadow-lift">
            <div className="size-20 sm:size-24 overflow-hidden rounded-full border-2 border-white/90 bg-white">
              <img src="/Seal_of_Bihar.svg" alt="बिहार सरकार" className="size-full object-contain p-2.5" />
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-cream/85">बिहार सरकार</p>

          <p className="mt-6 text-lg sm:text-xl font-semibold text-gold-400">वेबसाइट लोकार्पण समारोह</p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl lg:text-7xl font-normal leading-tight text-balance text-parchment">
            बिहार विरासत विकास समिति
          </h1>
          <p className="mt-3 text-xs sm:text-sm uppercase tracking-[0.2em] text-cream/65">
            heritage.bihar.gov.in · Website Launch
          </p>

          <button
            ref={buttonRef}
            type="button"
            onClick={unveil}
            className="curtain-button group relative mt-10 rounded-full border border-gold-600 bg-gradient-to-b from-cream-50 to-parchment px-9 py-4 text-lg sm:text-xl font-semibold text-brown-950 shadow-lift transition-transform duration-200 [text-shadow:none] hover:scale-[1.03] active:scale-[0.98]"
          >
            <span className="curtain-button__ring" aria-hidden />
            उद्घाटन करें <span className="mx-1 text-brown-950/50">·</span> Inaugurate
          </button>
        </div>
      </motion.div>

    </div>
  );
}
