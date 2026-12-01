'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { SearchInput, useSite } from '@/components/site-shell';
import { stashFile } from '@/lib/idb';
import { formatBytes } from '@/lib/format';
import { categories, filterTools, popularTools, suggestTools, tools, toolsInCategory, type Tool } from '@/lib/registry';
import { clearRecent, readRecent, type RecentFile } from '@/lib/recent';

function useCountUp(value: number) {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 700);
      setDisplay(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setDisplay(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return display;
}

function Counter({ value, label, accent = false }: { value: number; label: string; accent?: boolean }) {
  const display = useCountUp(value);
  return (
    <div className={accent ? 'counter zero' : 'counter'}>
      <strong>{display}</strong>
      <span>{label}</span>
    </div>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  const category = categories.find((item) => item.id === tool.category);
  return (
    <Link className="card" href={`/tools/${tool.slug}/`}>
      <p className="kicker">{category?.name}</p>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
    </Link>
  );
}

export function Home() {
  const { query } = useSite();
  const [recent, setRecent] = useState<RecentFile[]>([]);
  const [dropped, setDropped] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const matches = useMemo(() => filterTools(query), [query]);
  const popular = popularTools().filter((tool) => matches.includes(tool));
  const suggestions = dropped ? suggestTools(dropped) : [];

  useEffect(() => {
    const sync = () => setRecent(readRecent());
    sync();
    window.addEventListener('kitbin-recent', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('kitbin-recent', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    setDropped(file);
    try {
      await stashFile(file);
    } catch {
      setDropped(file);
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">On-device toolkit</p>
          <h1>
            A workshop of useful tools that <em>stays on your machine</em>.
          </h1>
          <p className="lede">
            Shrink a photo, combine PDFs, tidy a spreadsheet, or hash a file. Kitbin runs each job inside this tab, so
            nothing is uploaded, stored, or tracked.
          </p>
          <div className="counters">
            <Counter value={tools.length} label="tools" />
            <Counter value={categories.length} label="categories" />
            <Counter value={0} label="uploads" accent />
          </div>
          <nav className="jumps" aria-label="Categories">
            {categories.map((category) => (
              <a key={category.id} href={`#${category.id}`}>
                {category.name}
                <span>{toolsInCategory(category.id).length}</span>
              </a>
            ))}
          </nav>
        </div>
        <label
          className={over ? 'dropzone over' : 'dropzone'}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            void takeFile(event.dataTransfer.files?.[0]);
          }}
        >
          <p className="kicker">Universal drop</p>
          <h2>Drop a file</h2>
          <p className="note">Kitbin looks at the type and lines up the tools that fit.</p>
          <div className="chips" aria-hidden="true">
            {['PNG', 'JPEG', 'PDF', 'CSV', 'JSON', 'TXT'].map((chip) => (
              <span key={chip}>{chip}</span>
            ))}
          </div>
          <input
            type="file"
            aria-label="Drop or choose a file"
            onChange={(event) => {
              void takeFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          {dropped ? (
            <div className="suggest">
              {suggestions.length ? (
                <>
                  <p>
                    <strong>{dropped.name}</strong> can go straight into:
                  </p>
                  <ul>
                    {suggestions.map((tool) => (
                      <li key={tool.slug}>
                        <Link href={`/tools/${tool.slug}/`}>{tool.name}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>Kitbin does not have a specialized tool for that file type yet.</p>
              )}
            </div>
          ) : null}
        </label>
      </section>

      <SearchInput large />
      {query ? <p className="note">{matches.length} tools</p> : null}

      <section className="section" aria-labelledby="recent-heading">
        <div className="section-head">
          <div>
            <h2 id="recent-heading">Recent files</h2>
            <p>Only a name and a small thumbnail stay in this browser, so you can jump back to the tool.</p>
          </div>
          {recent.length ? (
            <button type="button" className="btn btn-ghost" onClick={() => clearRecent()}>
              Clear
            </button>
          ) : null}
        </div>
        {recent.length ? (
          <div className="recent-row">
            {recent.map((item) => (
              <Link key={item.id} className="recent-card" href={`/tools/${item.toolSlug}/`}>
                {item.thumb?.startsWith('data:image/') ? (
                  <img src={item.thumb} alt="" />
                ) : (
                  <span className="file-badge thumb">{item.type.includes('pdf') ? 'PDF' : 'FILE'}</span>
                )}
                <span>
                  <strong>{item.name}</strong>
                  <span>{formatBytes(item.size)}</span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty">Nothing yet. Open a file in any tool and its name will be listed here.</p>
        )}
      </section>

      {popular.length ? (
        <section className="section" aria-labelledby="popular-heading">
          <div className="section-head">
            <div>
              <h2 id="popular-heading">Most used</h2>
              <p>A short list of tools people reach for. It is curated by hand — Kitbin never records what you open.</p>
            </div>
          </div>
          <ol className="popular">
            {popular.map((tool, index) => (
              <li key={tool.slug}>
                <Link href={`/tools/${tool.slug}/`}>
                  <span className="popular-index">{String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <strong>{tool.name}</strong>
                    <p>{categories.find((item) => item.id === tool.category)?.name}</p>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {categories.map((category) => {
        const list = toolsInCategory(category.id).filter((tool) => matches.includes(tool));
        if (!list.length) return null;
        return (
          <section key={category.id} id={category.id} className="section category">
            <div className="cat-head">
              <div>
                <p className="kicker">{list.length} tools</p>
                <h2>{category.name}</h2>
              </div>
              <p>{category.blurb}</p>
            </div>
            <div className="tool-grid">
              {list.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} />
              ))}
            </div>
          </section>
        );
      })}

      {!matches.length ? <p className="empty">No tools match that. Try a shorter word.</p> : null}

      <section className="section" aria-labelledby="privacy-heading">
        <div className="section-head">
          <h2 id="privacy-heading">Private by design</h2>
        </div>
        <div className="privacy-grid">
          <article className="privacy-card">
            <h3>No uploads</h3>
            <p>Files are read in this tab and processed with APIs built into the browser.</p>
          </article>
          <article className="privacy-card">
            <h3>No account</h3>
            <p>Open a tool and use it. There is nothing to sign in to.</p>
          </article>
          <article className="privacy-card">
            <h3>No tracking</h3>
            <p>No analytics pixels, and no file is sent to a server.</p>
          </article>
          <article className="privacy-card">
            <h3>Works offline</h3>
            <p>After this site has loaded, the tools keep running without a connection.</p>
          </article>
        </div>
      </section>
    </>
  );
}
