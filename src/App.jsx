import { useEffect } from 'react';
import Header from './components/Header';
import Launch from './Launch';

// Hindi, unless the address asks for English with `?lang=en`.
const lang = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'hi';

export default function App() {
  // The data-lang attribute lets the stylesheet drop letter-spacing in Hindi (it breaks the line over Devanagari).
  useEffect(() => {
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang;
  }, []);

  return (
    <div className="min-h-screen bg-cream text-ink font-sans">
      <Header lang={lang} />
      <main>
        <Launch lang={lang} />
      </main>
    </div>
  );
}
