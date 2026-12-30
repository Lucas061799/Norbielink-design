import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { GUIDES, getGuide } from "@/lib/guideContent";
import "./guide.css";

interface Props {
  params: Promise<{ slug: string }>;
}

// Pre-render every guide at build time so each gets a cheap static page.
export async function generateStaticParams() {
  return GUIDES.map(g => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return { title: "Guide not found · Norbielink" };
  return {
    title: `${guide.title} · ${guide.topic} · Norbielink`,
    description: guide.intro,
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  return (
    <div className="nl-guide">
      {/* Topbar — same two-row brand header as the team-setup-guide static
          page, so all docs share one chrome. */}
      <header className="nl-topbar">
        <div className="nl-topbar-row">
          <Link href="/" className="nl-brand" aria-label="Norbielink">
            {/* Same asset as the dashboard sidenav so the two chromes match. */}
            <img src="/norbielink-logo.png" alt="Norbielink" />
          </Link>
          <span className="nl-powered">
            <span className="nl-powered-label">Powered by</span>
            <img src="/btis-logo.png" alt="btis" className="nl-powered-logo" />
          </span>
        </div>
        <div className="nl-topbar-row nl-topbar-crumb">
          <div className="nl-crumb">
            <Link href="/">Support</Link>
            <span>·</span>
            <span>{guide.topic}</span>
            <span>·</span>
            <strong>{guide.title}</strong>
          </div>
          <div className="nl-hint">
            {guide.mins} min read · Updated December 2026 · For producers and agency admins
          </div>
        </div>
      </header>

      <div className="nl-layout">
        <aside className="nl-aside">
          <nav className="nl-nav">
            <div className="nl-nav-label">On this page</div>
            <a href="#intro" className="nl-nav-link active">Overview</a>
            <a href="#steps" className="nl-nav-link">Step-by-step</a>
            {guide.tip && <a href="#tip" className="nl-nav-link">Tip</a>}
            {guide.faq && guide.faq.length > 0 && <a href="#faq" className="nl-nav-link">FAQ</a>}
            <a href="#get-help" className="nl-nav-link">Get help</a>
          </nav>
        </aside>

        <main className="nl-main">
          <div className="nl-meta">{guide.topic.toUpperCase()}</div>
          <h1 id="intro" className="nl-title">{guide.title}</h1>
          <p className="nl-intro" dangerouslySetInnerHTML={{ __html: guide.intro }} />

          <div className="nl-divider" />

          <h2 id="steps">Step-by-step</h2>
          <ol className="nl-steps">
            {guide.steps.map((s, i) => (
              <li key={i}>
                <span className="nl-step-num">{String(i + 1).padStart(2, "0")}</span>
                <div className="nl-step-body">
                  <div className="nl-step-title">{s.title}</div>
                  <div className="nl-step-text" dangerouslySetInnerHTML={{ __html: s.body }} />
                </div>
              </li>
            ))}
          </ol>

          {guide.tip && (
            <div id="tip" className="nl-tip">
              <span className="nl-tip-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 18h6" />
                  <path d="M10 22h4" />
                  <path d="M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2z" />
                </svg>
                Tip
              </span>
              <span className="nl-tip-body" dangerouslySetInnerHTML={{ __html: guide.tip }} />
            </div>
          )}

          {guide.faq && guide.faq.length > 0 && (
            <>
              <h2 id="faq">FAQ</h2>
              {guide.faq.map((f, i) => (
                <details key={i} className="nl-faq">
                  <summary>{f.q}</summary>
                  <div className="nl-faq-ans" dangerouslySetInnerHTML={{ __html: f.a }} />
                </details>
              ))}
            </>
          )}

          <h2 id="get-help">Get help</h2>
          <p>
            If this didn&rsquo;t solve it, head back to the <strong>Support</strong> tab in Norbielink and pick <em>Submit a ticket</em> for a written reply within one business day, or <em>Schedule a call</em> for a 15-minute walkthrough with the broker success team.
          </p>
          <div className="nl-getback">
            <div className="nl-getback-copy">
              <div className="nl-getback-title">Open Norbielink Support</div>
              <div className="nl-getback-sub">
                Both <em>Submit a ticket</em> and <em>Schedule a call</em> live on the Support tab in the sidebar.
              </div>
            </div>
            <Link className="nl-getback-cta" href="/" target="_top">
              Open Norbielink
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </Link>
          </div>

          <footer className="nl-foot">
            Was this helpful? Reply on the ticket you opened, or tell your account manager.
          </footer>
        </main>
      </div>
    </div>
  );
}
