'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { tools } from '@/lib/registry';

type SiteContextValue = { query: string; setQuery: (value: string) => void };
const SiteContext = createContext<SiteContextValue>({ query: '', setQuery: () => undefined });

export function useSite() {
  return useContext(SiteContext);
}

function SiteProvider({ children }: { children: React.ReactNode }) {
  const [query, setQueryState] = useState('');
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQueryState(params.get('q') ?? '');
  }, []);

  const setQuery = useCallback(
    (value: string) => {
      setQueryState(value);
      const home = pathname === '/';
      const url = value ? `/?q=${encodeURIComponent(value)}` : '/';
      if (home) window.history.replaceState(null, '', url);
      else router.push(url);
    },
    [pathname, router],
  );

  const value = useMemo(() => ({ query, setQuery }), [query, setQuery]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

function Logo() {
  return (
    <Link href="/" className="brand" aria-label="Kitbin home">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="13" height="13" rx="3.5" fill="currentColor" />
        <rect x="18" y="1" width="13" height="13" rx="3.5" fill="currentColor" opacity="0.45" />
        <rect x="1" y="18" width="13" height="13" rx="3.5" fill="currentColor" opacity="0.7" />
        <rect x="18" y="18" width="13" height="13" rx="3.5" fill="#e25b2a" />
      </svg>
      <span className="brand-name">Kitbin</span>
    </Link>
  );
}

export function SearchInput({ large = false }: { large?: boolean }) {
  const { query, setQuery } = useSite();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        ref.current?.focus();
      } else if (!typing && event.key === '/') {
        event.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={large ? 'search search-large' : 'search'}>
      <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M16 16l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        ref={ref}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={large ? `Search ${tools.length} tools` : 'Search tools'}
        aria-label="Search tools"
      />
      {query ? (
        <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
          ×
        </button>
      ) : (
        <kbd>/</kbd>
      )}
    </div>
  );
}

function ThemeToggle() {
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label="Toggle color theme"
      onClick={() => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('kitbin-theme', next);
      }}
    >
      <svg className="icon-moon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M21 14.4A8.6 8.6 0 0 1 9.6 3 7.2 7.2 0 1 0 21 14.4z" />
      </svg>
      <svg className="icon-sun" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M12 7.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6zM12 2a1 1 0 0 1 1 1v1.4a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1zm0 16.2a1 1 0 0 1 1 1V20.6a1 1 0 1 1-2 0v-1.4a1 1 0 0 1 1-1zM4.2 10.9h1.4a1 1 0 1 1 0 2H4.2a1 1 0 1 1 0-2zm14.2 0h1.4a1 1 0 1 1 0 2h-1.4a1 1 0 1 1 0-2zM6.1 5.1a1 1 0 0 1 1.4 0l1 1a1 1 0 1 1-1.4 1.4l-1-1a1 1 0 0 1 0-1.4zm9.4 9.4a1 1 0 0 1 1.4 0l1 1a1 1 0 0 1-1.4 1.4l-1-1a1 1 0 0 1 0-1.4zM16.5 6.1a1 1 0 0 1 0 1.4l-1 1a1 1 0 1 1-1.4-1.4l1-1a1 1 0 0 1 1.4 0zM8.5 14.1a1 1 0 0 1 0 1.4l-1 1a1 1 0 0 1-1.4-1.4l1-1a1 1 0 0 1 1.4 0z" />
      </svg>
    </button>
  );
}

function Header() {
  const pathname = usePathname();
  const home = pathname === '/';
  return (
    <header className="top">
      <div className="wrap top-inner">
        <Logo />
        {home ? <div className="spacer" /> : <SearchInput />}
        <ThemeToggle />
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <strong className="brand-name">Kitbin</strong>
          <p>Free tools that run locally in your browser. {tools.length} tools, zero uploads.</p>
        </div>
        <a className="credit" href="https://x.com/mikenevermiss" target="_blank" rel="noopener noreferrer">
          made by Mike (@mikenevermiss)
        </a>
      </div>
    </footer>
  );
}

function ClientEffects() {
  useEffect(() => {
    const block = (event: DragEvent) => {
      if ([...((event.dataTransfer?.types as unknown as string[]) ?? [])].includes('Files')) event.preventDefault();
    };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, []);
  return null;
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <SiteProvider>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Header />
      <main id="content" className="wrap">
        {children}
      </main>
      <Footer />
      <ClientEffects />
    </SiteProvider>
  );
}
