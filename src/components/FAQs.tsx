"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Image from "next/image";
import {
  HelpCircle, X, ArrowUp, Paperclip, Copy, RefreshCw, ThumbsUp, ThumbsDown,
  FileText, Building2, Hammer, ShieldCheck, Store, Package, Award, Wrench, Truck,
} from "lucide-react";
import norbieface from "@/assets/norbieface.png";

const FONT = "var(--font-montserrat), Montserrat, sans-serif";

type Category =
  | "General Questions"
  | "Registration"
  | "General Liability"
  | "Workers Comp"
  | "Small Business"
  | "Inland Marine"
  | "Bonds"
  | "Excess"
  | "Builders Risk"
  | "Commercial Auto";

const CATEGORY_ICON: Record<Category, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  "General Questions": HelpCircle,
  "Registration":      FileText,
  "General Liability": ShieldCheck,
  "Workers Comp":      Hammer,
  "Small Business":    Store,
  "Inland Marine":     Package,
  "Bonds":             Award,
  "Excess":            Building2,
  "Builders Risk":     Wrench,
  "Commercial Auto":   Truck,
};

interface FAQ { category: Category; q: string; a: string; }

const FAQS: FAQ[] = [
  { category: "General Questions", q: "How do I request a Broker of Record change?",
    a: "Norbielink accepts Broker of Record letters exclusively during renewal periods, requiring submission between 5 full calendar days before and no more than 60 days prior to the renewal date. The letter must appear on the insured's letterhead or an Acord form, displaying the broker's name as it appears on their insurance license, and must be signed and dated by someone with authority (corporate officer, partner, sole proprietor, or LLC manager/member). Following receipt, we notify the incumbent broker, who receives 5 full calendar days to submit a rescinding letter — a period that cannot be waived except by the incumbent broker themselves." },
  { category: "General Questions", q: "I need to issue a certificate. How is that completed?",
    a: "Brokers can issue Certificates of Insurance using an Acord 25 form, which we provide as a blank template available through the Forms & Applications section under Producer Tools. The original certificate is also attached to the initial binding email sent upon policy issuance; if that email is unavailable, producers should follow the instructions above to generate a new certificate. For additional assistance, the support line is 877.649.6682." },
  { category: "General Questions", q: "I need to order loss runs. How do I order them?",
    a: "Loss runs can be requested via the online loss run request form located in the Underwriting Services section, or by emailing lossruns@btisinc.com with the policy number referenced. The turnaround time for fulfilling loss run requests typically ranges from 7 to 10 days." },
  { category: "Registration", q: "What are the premium requirements?",
    a: "Registration with Norbielink involves no premium commitments or minimum premium requirements, making the platform accessible to brokers regardless of their size or experience level." },
  { category: "Registration", q: "What sets your online marketplace apart?",
    a: "The marketplace provides user-friendly navigation paired with access to 30 carrier partners offering 17 distinctive programs, enabling brokers to easily tailor solutions and create growth opportunities for their clients." },
  { category: "General Liability", q: "Does Norbielink have a general liability insurance market for smaller artisan contractors?",
    a: "We offer carrier partners providing more than 50 eligible artisan and trade contractor general liability classes specifically designed for small-to-medium sized operations." },
  { category: "General Liability", q: "What types of industry-specific endorsements are available for contractor general liability coverage?",
    a: "Carriers provide key endorsements including faulty workmanship coverage, blanket additional insured riders, completed operations protection, primary coverage wording, and waiver of subrogation provisions." },
  { category: "General Liability", q: "I have clients that work near water. Does Norbielink have market access to carriers that can offer coverage for this specific risk exposure?",
    a: "Norbielink partners with Starr Marine, a specialized carrier offering marine contractor general liability insurance designed for businesses working on or near water with water-related exposures." },
  { category: "Workers Comp", q: "Does Norbielink have a workers' compensation market for other types of businesses outside of the construction industry?",
    a: "Yes — Norbielink offers workers' compensation coverage for diverse non-construction operations including retail stores, offices, consulting firms, and various service-related businesses." },
  { category: "Workers Comp", q: "I have clients who are considered artisan contractors. Does Norbielink have a market for these types of specialty businesses?",
    a: "Norbielink partners with carriers offering workers' compensation for numerous artisan contractor class codes including electrical wiring, stone/tile/marble installation, HVAC equipment installation, cabinet work, alarm installation, and additional specialty trades." },
  { category: "Workers Comp", q: "Does Norbielink have a market for owner-only workers' compensation policies?",
    a: "Yes — we work with several carriers providing owner-only workers' compensation policies designed for businesses with no employees or payroll." },
  { category: "Workers Comp", q: "How do I submit an audit dispute?",
    a: "Audit disputes are submitted by completing the Clear Spring audit dispute form with supporting documentation and emailing both to cswcaudits@btisinc.com for processing." },
  { category: "Small Business", q: "Does Norbielink have markets for home-based businesses?",
    a: "Norbielink offers coverage for home-based businesses including home-based contracting operations, with a complete listing of eligible classes available on our products page." },
  { category: "Small Business", q: "I have small business clients that operate as nonprofits. Does Norbielink have a market for these types of businesses?",
    a: "Norbielink provides market access for several nonprofit small businesses, including class codes for Arts & Culture, Community Associations, Houses of Worship, Foundations, Theater Companies, and Youth Sports Teams / Multi-Sport Associations." },
  { category: "Small Business", q: "How do I know if my client's small business qualifies for a BOP?",
    a: "BOP eligibility depends on factors including business type and size, extent of offsite activities, and required liability limits; brokers should contact Norbielink to determine individual client eligibility." },
  { category: "Small Business", q: "Does my client's business need cyber insurance?",
    a: "Cyber insurance protects businesses from cyber-attack liability and is particularly important for businesses that sell products or services online, use cell phones / computers / POS systems, or store sensitive customer data." },
  { category: "Inland Marine", q: "Do submissions that are completed online automatically renew?",
    a: "Policies do not automatically renew unless the producer or insured requests renewal with required documentation; eligible policies receive a renewal notice approximately 60 days before expiration with renewal instructions." },
  { category: "Bonds", q: "What would be considered an ineligible bond risk?",
    a: "Ineligible applicants include those with Chapter 7 bankruptcy in petition phase, Chapter 11 or Chapter 13 bankruptcy in preliminary phase, or any applicants with unresolved bond payouts." },
  { category: "Bonds", q: "Once I receive a quote for a bond, how long will it remain valid?",
    a: "Quotes for Contractor License Bonds in California, Oregon, and Washington remain valid for 60 days." },
  { category: "Bonds", q: "What steps must be taken after a bond has been issued?",
    a: "California bonds receive electronic filing with the State License Board. Oregon requires the insured to mail or deliver the original bond form and Power of Attorney to the Oregon Construction Contractors Board. Washington requires the insured to mail or deliver the original bond form and Power of Attorney to the Washington Department of Labor & Industries." },
  { category: "Bonds", q: "What is the commission on contractor license bonds?",
    a: "Commission rates are 30% for California, 30% for Oregon, and 25% for Washington. Commercial bond commissions vary based on carrier approval and bond type." },
  { category: "Excess", q: "If I place an excess policy for a client through Norbielink, will it be automatically renewed?",
    a: "Excess policies do not automatically renew; however, renewal pricing is simplified by completing an online application including the expiring policy number and submitting to the excess service team." },
  { category: "Excess", q: "Can Norbielink provide my commercial clients with financing for excess liability insurance?",
    a: "Yes — financing is available; however, accounts require a minimum premium per million of coverage, and brokers should contact Norbielink to learn specific financing options." },
  { category: "Excess", q: "Does Norbielink have a market that can offer a short-term excess policy?",
    a: "Carriers write one-year or longer excess policies; short-term policies can be considered for qualifying accounts in certain circumstances but must have a minimum duration of 90 days." },
  { category: "Builders Risk", q: "Who needs Builders Risk insurance?",
    a: "Builders Risk Insurance is advisable for general contractors, subcontractors, property owners, and developers involved in construction projects, protecting financial investments during construction and providing coverage against unforeseen incidents while tailoring to various project roles." },
  { category: "Builders Risk", q: "What happens if the construction project is delayed? Is the coverage extended?",
    a: "Most Builders Risk policies set coverage for the expected completion date, but policies typically allow extensions for unforeseen delays caused by weather, supply chain issues, or other unexpected challenges." },
  { category: "Builders Risk", q: "Is materials theft covered under Builders Risk insurance?",
    a: "Builders Risk Insurance typically covers theft of materials from construction sites, including materials not yet installed or in temporary on-site storage. However, coverage varies by policy, so brokers should review specific policy provisions for theft scope." },
  { category: "Builders Risk", q: "Does Norbielink offer financing for vacant property insurance?",
    a: "Clients financing coverage have three options: allowing Norbielink to secure financing through an online finance agreement sent to imsubs@btisinc.com, having the producer withhold commission and remit net payment in full, or arranging premium financing through a third-party vendor." },
  { category: "Builders Risk", q: "What qualifies as a \"vacant property,\" and how does coverage differ between a vacant and partially vacant building?",
    a: "A vacant property is completely unoccupied without personal property or furnishings, whereas a partially vacant building has some unoccupied areas alongside occupied or furnished sections. Fully vacant property coverage typically addresses vandalism, weather damage, and theft, while partially vacant coverage may have different terms and conditions." },
  { category: "Commercial Auto", q: "Does Norbielink offer claims assistance in the event of an accident?",
    a: "Commercial auto carriers provide 24/7 toll-free claims reporting, allowing clients immediate access to file claims without waiting." },
  { category: "Commercial Auto", q: "What types of commercial auto risks may be considered ineligible for coverage?",
    a: "Ineligible risks include vehicles over 66,000 GVW or stated amounts exceeding $150,000; emergency vehicles; cement / concrete trucks; garbage or residential recycling vehicles; septic tank waste removal vehicles; truck tractors and logging trucks; armed security guard transport; passenger transportation (taxi, limousine); hazardous material hauling; and courier services with special time constraints." },
  { category: "Commercial Auto", q: "I have business clients with drivers who have motor vehicle violations. Will this make the business ineligible for commercial auto coverage? What about newly licensed drivers?",
    a: "Businesses with drivers having points or lacking experience undergo underwriting review; brokers uncertain about driver qualification should contact Norbielink experts for assessment." },
];

// Suggested quick-start prompts for the empty state, mirroring the Appetite
// Assistant pattern. The icon hints at the kind of answer the user will get.
const SUGGESTIONS: { label: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }[] = [
  { label: "How do I request a Broker of Record change?", icon: FileText },
  { label: "How do I order loss runs?",                     icon: HelpCircle },
  { label: "What's the commission on contractor bonds?",    icon: Award },
  { label: "What are the premium requirements?",            icon: ShieldCheck },
  { label: "Who needs Builders Risk insurance?",            icon: Wrench },
  { label: "How do I submit an audit dispute?",             icon: Hammer },
];

type Msg =
  | { role: "user"; text: string; id: string }
  | { role: "norbie"; text: string; sources: FAQ[]; fallback: boolean; id: string };

// Rank FAQs by simple keyword overlap with the query; returns up to `limit`
// hits sorted most-relevant first.
function rank(query: string, limit = 3): FAQ[] {
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (terms.length === 0) return [];
  return FAQS
    .map(f => {
      const hay = (f.q + " " + f.a + " " + f.category).toLowerCase();
      const score = terms.reduce((s, t) => s + (hay.includes(t) ? (f.q.toLowerCase().includes(t) ? 2 : 1) : 0), 0);
      return { f, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(x => x.f);
}

// Small UI helper — spells out an answer paragraph from the best FAQ hit,
// or a graceful fallback when nothing in the library matches.
function compose(query: string, hits: FAQ[]): Pick<Extract<Msg, { role: "norbie" }>, "text" | "fallback"> {
  if (hits.length === 0) {
    return {
      fallback: true,
      text: `I couldn't find an exact match for that in the FAQ library yet. Based on general Norbielink guidance, here's what I'd suggest: reach out to your Norbielink underwriting contact or support at 877.649.6682 — they can usually confirm eligibility, coverage, and next steps within the same day. If you'd like, I can also open a support ticket or draft an email on your behalf.`,
    };
  }
  const top = hits[0];
  const more = hits.length > 1 ? ` I also found ${hits.length - 1} related answer${hits.length - 1 === 1 ? "" : "s"} below in case the context helps.` : "";
  return { fallback: false, text: `${top.a}${more}` };
}

export default function FAQs({ isDark = false }: { isDark?: boolean }) {
  const c = {
    text:        isDark ? "#F9FAFB" : "#1F2937",
    heading:     isDark ? "#FFFFFF" : "#1C2030",
    muted:       isDark ? "#8B8FA8" : "#6B7280",
    faint:       isDark ? "#6B7280" : "#9CA3AF",
    border:      isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB",
    borderStrong:isDark ? "rgba(255,255,255,0.22)" : "#D1D5DB",
    cardBg:      isDark ? "#1E2240" : "#ffffff",
    hoverBg:     isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB",
    pillBg:      isDark ? "rgba(255,255,255,0.05)" : "#F4F4F5",
    chipBg:      isDark ? "rgba(255,255,255,0.05)" : "#F8F8FB",
    pageBg:      isDark ? "#14162B" : "#ffffff",
    userBubble:  isDark ? "rgba(255,255,255,0.08)" : "#F4F4F5",
  };
  const razz = "#A614C3";

  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Autofocus the composer on mount — this is a conversation surface, so the
  // most common first action is typing.
  useEffect(() => { inputRef.current?.focus(); }, []);

  // Auto-scroll the chat log to the newest message whenever it grows.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const userMsg: Msg = { role: "user", text: q, id: `u-${Date.now()}` };
    const hits = rank(q);
    const { text: body, fallback } = compose(q, hits);
    const norbieMsg: Msg = { role: "norbie", text: body, sources: hits, fallback, id: `n-${Date.now()}` };
    setMessages(prev => [...prev, userMsg, norbieMsg]);
    setDraft("");
    inputRef.current?.focus();
  };

  const clearChat = () => { setMessages([]); setDraft(""); inputRef.current?.focus(); };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(draft);
    }
  };

  // Autogrow the textarea up to a cap so long questions stay readable but the
  // input doesn't eat the chat view.
  const onDraftChange = (v: string) => {
    setDraft(v);
    const el = inputRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    }
  };

  const hasChat = messages.length > 0;

  return (
    <div className="flex flex-col flex-1 min-h-0" style={{ fontFamily: FONT }}>
      {/* Norbie header */}
      <div className="flex items-center justify-between gap-3 pt-6 pb-4 flex-shrink-0" style={{ borderBottom: `1px solid ${c.border}` }}>
        <div className="flex items-center gap-3 min-w-0">
          <Image src={norbieface} alt="Norbie" className="w-10 h-10 rounded-full flex-shrink-0 object-cover" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold" style={{ color: c.heading }}>Norbie</span>
              <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md" style={{ color: razz, background: "rgba(166,20,195,0.10)" }}>Your AI FAQ Advisor</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11.5px]" style={{ color: c.muted }}>
              <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: "#10B981" }} />
              Online · searches the Norbielink FAQ library
            </div>
          </div>
        </div>
        {hasChat && (
          <button type="button" onClick={clearChat}
            className="flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-lg transition-colors"
            style={{ fontFamily: FONT, background: c.cardBg, border: `1px solid ${c.border}`, color: c.muted, cursor: "pointer" }}
            onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
            onMouseLeave={e => (e.currentTarget.style.background = c.cardBg)}>
            <X className="w-3.5 h-3.5" /> New chat
          </button>
        )}
      </div>

      {/* Chat body — scrolls */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto" style={{ paddingTop: 20, paddingBottom: 16 }}>
        {!hasChat && (
          <div className="flex flex-col items-center justify-center text-center h-full px-4">
            <h1 className="font-bold" style={{ color: c.heading, fontSize: 26, letterSpacing: "-0.01em", lineHeight: 1.2 }}>
              What can I help you find?
            </h1>
            <p className="text-[13.5px] mt-2 mb-6" style={{ color: c.muted, maxWidth: 520 }}>
              Ask anything about products, processes, and producer tools. I&apos;ll pull the answer from the FAQ library, or do my best if it isn&apos;t there yet.
            </p>
            <div className="flex flex-wrap justify-center gap-2" style={{ maxWidth: 720 }}>
              {SUGGESTIONS.map(({ label, icon: Icon }) => (
                <button key={label} type="button" onClick={() => send(label)}
                  className="flex items-center gap-1.5 text-[12.5px] px-3 py-2 rounded-full transition-colors"
                  style={{ fontFamily: FONT, background: c.chipBg, border: `1px solid ${c.border}`, color: c.text, cursor: "pointer" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = razz; e.currentTarget.style.color = razz; (e.currentTarget.querySelector("svg") as SVGElement).style.color = razz; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.color = c.text; (e.currentTarget.querySelector("svg") as SVGElement).style.color = c.muted; }}>
                  <Icon className="w-[13px] h-[13px]" style={{ color: c.muted }} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {hasChat && (
          <div className="mx-auto" style={{ maxWidth: 780 }}>
            {messages.map(m => m.role === "user" ? (
              <div key={m.id} className="flex justify-end mb-5">
                <div className="px-4 py-2.5 rounded-2xl text-[13.5px]" style={{ background: c.userBubble, color: c.text, maxWidth: "80%", borderBottomRightRadius: 6 }}>
                  {m.text}
                </div>
              </div>
            ) : (
              <NorbieMessage key={m.id} msg={m} c={c} razz={razz} onFollowUp={send} />
            ))}
          </div>
        )}
      </div>

      {/* Composer — pinned at the bottom */}
      <div className="flex-shrink-0 pt-3 pb-4" style={{ background: c.pageBg }}>
        <div className="mx-auto" style={{ maxWidth: 780 }}>
          <div className="relative rounded-2xl" style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 2px rgba(15,23,42,0.04)" }}>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={e => onDraftChange(e.target.value)}
              onKeyDown={onKey}
              rows={1}
              placeholder="Ask Norbie about Broker of Record, loss runs, bonds… / for commands"
              className="w-full bg-transparent outline-none resize-none"
              style={{
                fontFamily: FONT,
                fontSize: 14,
                color: c.text,
                padding: "14px 56px 14px 46px",
                lineHeight: 1.5,
              }}
            />
            <button type="button" aria-label="Attach file"
              className="absolute left-3 bottom-3 w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
              style={{ background: "transparent", color: c.muted, cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget.style.background = c.pillBg)}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
              <Paperclip className="w-4 h-4" />
            </button>
            <button type="button" aria-label="Send"
              onClick={() => send(draft)}
              disabled={!draft.trim()}
              className="absolute right-3 bottom-3 w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
              style={{
                background: draft.trim() ? razz : c.pillBg,
                color: draft.trim() ? "#fff" : c.muted,
                cursor: draft.trim() ? "pointer" : "not-allowed",
              }}>
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11.5px] text-center mt-2" style={{ color: c.faint }}>
            Norbie can make mistakes. Verify answers in the FAQ library before relying on them.
          </p>
        </div>
      </div>
    </div>
  );
}

function NorbieMessage({
  msg, c, razz, onFollowUp,
}: {
  msg: Extract<Msg, { role: "norbie" }>;
  c: Record<string, string>;
  razz: string;
  onFollowUp: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(msg.text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };
  // Pull a short list of related follow-up prompts from the first source's
  // sibling FAQs in the same category.
  const followUps = useMemo(() => {
    if (msg.sources.length === 0) return ["Show me a different topic", "Open a support ticket", "Draft an email to support"];
    const cat = msg.sources[0].category;
    return FAQS.filter(f => f.category === cat && f.q !== msg.sources[0].q).slice(0, 3).map(f => f.q);
  }, [msg.sources]);

  return (
    <div className="flex items-start gap-3 mb-6">
      <Image src={norbieface} alt="Norbie" className="w-8 h-8 rounded-full flex-shrink-0 object-cover mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="text-[13.5px] leading-[1.6]" style={{ color: c.text }}>{msg.text}</div>

        {/* Confidence marker */}
        <div className="flex items-center gap-1.5 text-[11.5px] mt-2" style={{ color: c.muted }}>
          <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: msg.fallback ? "#F59E0B" : "#10B981" }} />
          {msg.fallback
            ? "No direct FAQ match — this is a general suggestion."
            : `${msg.sources.length > 1 ? "High" : "Good"} confidence · based on ${msg.sources.length} FAQ source${msg.sources.length === 1 ? "" : "s"}`}
        </div>

        {/* Source citation — compact inline line, not a big card */}
        {msg.sources.length > 0 && (
          <div className="flex items-start gap-1.5 mt-1.5 text-[11.5px]" style={{ color: c.muted }}>
            <span className="flex-shrink-0">Source:</span>
            <div className="flex flex-wrap gap-x-1 gap-y-0.5 min-w-0">
              {msg.sources.map((src, i) => (
                <span key={src.q} className="inline-flex items-center gap-1">
                  {i > 0 && <span style={{ color: c.faint }}>·</span>}
                  <span className="font-semibold" style={{ color: razz }}>{src.category}</span>
                  <span className="truncate" style={{ color: c.text, maxWidth: 360 }} title={src.q}>— {src.q}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up chips — compact, single-line, consistent pill shape */}
        {followUps.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {followUps.map(fu => (
              <button key={fu} type="button" onClick={() => onFollowUp(fu)} title={fu}
                className="text-[12px] px-3 py-1.5 rounded-full transition-colors truncate"
                style={{ fontFamily: FONT, background: c.chipBg, border: `1px solid ${c.border}`, color: c.text, cursor: "pointer", maxWidth: 280 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = razz; e.currentTarget.style.color = razz; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.color = c.text; }}>
                {fu}
              </button>
            ))}
          </div>
        )}

        {/* Actions row */}
        <div className="flex items-center gap-1 mt-3">
          <button type="button" aria-label={copied ? "Copied" : "Copy answer"} onClick={copy}
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
            style={{ color: copied ? razz : c.muted, cursor: "pointer", background: "transparent" }}
            onMouseEnter={e => (e.currentTarget.style.background = c.pillBg)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button type="button" aria-label="Regenerate" onClick={() => onFollowUp(msg.sources[0]?.q ?? "")}
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
            style={{ color: c.muted, cursor: "pointer", background: "transparent" }}
            onMouseEnter={e => (e.currentTarget.style.background = c.pillBg)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button type="button" aria-label="Helpful"
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
            style={{ color: c.muted, cursor: "pointer", background: "transparent" }}
            onMouseEnter={e => (e.currentTarget.style.background = c.pillBg)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
            <ThumbsUp className="w-3.5 h-3.5" />
          </button>
          <button type="button" aria-label="Not helpful"
            className="w-7 h-7 flex items-center justify-center rounded-md transition-colors"
            style={{ color: c.muted, cursor: "pointer", background: "transparent" }}
            onMouseEnter={e => (e.currentTarget.style.background = c.pillBg)}
            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
            <ThumbsDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
