const ORG = {
  hi: { name: 'बिहार विरासत विकास समिति', dept: 'कला एवं संस्कृति विभाग, बिहार सरकार' },
  en: { name: 'Bihar Heritage Development Society', dept: 'Department of Art and Culture, Govt. of Bihar' },
};

/** Top bar: the society's logo and name, centred. */
export default function Header({ lang }) {
  const org = ORG[lang] ?? ORG.hi;
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-brown-950/10 bg-cream-50/95 py-2 text-brown-900 shadow-soft backdrop-blur-md">
      <div className="flex items-center justify-center gap-2.5 px-5 sm:gap-3 sm:px-12">
        <img src="/heritage-logo.webp" alt="" className="size-12 shrink-0 sm:size-14" />
        <div className="min-w-0 text-center">
          <p className={`text-sm font-semibold leading-tight text-brown-950 sm:text-lg ${lang === 'hi' ? 'font-hindi' : 'font-display'}`}>{org.name}</p>
          <p className="text-[10px] leading-snug text-brown-700 sm:text-xs">{org.dept}</p>
        </div>
      </div>
    </header>
  );
}
