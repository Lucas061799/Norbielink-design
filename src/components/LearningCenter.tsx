"use client";

import { useState, useMemo, useRef } from "react";
import {
  Search, Calendar, Video, FileText, BookOpen, GraduationCap, PlayCircle, ExternalLink,
  Layers, Wrench, ShieldCheck, Truck, Building2, Store, Hammer, Package, Sparkles,
  ListChecks, FilePen, ShieldAlert, FileSearch, CreditCard, UserCog, Users, Settings, BarChart3,
  HelpCircle,
} from "lucide-react";

const FONT = "var(--font-montserrat), Montserrat, sans-serif";

type Tab = "All" | "Topics" | "Webinars" | "Tutorials" | "Marketing Materials";

const TABS: { key: Tab; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }[] = [
  { key: "All",                  icon: Layers      },
  { key: "Topics",               icon: HelpCircle  },
  { key: "Webinars",             icon: Video       },
  { key: "Tutorials",            icon: PlayCircle  },
  { key: "Marketing Materials",  icon: FileText    },
];

// ── BROWSE BY TOPIC ──────────────────────────────────────────────────
// The main CTA section: each card has Watch video + View guide. This is
// the thing the user wanted to put in prominent view.
interface Topic {
  title: string;
  blurb: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties; strokeWidth?: number }>;
}
const TOPICS: Topic[] = [
  { title: "Submitting an endorsement", blurb: "Add, remove, or change coverage on an active policy.",     Icon: FilePen      },
  { title: "Reporting a claim",         blurb: "File a new loss or follow one already in motion.",         Icon: ShieldAlert  },
  { title: "Requesting loss runs",      blurb: "Pull a carrier's loss history to support an underwriter.", Icon: FileSearch   },
  { title: "Billing & payments",        blurb: "Invoices, payment methods, and commission statements.",    Icon: CreditCard   },
  { title: "Managing users & admins",   blurb: "Add teammates, change roles, deactivate accounts.",        Icon: UserCog      },
  { title: "Quoting & appetite",        blurb: "Start a quote, check appetite, troubleshoot declines.",    Icon: Sparkles     },
  { title: "Getting started",           blurb: "First login, dashboard tour, finishing agency setup.",     Icon: Users        },
  { title: "Certificates (COIs)",       blurb: "Generate, email, and track certificates for a client.",    Icon: FileText     },
  { title: "Reports & commissions",     blurb: "Pull the reports your accounting team needs.",             Icon: BarChart3    },
  { title: "Account settings",          blurb: "Password, notifications, and workspace preferences.",      Icon: Settings     },
];

// ── UPCOMING WEBINARS ────────────────────────────────────────────────
interface UpcomingWebinar {
  title: string;
  time: string;
  url: string;
}
const UPCOMING: UpcomingWebinar[] = [
  { title: "Nowcerts Lite Webinar",    time: "Monthly at 10:00 am PT",    url: "https://www.bigmarker.com/btis-inc" },
  { title: "Tivly Webinar",            time: "Monthly at 11:00 am PT",    url: "https://www.bigmarker.com/btis-inc" },
  { title: "Outmarket + ProSuite",     time: "Monthly at 11:30 am PT",    url: "https://www.bigmarker.com/btis-inc" },
];

// ── ON-DEMAND WEBINARS ──────────────────────────────────────────────
type WebinarTopic = "Workers' Comp" | "Professional Liability" | "Property & GL" | "Specialty Programs" | "Events & Entertainment" | "Carrier Education" | "Agency Growth";
interface Webinar {
  topic: WebinarTopic;
  title: string;
  date: string;
  url: string;
}
const WEBINARS: Webinar[] = [
  // Workers' Comp
  { topic: "Workers' Comp", title: "Berkshire Hathaway GUARD: Workers' Comp — Why Choose GUARD?", date: "Nov 11, 2025",
    url: "https://www.bigmarker.com/recordings/d0eb87ffed7b" },
  { topic: "Workers' Comp", title: "Berkshire Hathaway GUARD: History, Insights & New Opportunities", date: "Jun 25, 2025",
    url: "https://www.bigmarker.com/recordings/025a457727b5" },
  { topic: "Workers' Comp", title: "Elevate Your Agency: How Norbielink Boosts Your WC Success", date: "Oct 11, 2023",
    url: "https://www.bigmarker.com/btis-inc/Expand-Your-Reach-with-BTIS-Access-Multiple-Top-Carriers-for-Workers-Compensation-Insurance" },

  // Professional Liability
  { topic: "Professional Liability", title: "USLI | NonProfits: Social & Human Services", date: "Jun 17, 2026",
    url: "https://www.bigmarker.com/recordings/4c16d97175a3" },
  { topic: "Professional Liability", title: "Consultants Errors & Omissions Insurance", date: "Jul 23, 2025",
    url: "https://www.bigmarker.com/recordings/fb9e65679ed7" },
  { topic: "Professional Liability", title: "Nonprofit Management Liability", date: "Jun 18, 2025",
    url: "https://www.bigmarker.com/recordings/84842ad4c93f" },
  { topic: "Professional Liability", title: "Valion Professional Liability with Doe and Emuss", date: "Jan 25, 2025",
    url: "https://www.bigmarker.com/recordings/ddf9398c2605" },
  { topic: "Professional Liability", title: "Social / Human Services: An Emerging Market #2", date: "Jan 15, 2025",
    url: "https://www.bigmarker.com/recordings/e66d241f7db2" },
  { topic: "Professional Liability", title: "Social / Human Services: An Emerging Market #1", date: "Oct 22, 2024",
    url: "https://www.bigmarker.com/recordings/9408edaff58a" },

  // Property & GL
  { topic: "Property & GL", title: "ABC of Construction with USLI", date: "May 20, 2026",
    url: "https://www.bigmarker.com/recordings/8ee51c8b0f03" },
  { topic: "Property & GL", title: "Catering & Bartending Services with USLI", date: "Mar 11, 2026",
    url: "https://www.bigmarker.com/recordings/27d323967253" },
  { topic: "Property & GL", title: "Premises Coverage with USLI", date: "Feb 18, 2026",
    url: "https://www.bigmarker.com/recordings/b0b60446fcb8" },
  { topic: "Property & GL", title: "Home-Based Business Holiday", date: "Nov 12, 2025",
    url: "https://www.bigmarker.com/recordings/1d37e01d25a1" },
  { topic: "Property & GL", title: "USLI's Land Leased to Others Product", date: "Apr 18, 2025",
    url: "https://www.bigmarker.com/recordings/1c1f4dc1dd56" },
  { topic: "Property & GL", title: "Hospitality Insurance and Food & Beverage", date: "Mar 19, 2025",
    url: "https://www.bigmarker.com/recordings/d108a79d96be" },
  { topic: "Property & GL", title: "All Things Habitational: Condos, Vacants, Dwellings", date: "Feb 19, 2025",
    url: "https://www.bigmarker.com/recordings/c58cefc88f16" },
  { topic: "Property & GL", title: "Home-Based Business: The Gift of Insurance", date: "Nov 19, 2024",
    url: "https://www.bigmarker.com/recordings/44269b94780c" },

  // Specialty Programs
  { topic: "Specialty Programs", title: "Allied Health Sector with USLI", date: "Dec 17, 2025",
    url: "https://www.bigmarker.com/recordings/15efb1bff597" },
  { topic: "Specialty Programs", title: "Insuring Sports Associations, Camps, Clinics & Teams", date: "Aug 20, 2025",
    url: "https://www.bigmarker.com/recordings/b82905a97b65" },
  { topic: "Specialty Programs", title: "Flux Cannabis and Hemp Insurance", date: "Apr 17, 2025",
    url: "https://www.bigmarker.com/recordings/d39304b2dbee" },
  { topic: "Specialty Programs", title: "Recreational Sports Teams: Fall & Winter Edition", date: "Oct 8, 2024",
    url: "https://www.bigmarker.com/recordings/15444e613b65" },

  // Events & Entertainment
  { topic: "Events & Entertainment", title: "Special Events Made Easy 2", date: "Oct 22, 2025",
    url: "https://www.bigmarker.com/recordings/da641ba63000" },
  { topic: "Events & Entertainment", title: "Special Events Made Easy", date: "May 14, 2025",
    url: "https://www.bigmarker.com/recordings/9a4df47a8e9a" },

  // Carrier Education
  { topic: "Carrier Education", title: "Lloyd's of London: History, Insight & New Opportunities", date: "Jul 24, 2024",
    url: "https://www.bigmarker.com/btis-inc/Lloyds-of-London-History-Insight-and-New-Opportunities" },

  // Agency Growth
  { topic: "Agency Growth", title: "ProSuite + Outmarket — A.I.-Powered Quote Comparison", date: "Sep 25, 2025",
    url: "https://www.bigmarker.com/recordings/8e649c1c01a5" },
  { topic: "Agency Growth", title: "Navigating the CA Bond Limit Increase", date: "Oct 19, 2022",
    url: "https://www.bigmarker.com/recordings/8eead7921b8b" },
];

// ── VIDEO TUTORIALS ─────────────────────────────────────────────────
interface Tutorial { title: string; }
const TUTORIALS: Tutorial[] = [
  { title: "Welcome to Norbielink" },
  { title: "Welcome Tutorial" },
  { title: "BOP Marketplace Tutorial" },
  { title: "General Liability Marketplace" },
  { title: "Workers' Comp Marketplace Tutorial" },
  { title: "Valion Professional Liability Tutorial" },
  { title: "NowCerts Tutorial" },
];

// ── MARKETING MATERIALS ─────────────────────────────────────────────
type MaterialCategory = "General Resources" | "Client Facing" | "General Liability" | "Workers Comp" | "Small Business / BOP" | "Inland Marine" | "Excess" | "Commercial Auto" | "Builders Risk";
interface Material { category: MaterialCategory; title: string; url: string; }
const MATERIALS: Material[] = [
  { category: "General Resources", title: "Program Overview Flipbook",      url: "https://btisinc.hflip.co/40d7acb0ba.html" },
  { category: "General Resources", title: "Department Emails",                url: "https://btisinc.hflip.co/0087a8f4c6.html" },
  { category: "General Resources", title: "NowCerts Integration",             url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/NowCerts_Lite_flyer__010925.pdf" },
  { category: "General Resources", title: "Norbielink Flyer — Front",         url: "https://marketplace.btisinc.com/wp-content/uploads/2026/01/Final-version-Front.pdf" },
  { category: "General Resources", title: "Norbielink Flyer — ProSuite Back", url: "https://marketplace.btisinc.com/wp-content/uploads/2026/01/Final-version-back.pdf" },

  { category: "Client Facing", title: "5 Basic Rules for Ladder Safety",                url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/5-Basic-Rules-For-Ladder-Safety_011824.pdf" },
  { category: "Client Facing", title: "Manual Materials Handling",                      url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/Manual-Materials-Handling_011624.pdf" },
  { category: "Client Facing", title: "Working at Heights Fall Protection Plans",       url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/Working-At-Heights-Fall-Protection-Plans%E2%80%93011524.pdf" },
  { category: "Client Facing", title: "Food and Beverage Changes (Effective 9/1/24)",   url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/Food-and-Beverage-Changes_011524.pdf" },
  { category: "Client Facing", title: "Oily Rags Safe Handling & Storage",              url: "https://marketplace.btisinc.com/wp-content/uploads/2025/05/Oily-Rags-Small-Business-Guide.pdf" },

  { category: "General Liability", title: "General Liability — Overview",                url: "https://marketplace.btisinc.com/wp-content/uploads/2026/03/GL_proprietary_hilites_031626.pdf" },
  { category: "General Liability", title: "Best Choice — Overview",                       url: "https://marketplace.btisinc.com/wp-content/uploads/2025/08/best_choice_highlights_082825.pdf" },
  { category: "General Liability", title: "Best Choice Contractor Learning Academy",      url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/bc_cna_risk_control_060625.pdf" },
  { category: "General Liability", title: "Best Choice — Digital Flipbook",               url: "https://btisinc.hflip.co/61fd27579f.html" },
  { category: "General Liability", title: "Brivado — Overview",                           url: "https://marketplace.btisinc.com/wp-content/uploads/2026/03/brivado_highlights_030226.pdf" },
  { category: "General Liability", title: "Clear Spring — Overview",                      url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/clear_spring_highlights_100323.pdf" },
  { category: "General Liability", title: "RLI Contrac Pac — Overview",                   url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/rli_contrac_pac_highlights_070125.pdf" },

  { category: "Workers Comp", title: "Workers' Comp — Overview",                          url: "https://marketplace.btisinc.com/wp-content/uploads/2026/03/WC_hilites_031626.pdf" },
  { category: "Workers Comp", title: "Workers' Comp — Audit Guide",                       url: "https://marketplace.btisinc.com/wp-content/uploads/2024/09/WC-Audit-Guide.pdf" },
  { category: "Workers Comp", title: "Clear Spring — Overview",                           url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/WC_clear_spring_overview_121324.pdf" },
  { category: "Workers Comp", title: "Pie Insurance",                                     url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/pie_insurance_091123.pdf" },
  { category: "Workers Comp", title: "Employers Workers Comp",                            url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/wc_employers_042925.pdf" },
  { category: "Workers Comp", title: "ICW Group",                                         url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/icw_group_041125.pdf" },

  { category: "Small Business / BOP", title: "RLI Home-Based Business — Overview",        url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/RLI_homebased_biz_090723-2.pdf" },
  { category: "Small Business / BOP", title: "BTIS Special Events Insurance",             url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/special_events_090123.pdf" },
  { category: "Small Business / BOP", title: "VALION Professional Liability",             url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/Valion_012925.pdf" },

  { category: "Inland Marine",       title: "Rivet — Overview",                 url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/rivet_im_072925.pdf" },
  { category: "Excess",              title: "Excess — Overview",                url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/excess_overview_083023-1.pdf" },
  { category: "Commercial Auto",     title: "Kemper / Infinity — Overview",    url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/CA_kemper_infinity_102423.pdf" },
  { category: "Builders Risk",       title: "One-Shot® Builders Risk",         url: "https://marketplace.btisinc.com/wp-content/uploads/2025/12/builders_risk_102423-1.pdf" },
];

const MATERIAL_ICON: Record<MaterialCategory, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  "General Resources":    Sparkles,
  "Client Facing":        BookOpen,
  "General Liability":    ShieldCheck,
  "Workers Comp":         Wrench,
  "Small Business / BOP": Store,
  "Inland Marine":        Package,
  "Excess":               Building2,
  "Commercial Auto":      Truck,
  "Builders Risk":        Hammer,
};

export default function LearningCenter({ isDark = false }: { isDark?: boolean }) {
  const c = {
    text:    isDark ? "#F9FAFB" : "#1F2937",
    muted:   isDark ? "#8B8FA8" : "#6B7280",
    border:  isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB",
    cardBg:  isDark ? "#1E2240" : "#ffffff",
    hoverBg: isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB",
    pillBg:  isDark ? "rgba(255,255,255,0.04)" : "#F4F4F5",
  };
  const btnGrad = "linear-gradient(90deg, #5C2ED4 0%, #A614C3 65%)";

  const [search, setSearch] = useState("");

  const scrollRef     = useRef<HTMLDivElement>(null);
  const topicsRef     = useRef<HTMLDivElement>(null);
  const webinarsRef   = useRef<HTMLDivElement>(null);
  const tutorialsRef  = useRef<HTMLDivElement>(null);
  const materialsRef  = useRef<HTMLDivElement>(null);

  const scrollToSection = (key: Tab) => {
    const container = scrollRef.current;
    const map: Record<Tab, React.RefObject<HTMLDivElement | null> | null> = {
      "All": null,
      "Topics": topicsRef,
      "Webinars": webinarsRef,
      "Tutorials": tutorialsRef,
      "Marketing Materials": materialsRef,
    };
    if (!container) return;
    if (key === "All") {
      container.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const target = map[key]?.current;
    if (!target) return;
    const top = container.scrollTop + (target.getBoundingClientRect().top - container.getBoundingClientRect().top) - 16;
    container.scrollTo({ top, behavior: "smooth" });
  };

  const matchSearch = (text: string) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return text.toLowerCase().includes(q);
  };

  const filteredTopics    = useMemo(() => TOPICS.filter(t => matchSearch(`${t.title} ${t.blurb}`)), [search]);
  const filteredWebinars  = useMemo(() => WEBINARS.filter(w => matchSearch(`${w.title} ${w.topic} ${w.date}`)), [search]);
  const filteredTutorials = useMemo(() => TUTORIALS.filter(t => matchSearch(t.title)), [search]);
  const filteredMaterials = useMemo(() => MATERIALS.filter(m => matchSearch(`${m.title} ${m.category}`)), [search]);
  const filteredUpcoming  = useMemo(() => UPCOMING.filter(w => matchSearch(`${w.title} ${w.time}`)), [search]);

  const webinarsByTopic = useMemo(() => {
    const order: WebinarTopic[] = ["Workers' Comp", "Professional Liability", "Property & GL", "Specialty Programs", "Events & Entertainment", "Carrier Education", "Agency Growth"];
    return order.map(topic => ({ topic, items: filteredWebinars.filter(w => w.topic === topic) })).filter(g => g.items.length > 0);
  }, [filteredWebinars]);

  const materialsByCategory = useMemo(() => {
    const order: MaterialCategory[] = ["General Resources", "Client Facing", "General Liability", "Workers Comp", "Small Business / BOP", "Inland Marine", "Excess", "Commercial Auto", "Builders Risk"];
    return order.map(cat => ({ cat, items: filteredMaterials.filter(m => m.category === cat) })).filter(g => g.items.length > 0);
  }, [filteredMaterials]);

  const showTopics     = filteredTopics.length > 0;
  const showUpcoming   = filteredUpcoming.length > 0;
  const showWebinars   = webinarsByTopic.length > 0;
  const showTutorials  = filteredTutorials.length > 0;
  const showMaterials  = materialsByCategory.length > 0;
  const nothingMatches = !showTopics && !showUpcoming && !showWebinars && !showTutorials && !showMaterials;

  return (
    <div className="flex flex-col flex-1 min-h-0" style={{ fontFamily: FONT }}>
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto pt-7" style={{ paddingBottom: 48 }}>

        {/* Hero */}
        <div className="rounded-2xl mb-5 overflow-hidden relative"
          style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
          <div style={{ height: 4, background: btnGrad }} />
          <div className="px-7 py-6 flex items-start gap-4">
            <div className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(166,20,195,0.10)" }}>
              <GraduationCap className="w-5 h-5" style={{ color: "#A614C3" }} />
            </div>
            <div>
              <h1 className="text-[22px] font-bold" style={{ color: c.text, marginBottom: 2 }}>Learning Center</h1>
              <p className="text-[13px] font-semibold mb-1"
                style={{ background: btnGrad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent", display: "inline-block" }}>
                Grow Your Skills. Grow Your Business.
              </p>
              <p className="text-[12.5px]" style={{ color: c.muted, lineHeight: 1.55 }}>
                Quick, practical training for insurance professionals — webinars, videos, and tools to help you stay informed and succeed.
              </p>
            </div>
          </div>
        </div>

        {/* Search + tabs row */}
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg"
              style={{ background: c.pillBg, border: `1px solid ${c.border}` }}>
              {TABS.map(({ key, icon: Icon }) => (
                <button key={key} type="button" onClick={() => scrollToSection(key)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium cursor-pointer transition-colors whitespace-nowrap outline-none focus:outline-none"
                  style={{ fontFamily: FONT, background: "transparent", color: c.muted, border: "none" }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = isDark ? "#1E2240" : "#ffffff";
                    e.currentTarget.style.color = isDark ? "#fff" : c.text;
                    const svg = e.currentTarget.querySelector("svg");
                    if (svg) svg.style.color = "#A614C3";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.color = c.muted;
                    const svg = e.currentTarget.querySelector("svg");
                    if (svg) svg.style.color = c.muted;
                  }}>
                  <Icon className="w-[13px] h-[13px]" style={{ color: c.muted }} />
                  {key}
                </button>
              ))}
            </div>
          </div>
          <div className="relative flex-shrink-0 w-full md:w-[320px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: c.text }} strokeWidth={2.2} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search topics, webinars, tutorials…"
              className="w-full bg-transparent outline-none text-[12px] font-medium"
              style={{ fontFamily: FONT, background: c.cardBg, border: `1px solid ${isDark ? "rgba(255,255,255,0.18)" : "#D1D5DB"}`, borderRadius: 8, padding: "6.5px 12px 6.5px 32px", color: c.text }} />
          </div>
        </div>

        {/* Empty state */}
        {nothingMatches && (
          <div className="rounded-2xl px-10 py-12 text-center"
            style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
            <GraduationCap className="w-7 h-7 mx-auto mb-2" style={{ color: c.muted }} />
            <p className="text-[13px] font-medium" style={{ color: c.text }}>No matching resources</p>
            <p className="text-[12px] mt-1" style={{ color: c.muted }}>Try a different tab or clear the search.</p>
          </div>
        )}

        {/* ── BROWSE BY TOPIC — new headline section with the Watch video +
               View guide CTAs. First so help-seekers land on it directly. */}
        {showTopics && (
          <div ref={topicsRef} className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
              <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>Browse by topic</h2>
              <span className="text-[11.5px]" style={{ color: c.muted }}>· {filteredTopics.length} topics</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredTopics.map(({ title, blurb, Icon }) => (
                <div key={title}
                  className="rounded-2xl p-4 flex flex-col"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                  <div className="flex items-start gap-3 mb-3">
                    <div className="rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ width: 34, height: 34, background: "rgba(166,20,195,0.10)" }}>
                      <Icon className="w-[16px] h-[16px]" style={{ color: "#A614C3" }} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold leading-tight" style={{ color: c.text }}>{title}</div>
                      <div className="text-[12px] mt-1 leading-snug" style={{ color: c.muted }}>{blurb}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-auto">
                    {[
                      { label: "Watch video", Icon: PlayCircle },
                      { label: "View guide",  Icon: ListChecks },
                    ].map(({ label, Icon: ActionIcon }) => (
                      <button key={label} type="button"
                        className="flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 cursor-pointer transition-colors outline-none focus:outline-none"
                        style={{ background: c.hoverBg, border: `1px solid ${c.border}` }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = "#A614C3")}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                        <ActionIcon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#A614C3" }} strokeWidth={2} />
                        <span className="text-[12px] font-semibold leading-tight" style={{ color: c.text }}>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── WEBINARS (upcoming + on-demand share one jump target) ─ */}
        {(showUpcoming || showWebinars) && <div ref={webinarsRef} style={{ scrollMarginTop: 16 }} />}
        {showUpcoming && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
              <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>Upcoming Webinars</h2>
              <span className="text-[11.5px]" style={{ color: c.muted }}>· monthly recurring</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {filteredUpcoming.map(w => (
                <a key={w.title} href={w.url} target="_blank" rel="noopener noreferrer"
                  className="rounded-2xl px-5 py-5 transition-colors"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = "#A614C3")}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                  <div className="flex items-center gap-2 mb-2">
                    <Video className="w-4 h-4 flex-shrink-0" style={{ color: "#A614C3" }} />
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{ background: "rgba(16,185,129,0.10)", color: "#10B981", letterSpacing: "0.04em" }}>Live</span>
                  </div>
                  <h3 className="text-[14px] font-semibold mb-1" style={{ color: c.text, lineHeight: 1.35 }}>{w.title}</h3>
                  <p className="text-[12px] mb-3 flex items-center gap-1.5" style={{ color: c.muted }}>
                    <Calendar className="w-3.5 h-3.5" />{w.time}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold"
                    style={{ background: btnGrad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" }}>
                    Register Now <ExternalLink className="w-3.5 h-3.5" style={{ color: "#A614C3" }} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* ── ON-DEMAND WEBINARS ────────────────────────────────── */}
        {showWebinars && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
              <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>On-Demand Webinars</h2>
              <span className="text-[11.5px]" style={{ color: c.muted }}>· {filteredWebinars.length} recordings</span>
            </div>
            <div className="space-y-4">
              {webinarsByTopic.map(({ topic, items }) => (
                <div key={topic}
                  className="rounded-2xl overflow-hidden"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                  <div className="px-5 py-2.5 flex items-center justify-between"
                    style={{ background: c.hoverBg, borderBottom: `1px solid ${c.border}` }}>
                    <span className="text-[12px] font-semibold" style={{ color: c.text }}>{topic}</span>
                    <span className="text-[10.5px] font-medium" style={{ color: c.muted }}>
                      {items.length} {items.length === 1 ? "recording" : "recordings"}
                    </span>
                  </div>
                  {items.map((w, idx) => (
                    <a key={`${topic}-${idx}`} href={w.url} target="_blank" rel="noopener noreferrer"
                      className="block px-5 py-3 flex items-center gap-3 transition-colors"
                      style={{ borderTop: idx === 0 ? "none" : `1px solid ${c.border}` }}
                      onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0"
                        style={{ background: "rgba(166,20,195,0.10)" }}>
                        <Video className="w-3.5 h-3.5" style={{ color: "#A614C3" }} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium" style={{ color: c.text, lineHeight: 1.35 }}>{w.title}</p>
                        <p className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{w.date}</p>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.muted }} />
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── VIDEO TUTORIALS ───────────────────────────────────── */}
        {showTutorials && (
          <div ref={tutorialsRef} className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
              <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>Video Tutorials</h2>
              <span className="text-[11.5px]" style={{ color: c.muted }}>· {filteredTutorials.length} walkthroughs</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredTutorials.map(t => (
                <div key={t.title}
                  className="rounded-2xl px-5 py-5 cursor-pointer transition-colors"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = "#A614C3")}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg"
                      style={{ background: "rgba(166,20,195,0.10)" }}>
                      <PlayCircle className="w-5 h-5" style={{ color: "#A614C3" }} />
                    </span>
                  </div>
                  <h3 className="text-[13px] font-semibold" style={{ color: c.text, lineHeight: 1.4 }}>{t.title}</h3>
                  <p className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>Walkthrough · 3–8 min</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── MARKETING MATERIALS ───────────────────────────────── */}
        {showMaterials && (
          <div ref={materialsRef} className="mb-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-4 rounded-full" style={{ background: btnGrad }} />
              <h2 className="text-[13px] font-bold uppercase tracking-wider" style={{ color: c.text, letterSpacing: "0.06em" }}>Marketing Materials</h2>
              <span className="text-[11.5px]" style={{ color: c.muted }}>· {filteredMaterials.length} downloads</span>
            </div>
            <div className="space-y-4">
              {materialsByCategory.map(({ cat, items }) => {
                const CategoryIcon = MATERIAL_ICON[cat];
                return (
                  <div key={cat}
                    className="rounded-2xl overflow-hidden"
                    style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                    <div className="px-5 py-2.5 flex items-center gap-2"
                      style={{ background: c.hoverBg, borderBottom: `1px solid ${c.border}` }}>
                      <CategoryIcon className="w-3.5 h-3.5" style={{ color: "#A614C3" }} />
                      <span className="text-[12px] font-semibold" style={{ color: c.text }}>{cat}</span>
                      <span className="ml-auto text-[10.5px] font-medium" style={{ color: c.muted }}>
                        {items.length} {items.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                    {items.map((m, idx) => (
                      <a key={`${cat}-${idx}`} href={m.url} target="_blank" rel="noopener noreferrer"
                        className="block px-5 py-3 flex items-center gap-3 transition-colors"
                        style={{ borderTop: idx === 0 ? "none" : `1px solid ${c.border}` }}
                        onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0"
                          style={{ background: "rgba(245,158,11,0.10)" }}>
                          <FileText className="w-3.5 h-3.5" style={{ color: "#D97706" }} />
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium" style={{ color: c.text, lineHeight: 1.35 }}>{m.title}</p>
                          <p className="text-[11px] mt-0.5" style={{ color: c.muted }}>
                            {m.url.endsWith(".pdf") ? "PDF" : "Flipbook"} · click to open
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.muted }} />
                      </a>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
