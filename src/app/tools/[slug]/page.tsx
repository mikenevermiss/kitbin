import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { categories, getTool, tools } from '@/lib/registry';
import { SITE_URL } from '@/lib/site';
import { ToolView } from '@/tools/view';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return { title: 'Tool not found' };
  const url = `/tools/${tool.slug}/`;
  return {
    title: tool.name,
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: `${tool.name} · Kitbin`,
      description: tool.description,
      url,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Kitbin — free tools that stay in your browser' }],
    },
  };
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();
  const category = categories.find((item) => item.id === tool.category);
  const related = tools.filter((item) => item.category === tool.category && item.slug !== tool.slug).slice(0, 4);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    url: `${SITE_URL}/tools/${tool.slug}/`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    browserRequirements: 'Requires a modern browser with JavaScript enabled.',
  };

  return (
    <article className="tool-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="crumb" aria-label="Breadcrumb">
        <Link href="/">All tools</Link>
        <span>/</span>
        <a href={`/#${tool.category}`}>{category?.name}</a>
      </nav>
      <p className="kicker">{category?.name}</p>
      <h1>{tool.name}</h1>
      <p className="lede">{tool.description}</p>
      <p className="note">This tool runs in your browser. The file is not uploaded.</p>
      <div className="stack" style={{ marginTop: 18 }}>
        <ToolView key={tool.slug} slug={tool.slug} />
      </div>
      <section className="steps">
        <h2>How to use it</h2>
        <ol>
          {tool.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      {related.length ? (
        <section className="section">
          <div className="section-head">
            <h2>More {category?.name.toLowerCase()} tools</h2>
          </div>
          <div className="related-grid">
            {related.map((item) => (
              <Link key={item.slug} className="card" href={`/tools/${item.slug}/`}>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
