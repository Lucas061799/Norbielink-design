"use client";

import { useState, useMemo } from "react";
import {
  Search, ChevronDown, ChevronUp, HelpCircle,
  FileText, Building2, Hammer, ShieldCheck, Store, Package, Award, Layers, Wrench, Truck,
} from "lucide-react";

const FONT = "var(--font-montserrat), Montserrat, sans-serif";

type Category =
  | "All"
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

const CATEGORIES: { key: Category; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }[] = [
  { key: "All",                 icon: Layers       },
  { key: "General Questions",   icon: HelpCircle   },
  { key: "Registration",        icon: FileText     },
  { key: "General Liability",   icon: ShieldCheck  },
  { key: "Workers Comp",        icon: Hammer       },
  { key: "Small Business",      icon: Store        },
  { key: "Inland Marine",       icon: Package      },
  { key: "Bonds",               icon: Award        },
  { key: "Excess",              icon: Building2    },
  { key: "Builders Risk",       icon: Wrench       },
  { key: "Commercial Auto",     icon: Truck        },
];

interface FAQ {
  category: Exclude<Category, "All">;
  q: string;
  a: string;
}

// Content adapted from the BTIS Producer Tools FAQ page — full detailed answers.
const FAQS: FAQ[] = [
  // GENERAL QUESTIONS
  { category: "General Questions", q: "How do I request a Broker of Record change?",
    a: "Norbielink accepts Broker of Record letters exclusively during renewal periods, requiring submission between 5 full calendar days before and no more than 60 days prior to the renewal date. The letter must appear on the insured's letterhead or an Acord form, displaying the broker's name as it appears on their insurance license, and must be signed and dated by someone with authority (corporate officer, partner, sole proprietor, or LLC manager/member). Following receipt, we notify the incumbent broker, who receives 5 full calendar days to submit a rescinding letter — a period that cannot be waived except by the incumbent broker themselves." },
  { category: "General Questions", q: "I need to issue a certificate. How is that completed?",
    a: "Brokers can issue Certificates of Insurance using an Acord 25 form, which we provide as a blank template available through the Forms & Applications section under Producer Tools. The original certificate is also attached to the initial binding email sent upon policy issuance; if that email is unavailable, producers should follow the instructions above to generate a new certificate. For additional assistance, the support line is 877.649.6682." },
  { category: "General Questions", q: "I need to order loss runs. How do I order them?",
    a: "Loss runs can be requested via the online loss run request form located in the Underwriting Services section, or by emailing lossruns@btisinc.com with the policy number referenced. The turnaround time for fulfilling loss run requests typically ranges from 7 to 10 days." },

  // REGISTRATION
  { category: "Registration", q: "What are the premium requirements?",
    a: "Registration with Norbielink involves no premium commitments or minimum premium requirements, making the platform accessible to brokers regardless of their size or experience level." },
  { category: "Registration", q: "What sets your online marketplace apart?",
    a: "The marketplace provides user-friendly navigation paired with access to 30 carrier partners offering 17 distinctive programs, enabling brokers to easily tailor solutions and create growth opportunities for their clients." },

  // GENERAL LIABILITY
  { category: "General Liability", q: "Does Norbielink have a general liability insurance market for smaller artisan contractors?",
    a: "We offer carrier partners providing more than 50 eligible artisan and trade contractor general liability classes specifically designed for small-to-medium sized operations." },
  { category: "General Liability", q: "What types of industry-specific endorsements are available for contractor general liability coverage?",
    a: "Carriers provide key endorsements including faulty workmanship coverage, blanket additional insured riders, completed operations protection, primary coverage wording, and waiver of subrogation provisions." },
  { category: "General Liability", q: "I have clients that work near water. Does Norbielink have market access to carriers that can offer coverage for this specific risk exposure?",
    a: "Norbielink partners with Starr Marine, a specialized carrier offering marine contractor general liability insurance designed for businesses working on or near water with water-related exposures." },

  // WORKERS COMP
  { category: "Workers Comp", q: "Does Norbielink have a workers' compensation market for other types of businesses outside of the construction industry?",
    a: "Yes — Norbielink offers workers' compensation coverage for diverse non-construction operations including retail stores, offices, consulting firms, and various service-related businesses." },
  { category: "Workers Comp", q: "I have clients who are considered artisan contractors. Does Norbielink have a market for these types of specialty businesses?",
    a: "Norbielink partners with carriers offering workers' compensation for numerous artisan contractor class codes including electrical wiring, stone/tile/marble installation, HVAC equipment installation, cabinet work, alarm installation, and additional specialty trades." },
  { category: "Workers Comp", q: "Does Norbielink have a market for owner-only workers' compensation policies?",
    a: "Yes — we work with several carriers providing owner-only workers' compensation policies designed for businesses with no employees or payroll." },
  { category: "Workers Comp", q: "How do I submit an audit dispute?",
    a: "Audit disputes are submitted by completing the Clear Spring audit dispute form with supporting documentation and emailing both to cswcaudits@btisinc.com for processing." },

  // SMALL BUSINESS
  { category: "Small Business", q: "Does Norbielink have markets for home-based businesses?",
    a: "Norbielink offers coverage for home-based businesses including home-based contracting operations, with a complete listing of eligible classes available on our products page." },
  { category: "Small Business", q: "I have small business clients that operate as nonprofits. Does Norbielink have a market for these types of businesses?",
    a: "Norbielink provides market access for several nonprofit small businesses, including class codes for Arts & Culture, Community Associations, Houses of Worship, Foundations, Theater Companies, and Youth Sports Teams / Multi-Sport Associations." },
  { category: "Small Business", q: "How do I know if my client's small business qualifies for a BOP?",
    a: "BOP eligibility depends on factors including business type and size, extent of offsite activities, and required liability limits; brokers should contact Norbielink to determine individual client eligibility." },
  { category: "Small Business", q: "Does my client's business need cyber insurance?",
    a: "Cyber insurance protects businesses from cyber-attack liability and is particularly important for businesses that sell products or services online, use cell phones / computers / POS systems, or store sensitive customer data." },

  // INLAND MARINE
  { category: "Inland Marine", q: "Do submissions that are completed online automatically renew?",
    a: "Policies do not automatically renew unless the producer or insured requests renewal with required documentation; eligible policies receive a renewal notice approximately 60 days before expiration with renewal instructions." },

  // BONDS
  { category: "Bonds", q: "What would be considered an ineligible bond risk?",
    a: "Ineligible applicants include those with Chapter 7 bankruptcy in petition phase, Chapter 11 or Chapter 13 bankruptcy in preliminary phase, or any applicants with unresolved bond payouts." },
  { category: "Bonds", q: "Once I receive a quote for a bond, how long will it remain valid?",
    a: "Quotes for Contractor License Bonds in California, Oregon, and Washington remain valid for 60 days." },
  { category: "Bonds", q: "What steps must be taken after a bond has been issued?",
    a: "California bonds receive electronic filing with the State License Board. Oregon requires the insured to mail or deliver the original bond form and Power of Attorney to the Oregon Construction Contractors Board. Washington requires the insured to mail or deliver the original bond form and Power of Attorney to the Washington Department of Labor & Industries." },
  { category: "Bonds", q: "What is the commission on contractor license bonds?",
    a: "Commission rates are 30% for California, 30% for Oregon, and 25% for Washington. Commercial bond commissions vary based on carrier approval and bond type." },

  // EXCESS
  { category: "Excess", q: "If I place an excess policy for a client through Norbielink, will it be automatically renewed?",
    a: "Excess policies do not automatically renew; however, renewal pricing is simplified by completing an online application including the expiring policy number and submitting to the excess service team." },
  { category: "Excess", q: "Can Norbielink provide my commercial clients with financing for excess liability insurance?",
    a: "Yes — financing is available; however, accounts require a minimum premium per million of coverage, and brokers should contact Norbielink to learn specific financing options." },
  { category: "Excess", q: "Does Norbielink have a market that can offer a short-term excess policy?",
    a: "Carriers write one-year or longer excess policies; short-term policies can be considered for qualifying accounts in certain circumstances but must have a minimum duration of 90 days." },

  // BUILDERS RISK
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

  // COMMERCIAL AUTO
  { category: "Commercial Auto", q: "Does Norbielink offer claims assistance in the event of an accident?",
    a: "Commercial auto carriers provide 24/7 toll-free claims reporting, allowing clients immediate access to file claims without waiting." },
  { category: "Commercial Auto", q: "What types of commercial auto risks may be considered ineligible for coverage?",
    a: "Ineligible risks include vehicles over 66,000 GVW or stated amounts exceeding $150,000; emergency vehicles; cement / concrete trucks; garbage or residential recycling vehicles; septic tank waste removal vehicles; truck tractors and logging trucks; armed security guard transport; passenger transportation (taxi, limousine); hazardous material hauling; and courier services with special time constraints." },
  { category: "Commercial Auto", q: "I have business clients with drivers who have motor vehicle violations. Will this make the business ineligible for commercial auto coverage? What about newly licensed drivers?",
    a: "Businesses with drivers having points or lacking experience undergo underwriting review; brokers uncertain about driver qualification should contact Norbielink experts for assessment." },
];

export default function FAQs({ isDark = false }: { isDark?: boolean }) {
  const c = {
    text:        isDark ? "#F9FAFB" : "#1F2937",
    muted:       isDark ? "#8B8FA8" : "#6B7280",
    border:      isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB",
    borderStrong:isDark ? "rgba(255,255,255,0.18)" : "#D1D5DB",
    cardBg:      isDark ? "#1E2240" : "#ffffff",
    hoverBg:     isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB",
    pillBg:      isDark ? "rgba(255,255,255,0.04)" : "#F4F4F5",
  };
  const btnGrad = "linear-gradient(90deg, #5C2ED4 0%, #A614C3 65%)";

  const [activeCat, setActiveCat] = useState<Category>("All");
  const [search, setSearch] = useState("");
  // Default to expanded — answers are the primary content; the user shouldn't
  // need to click every row to see them. The chevron still toggles per-row.
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQS.filter(faq => {
      if (activeCat !== "All" && faq.category !== activeCat) return false;
      if (!q) return true;
      return faq.q.toLowerCase().includes(q) || faq.a.toLowerCase().includes(q);
    });
  }, [activeCat, search]);

  // Group filtered results by category — only relevant when "All" is selected.
  const grouped = useMemo(() => {
    const order: Category[] = ["General Questions", "Registration", "General Liability", "Workers Comp",
      "Small Business", "Inland Marine", "Bonds", "Excess", "Builders Risk", "Commercial Auto"];
    return order
      .map(cat => ({ cat, items: filtered.filter(f => f.category === cat) }))
      .filter(g => g.items.length > 0);
  }, [filtered]);

  const toggleExpand = (key: string) => {
    setCollapsed(prev => {
      const s = new Set(prev);
      if (s.has(key)) s.delete(key); else s.add(key);
      return s;
    });
  };
  // Expand all → clear the collapsed set. Collapse all → mark every visible row collapsed.
  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => {
    const allKeys = new Set<string>();
    grouped.forEach(g => g.items.forEach((_, idx) => allKeys.add(`${activeCat}-${g.cat}-${idx}`)));
    setCollapsed(allKeys);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0" style={{ fontFamily: FONT }}>
      <div className="flex-1 min-h-0 overflow-y-auto pt-7" style={{ paddingBottom: 48 }}>

        {/* Page header — title + description left, search right */}
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <div>
            <h1 className="text-[22px] font-bold" style={{ color: c.text, marginBottom: 2 }}>FAQs</h1>
            <p className="text-[13px]" style={{ color: c.muted }}>
              Quick answers about products, processes, and producer tools.
            </p>
          </div>
          <div className="relative flex-shrink-0 w-full md:w-[360px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: c.muted }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search FAQs by keyword…"
              className="w-full bg-transparent outline-none text-[12px]"
              style={{ fontFamily: FONT, background: c.cardBg, border: `1px solid ${c.border}`, borderRadius: 8, padding: "6.5px 12px 6.5px 32px", color: c.text }}
            />
          </div>
        </div>

        {/* Category tabs — segmented control, horizontally scrollable on narrow viewports */}
        <div className="mb-4 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg"
            style={{ background: c.pillBg, border: `1px solid ${c.border}` }}>
            {CATEGORIES.map(({ key, icon: Icon }) => {
              const active = activeCat === key;
              return (
                <button key={key} type="button"
                  onClick={() => { setActiveCat(key); setCollapsed(new Set()); }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer transition-all whitespace-nowrap"
                  style={{ fontFamily: FONT,
                    background: active ? (isDark ? "#1E2240" : "#ffffff") : "transparent",
                    color: active ? (isDark ? "#fff" : c.text) : c.muted,
                    boxShadow: active ? "0 1px 2px rgba(15,23,42,0.06)" : "none" }}>
                  <Icon className="w-[13px] h-[13px]" style={{ color: active ? "#A614C3" : c.muted }} />
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expand-all / collapse-all controls */}
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <span className="text-[12px]" style={{ color: c.muted }}>
            Showing <span style={{ color: c.text, fontWeight: 600 }}>{filtered.length}</span> {filtered.length === 1 ? "question" : "questions"}
            {activeCat !== "All" && (
              <> in <span style={{ color: "#A614C3", fontWeight: 600 }}>{activeCat}</span></>
            )}
          </span>
          <div className="flex items-center gap-2">
            <button onClick={expandAll}
              className="text-[11.5px] font-medium px-2.5 py-1 rounded-lg transition-colors"
              style={{ fontFamily: FONT, background: c.cardBg, border: `1px solid ${c.border}`, color: c.text, cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
              onMouseLeave={e => (e.currentTarget.style.background = c.cardBg)}>
              Expand all
            </button>
            <button onClick={collapseAll}
              className="text-[11.5px] font-medium px-2.5 py-1 rounded-lg transition-colors"
              style={{ fontFamily: FONT, background: c.cardBg, border: `1px solid ${c.border}`, color: c.text, cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
              onMouseLeave={e => (e.currentTarget.style.background = c.cardBg)}>
              Collapse all
            </button>
          </div>
        </div>

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="rounded-2xl px-10 py-12 text-center"
            style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
            <HelpCircle className="w-7 h-7 mx-auto mb-2" style={{ color: c.muted }} />
            <p className="text-[13px] font-medium" style={{ color: c.text }}>No matching FAQs</p>
            <p className="text-[12px] mt-1" style={{ color: c.muted }}>Try a different category or clear the search.</p>
          </div>
        )}

        {/* FAQ groups */}
        {grouped.map(({ cat, items }) => (
          <div key={cat} className="mb-5">
            {activeCat === "All" && (
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
                <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>{cat}</h2>
              </div>
            )}
            <div className="rounded-2xl overflow-hidden"
              style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
              {items.map((faq, idx) => {
                const key = `${activeCat}-${cat}-${idx}`;
                const open = !collapsed.has(key);
                return (
                  <div key={key} style={{ borderTop: idx === 0 ? "none" : `1px solid ${c.border}` }}>
                    <button
                      onClick={() => toggleExpand(key)}
                      className="w-full px-5 py-4 flex items-start justify-between gap-3 text-left transition-colors"
                      style={{ background: "transparent" }}
                      onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                      <span className="text-[13px] font-semibold" style={{ color: c.text, lineHeight: 1.45 }}>{faq.q}</span>
                      <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
                        {activeCat === "All" && (
                          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md hidden md:inline-block"
                            style={{ background: "rgba(166,20,195,0.08)", color: "#A614C3" }}>
                            {faq.category}
                          </span>
                        )}
                        {open
                          ? <ChevronUp className="w-4 h-4" style={{ color: c.muted }} />
                          : <ChevronDown className="w-4 h-4" style={{ color: c.muted }} />}
                      </div>
                    </button>
                    {open && (
                      <div className="px-5 pb-5 text-[12.5px]" style={{ color: c.text, lineHeight: 1.6 }}>
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
