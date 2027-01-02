import { useEffect, useState } from 'react';

export type DocLang = 'en' | 'km';

/** Follows the landing page's language toggle without a second state store. */
export function useDocLang(): DocLang {
  const [lang, setLang] = useState<DocLang>(() =>
    typeof document !== 'undefined' && document.documentElement.lang === 'km' ? 'km' : 'en',
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLang(root.lang === 'km' ? 'km' : 'en');
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['lang'] });
    return () => observer.disconnect();
  }, []);

  return lang;
}
