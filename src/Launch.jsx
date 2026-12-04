import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarDays, MapPin } from 'lucide-react';
import './Launch.css';
import CurtainRaiser from './components/launch/CurtainRaiser';
import { Medallion } from './components/launch/Portraits';

/*
 * Launch-ceremony page: a stage curtain, then the announcement on a glass panel over the website's cover image.
 * Edit the copy in LAUNCH; images live in public/.
 */

const DEPT_LOGO = '/art-culture-logo.png';
const BIHAR_SEAL = '/Seal_of_Bihar.svg';
const SOCIETY_LOGO = '/heritage-logo.webp';
const SEAL_SIZE = 'size-[5.5rem] sm:size-32 lg:size-36';
const SIDE_SIZE = 'size-[4.5rem] sm:size-24 lg:size-28'; // the two side logos, a step smaller than the seal
const SIDE_OFFSET = 'pt-4 sm:pt-8'; // the size difference, so circle bottoms and names line up with the seal's

const LAUNCH = {
  hi: {
    govt: 'बिहार सरकार',
    dept: 'कला एवं संस्कृति विभाग',
    society: 'बिहार विरासत विकास समिति',
    kicker: 'वेबसाइट लोकार्पण समारोह',
    title: 'बिहार विरासत विकास समिति',
    connector: 'की',
    product: 'आधिकारिक वेबसाइट',
    domain: 'heritage.bihar.gov.in',
    launcher: 'श्री मिहिर कुमार सिंह, भा.प्र.से.',
    launcherRole: 'विकास आयुक्त, बिहार',
    launchAfter: 'द्वारा लोकार्पण।',
    venue: 'मुख्य सचिवालय, पटना',
    date: '4 दिसंबर 2026, अपराह्न 3:30 बजे',
  },
  en: {
    govt: 'Government of Bihar',
    dept: 'Department of Art and Culture',
    society: 'Bihar Heritage Development Society',
    kicker: 'Website Launch Ceremony',
    title: 'Bihar Heritage Development Society',
    connector: 'presents its',
    product: 'Official Website',
    domain: 'heritage.bihar.gov.in',
    launchBefore: 'Launched by',
    launcher: 'Shri Mihir Kumar Singh, IAS',
    launcherRole: 'Development Commissioner, Bihar',
    venue: 'Main Secretariat, Patna',
    date: '4 Dec 2026, 3:30 PM',
  },
};

// Entry animation; content waits (hidden) until the curtain starts to part.
const rise = (delay, show = true) => ({
  initial: { opacity: 0, y: 24 },
  animate: show ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
  transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
});

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// Dark brown glass with gold, as on the website. Tailwind needs full class names, so they are spelled out.
const THEME = {
  panel:
    'border-gold-600/50 bg-gradient-to-br from-brown-900/82 via-brown-950/80 to-brown-950/88 text-parchment backdrop-blur-md backdrop-saturate-150',
  sheen: 'from-gold-500/15',
  sweep: 'via-white/[0.10]',
  outline: '[--launch-glow:rgb(214_178_109/0.95)]',
  glow: '[text-shadow:0_1px_3px_rgb(31_12_2/0.6)]',
  capTitle: 'text-cream-50',
  capSub: 'text-gold-400',
  kicker: 'border border-gold-600/60 bg-brown-950/40 text-gold-400',
  kickerDot: 'bg-gold-400',
  title: 'text-parchment',
  connector: 'text-parchment/70',
  rule: 'to-gold-500/80',
  launchLine: 'text-white',
  details: 'border-parchment/40 bg-brown-950/30 text-cream-50',
  detailIcon: 'text-gold-400',
  divider: 'bg-parchment/30',
};

export default function Launch({ lang = 'hi' }) {
  const [revealed, setRevealed] = useState(false);

  // A refresh must start at the top, on the curtain: stop the browser from restoring the old scroll position.
  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  const hi = lang === 'hi';
  const t = hi ? LAUNCH.hi : LAUNCH.en;
  const c = THEME;

  const titleBlock = (
    <div className={`relative mt-4 ${c.glow}`}>
      <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-semibold ${c.kicker} ${hi ? 'text-sm' : 'text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.24em]'}`}>
        <span className={`size-1.5 rotate-45 ${c.kickerDot}`} aria-hidden />
        {t.kicker}
        <span className={`size-1.5 rotate-45 ${c.kickerDot}`} aria-hidden />
      </span>
      <h1 className={`mt-2.5 mx-auto font-display text-3xl sm:text-[2.2rem] font-semibold leading-[1.15] tracking-tight text-balance ${hi ? 'md:whitespace-nowrap' : 'max-w-[24.5rem]'} ${c.title}`}>
        {t.title}
      </h1>
      <p className={`mt-1.5 ${c.connector} ${hi ? 'text-lg' : 'text-xs sm:text-sm uppercase tracking-[0.28em]'}`}>{t.connector}</p>
    </div>
  );

  return (
    <section id="launch" className="relative h-svh min-h-[700px] flex flex-col overflow-hidden">
      {/* The website's cover image (Sher Shah Suri's tomb), shaded so the header edge and panel stand out */}
      <div className="absolute inset-0" aria-hidden>
        <img src="/heritage-cover.webp" alt="" fetchPriority="high" className="size-full object-cover object-[36%_100%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-brown-950/45 via-brown-950/10 to-brown-950/30" />
      </div>

      <CurtainRaiser onReveal={() => setRevealed(true)} />

      {/* Panel is centred between the header and the petals; on short screens it stops just below the header */}
      <div className="relative z-20 w-full flex-1 px-4 sm:px-6 pt-24 pb-10 flex justify-center items-start">
        <motion.div
          {...rise(0.15, revealed)}
          className={`launch-panel relative my-auto w-full max-w-5xl overflow-hidden rounded-[2rem] border px-4 py-5 sm:px-8 sm:py-6 text-center shadow-lift ${c.panel}`}
        >
          {/* glass sheen + ceremonial hairline */}
          <span className={`pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent ${c.sheen}`} aria-hidden />
          <span className="launch-hairline absolute inset-x-10 top-0 h-[3px] rounded-full bg-gradient-to-r from-transparent via-gold-400 to-transparent" aria-hidden />
          {/* gold light travelling slowly around the panel's edge */}
          <span className={`launch-outline launch-outline--bloom pointer-events-none absolute inset-0 rounded-[2rem] ${c.outline}`} aria-hidden />
          <span className={`launch-outline pointer-events-none absolute inset-0 rounded-[2rem] ${c.outline}`} aria-hidden />
          {/* light sweep that glides across the panel every few seconds */}
          <span className={`launch-sweep pointer-events-none absolute -inset-y-6 left-0 w-1/5 bg-gradient-to-r from-transparent to-transparent ${c.sweep}`} aria-hidden />
          {/* specular glow, top-left */}
          <span className="pointer-events-none absolute -left-24 -top-32 size-[28rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.16),transparent)]" aria-hidden />
          {/* warm glow, bottom-right */}
          <span className="pointer-events-none absolute -bottom-40 -right-24 size-[26rem] rounded-full bg-[radial-gradient(closest-side,rgb(214_178_109/0.14),transparent)]" aria-hidden />
          {/* diagonal reflection streaks */}
          <span className="pointer-events-none absolute -inset-y-10 left-[18%] w-24 -skew-x-[28deg] bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" aria-hidden />
          <span className="pointer-events-none absolute -inset-y-10 left-[27%] w-8 -skew-x-[28deg] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" aria-hidden />
          {/* frosted grain */}
          <span className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} aria-hidden />
          {/* inner rim: bright top edge, soft gold all round */}
          <span className="pointer-events-none absolute inset-0 rounded-[2rem] shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_0_0_1px_rgb(214_178_109/0.18),inset_0_-24px_48px_-24px_rgb(31_12_2/0.5)]" aria-hidden />

          {/*
            Department logo (left) · Bihar Sarkar seal with the title beneath it (centre) · society logo (right).
            On phones the three medallions sit in one row and the title drops below them.
          */}
          <div className="relative grid grid-cols-3 items-start gap-x-2 sm:gap-x-6 md:grid-cols-[1fr_auto_1fr]">
            <div className={`flex w-full justify-start ${SIDE_OFFSET}`}>
              <Medallion src={DEPT_LOGO} alt={t.dept} contain padClass="p-0.5" sizeClass={SIDE_SIZE} title={t.dept} hi={hi} c={c} />
            </div>
            <div className="flex w-full flex-col items-center">
              <Medallion src={BIHAR_SEAL} alt={t.govt} contain sizeClass={SEAL_SIZE} title={t.govt} hi={hi} c={c} />
              <div className="hidden md:block">{titleBlock}</div>
            </div>
            <div className={`flex w-full justify-end ${SIDE_OFFSET}`}>
              <Medallion src={SOCIETY_LOGO} alt={t.society} contain padClass="p-0.5" sizeClass={SIDE_SIZE} title={t.society} hi={hi} c={c} />
            </div>
          </div>
          <div className="md:hidden">{titleBlock}</div>

          <motion.div {...rise(0.35, revealed)} className="relative mt-3 sm:mt-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <span className={`h-px flex-1 bg-gradient-to-r from-transparent ${c.rule}`} aria-hidden />
              <span className="rounded-full bg-parchment px-5 sm:px-7 py-2 text-base sm:text-xl font-semibold text-brown-950 shadow-soft text-balance">
                {t.product}<span className="hidden sm:inline"> · </span><span className="block whitespace-nowrap sm:inline">{t.domain}</span>
              </span>
              <span className={`h-px flex-1 bg-gradient-to-l from-transparent ${c.rule}`} aria-hidden />
            </div>

            {/* Hindi closes with "द्वारा लोकार्पण।" on its own line; English opens with "Launched by". */}
            <div className={`mt-3 ${c.launchLine} ${c.glow}`}>
              {t.launchBefore && <p className="text-base sm:text-xl font-semibold">{t.launchBefore}</p>}
              <p className="text-xl sm:text-3xl font-bold leading-snug text-balance">{t.launcher}</p>
              <p className="text-sm sm:text-lg font-medium text-balance text-gold-400">{t.launcherRole}</p>
              {t.launchAfter && <p className="mt-1 text-lg sm:text-2xl font-semibold">{t.launchAfter}</p>}
            </div>

            <div className={`mx-auto mt-4 inline-flex flex-col sm:flex-row items-center gap-1.5 sm:gap-5 rounded-3xl sm:rounded-full border border-dashed px-6 py-2.5 text-sm sm:text-base font-semibold ${c.details} ${c.glow}`}>
              <span className="inline-flex items-center gap-2">
                <MapPin className={`size-5 ${c.detailIcon}`} aria-hidden />
                {t.venue}
              </span>
              <span className={`hidden sm:block h-5 w-px ${c.divider}`} aria-hidden />
              <span className="inline-flex items-center gap-2">
                <CalendarDays className={`size-5 ${c.detailIcon}`} aria-hidden />
                {t.date}
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
