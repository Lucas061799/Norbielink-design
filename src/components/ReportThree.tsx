"use client";

import type { ReactNode } from "react";
import {
  ArrowUp, ArrowDown, Building2, CheckCircle2, DollarSign, LogIn, Activity, UserPlus, UserCheck, Users,
  Sparkles, MousePointerClick, Clock, Repeat, CalendarCheck, Wrench, Store, Send, FileCheck2,
  UserX, Mail, RefreshCw, Layers, XCircle, CalendarClock, TrendingUp, FileText,
} from "lucide-react";

interface ReportsProps {
  isDark?: boolean;
  onNavigate?: (page: string) => void;
}

const FONT = "var(--font-montserrat), Montserrat, sans-serif";

// Easy-to-read in-app summary of the stats collected on report01/report02:
// big headline numbers with change arrows, then short lists with three
// numbers per row. Sample data — the same last-30-days figures as report02.

type Tone = "slate" | "green" | "razz" | "blue";
type Icon = typeof Building2;
type Pair = [number, number];
type Stat = { label: string; v: Pair; fmt: (x: number) => string; icon: Icon; tone: Tone };

const n = (v: number) => v.toLocaleString();
const money = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${v}`);
const dur = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

const HEADLINE: Stat[] = [
  { label: "Agencies active", v: [97, 88], fmt: n, icon: Building2, tone: "slate" },
  { label: "Quotes bound", v: [1090, 1015], fmt: n, icon: CheckCircle2, tone: "green" },
  { label: "Written premium", v: [13.4, 12.6], fmt: x => `$${x.toFixed(1)}M`, icon: DollarSign, tone: "razz" },
  { label: "New agencies onboarded", v: [16, 22], fmt: n, icon: UserPlus, tone: "blue" },
  { label: "Users active", v: [328, 294], fmt: n, icon: Users, tone: "green" },
  { label: "Submissions", v: [4820, 4510], fmt: n, icon: Send, tone: "slate" },
];

const AGENCY_STATS: Stat[] = [
  { label: "Agencies tracked", v: [240, 228], fmt: n, icon: Building2, tone: "slate" },
  { label: "Have logged in", v: [158, 142], fmt: n, icon: LogIn, tone: "green" },
  { label: "Never logged in", v: [82, 86], fmt: n, icon: UserX, tone: "razz" },
];
const USER_STATS: Stat[] = [
  { label: "Users invited", v: [963, 880], fmt: n, icon: Mail, tone: "slate" },
  { label: "Activated", v: [621, 554], fmt: n, icon: UserCheck, tone: "green" },
  { label: "Pending invites", v: [342, 326], fmt: n, icon: Clock, tone: "razz" },
];

const WAVES = [
  { name: "Wave 1 · earliest agencies", agencies: 105, loggedIn: 89, active: 61, invited: 459, activated: 362, usersActive: 219 },
  { name: "Wave 2", agencies: 82, loggedIn: 49, active: 28, invited: 330, activated: 183, usersActive: 86 },
  { name: "Wave 3 · newest agencies", agencies: 53, loggedIn: 20, active: 8, invited: 174, activated: 76, usersActive: 23 },
];

const FUNNEL: { step: string; sub: string; v: Pair; icon: Icon }[] = [
  { step: "Marketplace views", sub: "Product and carrier browsing", v: [13900, 12800], icon: Store },
  { step: "Appetite Assistant", sub: "AI appetite checks run", v: [5120, 4610], icon: Sparkles },
  { step: "Submissions", sub: "Submit started", v: [4820, 4510], icon: Send },
  { step: "Quotes returned", sub: "Carrier quote delivered", v: [3140, 2980], icon: FileCheck2 },
  { step: "Bound", sub: "Policy bound", v: [1090, 1015], icon: CheckCircle2 },
];

const PREMIUM_LOB = [
  { name: "General Liability", value: 4.2 }, { name: "Commercial Auto", value: 3.1 }, { name: "Professional Liability", value: 2.4 },
  { name: "Cyber", value: 1.7 }, { name: "Bonds", value: 1.1 }, { name: "Workers' Comp", value: 0.9 },
];
const ONBOARD_WEEKS = [{ name: "Week 1", value: 15 }, { name: "Week 2", value: 17 }, { name: "Week 3", value: 18 }, { name: "Week 4", value: 13 }];

const FEATURES = [
  { name: "Marketplace", agencies: 149, users: 512, freq: "18 / mo" },
  { name: "Quotes", agencies: 142, users: 487, freq: "22 / mo" },
  { name: "Policies", agencies: 128, users: 398, freq: "14 / mo" },
  { name: "Tools & Resources", agencies: 112, users: 364, freq: "5 / mo" },
  { name: "Make a Payment", agencies: 104, users: 262, freq: "4 / mo" },
  { name: "Clients", agencies: 96, users: 241, freq: "9 / mo" },
  { name: "Endorsements", agencies: 89, users: 203, freq: "7 / mo" },
  { name: "Appetite Assistant", agencies: 78, users: 184, freq: "6 / mo" },
];

const PRO_HEADLINE: Stat[] = [
  { label: "ProSuite members", v: [58, 48], fmt: n, icon: Building2, tone: "razz" },
  { label: "New subscriptions", v: [9, 6], fmt: n, icon: UserPlus, tone: "green" },
  { label: "Monthly revenue", v: [11600, 9800], fmt: money, icon: DollarSign, tone: "slate" },
  { label: "Average tools per agency", v: [3.4, 3.0], fmt: x => x.toFixed(1), icon: Layers, tone: "blue" },
  { label: "Cancellations", v: [3, 4], fmt: n, icon: XCircle, tone: "razz" },
  { label: "Yearly revenue", v: [139200, 117600], fmt: money, icon: TrendingUp, tone: "green" },
];
const PRO_TOOLS = [
  { name: "Outmarket", does: "AI quote comparison across carriers", agencies: 48, users: 190, active: 37 },
  { name: "NowCerts", does: "Self-service certificates, 24/7", agencies: 42, users: 165, active: 32 },
  { name: "Commercial Leads", does: "Real-time commercial leads", agencies: 29, users: 88, active: 19 },
  { name: "Compliance Library", does: "Legal and compliance documents", agencies: 25, users: 67, active: 9 },
  { name: "CE Tracking", does: "CE discounts and compliance tracking", agencies: 20, users: 104, active: 7 },
  { name: "Growth Support", does: "1:1 agency growth and strategy", agencies: 11, users: 23, active: 4 },
];
const PRO_CANCELS = { voluntary: 2, payment: 1, trialToPaid: 62, churn: 5.2, renewals60: 7 };
const CANCEL_REASONS = [
  { name: "Didn't use enough", value: 36 }, { name: "Price too high", value: 27 }, { name: "Switched platform", value: 18 },
  { name: "Agency closed / M&A", value: 9 }, { name: "Other / no response", value: 9 },
];

const TRAFFIC: Stat[] = [
  { label: "Visits", v: [8450, 7720], fmt: n, icon: MousePointerClick, tone: "slate" },
  { label: "Average visit", v: [388, 375], fmt: dur, icon: Clock, tone: "blue" },
  { label: "Returning visitors", v: [66, 63], fmt: x => `${x}%`, icon: Repeat, tone: "green" },
  { label: "Pages per visit", v: [5.6, 5.3], fmt: x => x.toFixed(1), icon: FileText, tone: "razz" },
];
const pctList = (l: { name: string; share: number }[]) => l.map(x => ({ name: x.name, value: x.share }));
const MODULES = pctList([{ name: "Marketplace", share: 34 }, { name: "Quotes", share: 22 }, { name: "Policies", share: 15 }, { name: "Agencies", share: 12 }, { name: "Endorsements", share: 8 }, { name: "Reports", share: 5 }, { name: "Other", share: 4 }]);
const SOURCES = pctList([{ name: "Direct", share: 48 }, { name: "Invite email", share: 27 }, { name: "Bookmark", share: 14 }, { name: "Referral", share: 7 }, { name: "Search", share: 4 }]);
const DEVICES = pctList([{ name: "Desktop", share: 82 }, { name: "Mobile", share: 14 }, { name: "Tablet", share: 4 }]);
const STATES = pctList([{ name: "California", share: 21 }, { name: "Texas", share: 13 }, { name: "Florida", share: 11 }, { name: "New York", share: 9 }, { name: "Illinois", share: 7 }]);

type Colors = {
  heading: string; text: string; muted: string; faint: string; line: string; card: string; row: string;
  slate: string; green: string; razz: string; blue: string;
};

function Delta({ v, c }: { v: Pair; c: Colors }) {
  const p = v[1] > 0 ? ((v[0] - v[1]) / v[1]) * 100 : 0;
  const up = p >= 0;
  const Arrow = up ? ArrowUp : ArrowDown;
  return (
    <span className="inline-flex items-center gap-1 text-[15px]" style={{ color: c.faint }}>
      <Arrow className="w-4 h-4" strokeWidth={2.5} />
      {up ? "+" : ""}{p.toFixed(1)}%
    </span>
  );
}

function StatCards({ items, c }: { items: Stat[]; c: Colors }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${items.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"} gap-4 sm:gap-6`}>
      {items.map(h => {
        const color = c[h.tone];
        return (
          <div key={h.label} className="rounded-xl text-center px-3 py-7" style={{ background: c.card, border: `1px solid ${c.line}` }}>
            <h.icon className="w-10 h-10 mx-auto" style={{ color }} strokeWidth={2} />
            <div className="text-[16px] font-bold mt-2.5" style={{ color }}>{h.label}</div>
            <div className="text-[38px] font-extrabold leading-tight mt-1.5" style={{ color: c.heading }}>{h.fmt(h.v[0])}</div>
            <div className="mt-1"><Delta v={h.v} c={c} /></div>
          </div>
        );
      })}
    </div>
  );
}

type Metric = { icon: Icon; color: string; value: string; label: string };

function Row({ title, sub, metrics, c }: { title: string; sub?: string; metrics: Metric[]; c: Colors }) {
  return (
    <div className="pt-5">
      <div className="mb-2.5">
        <span className="text-[16px]" style={{ color: c.text }}>{title}</span>
        {sub && <span className="text-[14px] ml-2" style={{ color: c.faint }}>{sub}</span>}
      </div>
      <div className="grid grid-cols-3 gap-2 rounded-md px-4 py-3" style={{ background: c.row }}>
        {metrics.map(m => (
          <span key={m.label} className="flex items-center gap-2 min-w-0" title={m.label}>
            <m.icon className="w-[18px] h-[18px] flex-shrink-0" style={{ color: m.color }} strokeWidth={2.25} />
            <span className="text-[15px] font-medium whitespace-nowrap" style={{ color: c.text }}>{m.value}</span>
            <span className="text-[13px] truncate hidden sm:inline" style={{ color: c.faint }}>{m.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Bars({ title, items, fmt = v => `${v}%`, c }: { title: string; items: { name: string; value: number }[]; fmt?: (v: number) => string; c: Colors }) {
  const max = Math.max(...items.map(i => i.value)) || 1;
  return (
    <div className="pt-5">
      <div className="text-[16px] mb-2.5" style={{ color: c.text }}>{title}</div>
      <div className="rounded-md px-4 py-3 space-y-2.5" style={{ background: c.row }}>
        {items.map(s => (
          <div key={s.name} className="grid items-center gap-3" style={{ gridTemplateColumns: "minmax(0,10rem) minmax(0,1fr) 3.5rem" }}>
            <span className="text-[14px] truncate" style={{ color: c.muted }}>{s.name}</span>
            <span className="h-2.5 rounded-full overflow-hidden" style={{ background: c.line }}>
              <span className="block h-full rounded-full" style={{ width: `${(s.value / max) * 100}%`, background: c.razz }} />
            </span>
            <span className="text-[14px] font-medium text-right" style={{ color: c.text }}>{fmt(s.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Panel({ title, note, link, onNavigate, c, children }: { title: string; note?: string; link?: { label: string; page: string }; onNavigate?: (page: string) => void; c: Colors; children: ReactNode }) {
  return (
    <div className="rounded-xl px-6 sm:px-8 pt-6 pb-7" style={{ background: c.card, border: `1px solid ${c.line}` }}>
      <div className="flex items-baseline justify-between gap-3 flex-wrap pb-4 mb-1" style={{ borderBottom: `1px solid ${c.line}` }}>
        <h3 className="text-[17px] font-bold uppercase" style={{ color: c.razz, letterSpacing: "0.02em" }}>{title}</h3>
        {link && onNavigate ? (
          <button type="button" onClick={() => onNavigate(link.page)} className="text-[14px] underline cursor-pointer" style={{ color: c.faint, fontFamily: FONT }}>{link.label}</button>
        ) : note ? <span className="text-[14px]" style={{ color: c.faint }}>{note}</span> : null}
      </div>
      {children}
    </div>
  );
}

function Heading({ title, note, first, c }: { title: string; note?: string; first?: boolean; c: Colors }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 flex-wrap mb-5 ${first ? "" : "mt-12"}`}>
      <h2 className="text-[20px] font-bold" style={{ color: c.heading }}>{title}</h2>
      {note && <span className="text-[14px]" style={{ color: c.faint }}>{note}</span>}
    </div>
  );
}

export default function ReportThree({ isDark = false, onNavigate }: ReportsProps) {
  const c: Colors = {
    heading: isDark ? "#F9FAFB" : "#1C2030",
    text: isDark ? "#E5E7EB" : "#1F2937",
    muted: isDark ? "#D1D5DB" : "#374151",
    faint: isDark ? "#C4C8D0" : "#4B5563",
    line: isDark ? "rgba(255,255,255,0.10)" : "#E2E4E8",
    card: isDark ? "#161A33" : "#FFFFFF",
    row: isDark ? "#1E2240" : "#F6F7F8",
    slate: isDark ? "#A9B8C6" : "#4B6374",
    green: isDark ? "#34D399" : "#2F8A5F",
    razz: isDark ? "#D873E6" : "#A614C3",
    blue: isDark ? "#93A8F4" : "#3B5BDB",
  };
  const bindRate = ((FUNNEL[4].v[0] / FUNNEL[0].v[0]) * 100).toFixed(1);
  const cancels = PRO_CANCELS.voluntary + PRO_CANCELS.payment;

  return (
    <div style={{ fontFamily: FONT, color: c.text }}>
      {/* Report header — matches report01/report02 */}
      <div className="flex items-center justify-between flex-shrink-0 mb-10" style={{ height: 71, background: isDark ? "#0F1120" : "#FFFFFF", borderBottom: `0.87px solid ${c.line}`, marginTop: -24, marginLeft: -48, marginRight: -48, paddingLeft: 28, paddingRight: 28 }}>
        <h1 className="text-[22px] font-normal" style={{ color: c.heading }}>Reports</h1>
        <span className="text-[11px] font-semibold uppercase px-1.5 py-0.5 rounded" style={{ letterSpacing: "0.08em", color: c.razz, background: "rgba(166,20,195,0.10)" }}>Sample data</span>
      </div>

      <Heading first title="At a glance" note="Last 30 days · change vs. the 30 days before" c={c} />
      <StatCards items={HEADLINE.slice(0, 3)} c={c} />
      <div className="mt-4 sm:mt-6"><StatCards items={HEADLINE.slice(3)} c={c} /></div>

      <Heading title="Agency adoption" note="Snapshot Nov 11, 2026 · change vs. Oct 11" c={c} />
      <StatCards items={AGENCY_STATS} c={c} />
      <Heading title="User activity" note="People inside these agencies" c={c} />
      <StatCards items={USER_STATS} c={c} />

      <div className="mt-6">
        <Panel title="Needs attention" c={c}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-8">
            <Row title="Ready to onboard" sub="Never logged in" c={c} metrics={[
              { icon: UserX, color: c.razz, value: "82", label: "agencies" },
              { icon: Mail, color: c.slate, value: "342", label: "pending invites" },
              { icon: Activity, color: c.green, value: "34%", label: "of tracked" },
            ]} />
            <Row title="Ready to re-engage" sub="Used it before, not this period" c={c} metrics={[
              { icon: RefreshCw, color: c.razz, value: "61", label: "agencies" },
              { icon: LogIn, color: c.slate, value: "158", label: "ever logged in" },
              { icon: Activity, color: c.green, value: "39%", label: "of those" },
            ]} />
          </div>
        </Panel>
      </div>

      <Heading title="By wave" note="Agencies grouped by when they joined" c={c} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel title="Agencies by wave" link={{ label: "View full report", page: "Reports · report02" }} onNavigate={onNavigate} c={c}>
          {WAVES.map(w => (
            <Row key={w.name} title={w.name} c={c} metrics={[
              { icon: Building2, color: c.slate, value: n(w.agencies), label: "agencies" },
              { icon: LogIn, color: c.green, value: n(w.loggedIn), label: "logged in" },
              { icon: Activity, color: c.razz, value: n(w.active), label: "active" },
            ]} />
          ))}
        </Panel>
        <Panel title="Users by wave" c={c}>
          {WAVES.map(w => (
            <Row key={w.name} title={w.name} c={c} metrics={[
              { icon: UserPlus, color: c.slate, value: n(w.invited), label: "invited" },
              { icon: UserCheck, color: c.green, value: n(w.activated), label: "activated" },
              { icon: Activity, color: c.razz, value: n(w.usersActive), label: "active" },
            ]} />
          ))}
        </Panel>
      </div>

      <Heading title="Quoting and features" c={c} />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel title="Quote funnel" note={`Bind rate ${bindRate}%`} c={c}>
          {FUNNEL.map((s, i) => (
            <Row key={s.step} title={s.step} sub={s.sub} c={c} metrics={[
              { icon: s.icon, color: c.slate, value: n(s.v[0]), label: "this period" },
              { icon: CalendarCheck, color: c.green, value: n(s.v[1]), label: "period before" },
              { icon: Activity, color: c.razz, value: i === 0 ? "—" : `${Math.round((s.v[0] / FUNNEL[i - 1].v[0]) * 100)}%`, label: "of step before" },
            ]} />
          ))}
        </Panel>
        <Panel title="Most-used features" note="Of 158 logged-in agencies" c={c}>
          {FEATURES.map(f => (
            <Row key={f.name} title={f.name} c={c} metrics={[
              { icon: Building2, color: c.slate, value: n(f.agencies), label: "agencies" },
              { icon: Users, color: c.green, value: n(f.users), label: "users" },
              { icon: Repeat, color: c.razz, value: f.freq, label: "visits" },
            ]} />
          ))}
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
        <Panel title="Written premium by line" note="$13.4M total" c={c}>
          <Bars title="Line of business" items={PREMIUM_LOB} fmt={v => `$${v.toFixed(1)}M`} c={c} />
        </Panel>
        <Panel title="New agencies onboarded" note="63 in 4 weeks" c={c}>
          <Bars title="Per week" items={ONBOARD_WEEKS} fmt={v => `${v}`} c={c} />
        </Panel>
      </div>

      <Heading title="ProSuite" note={`Trial to paid ${PRO_CANCELS.trialToPaid}% · churn ${PRO_CANCELS.churn}% · ${PRO_CANCELS.renewals60} renewals due in 60 days`} c={c} />
      <StatCards items={PRO_HEADLINE.slice(0, 3)} c={c} />
      <div className="mt-4 sm:mt-6"><StatCards items={PRO_HEADLINE.slice(3)} c={c} /></div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
        <Panel title="Why members cancel" note={`${cancels} this period · exit survey, last 90 days`} c={c}>
          <Bars title="Reason" items={CANCEL_REASONS} c={c} />
        </Panel>
        <Panel title="Renewals coming up" c={c}>
          <Row title="Annual plans due in 60 days" c={c} metrics={[
            { icon: CalendarClock, color: c.razz, value: `${PRO_CANCELS.renewals60}`, label: "renewals" },
            { icon: CheckCircle2, color: c.green, value: `${PRO_CANCELS.trialToPaid}%`, label: "trial to paid" },
            { icon: XCircle, color: c.slate, value: `${PRO_CANCELS.churn}%`, label: "churn" },
          ]} />
          <Row title="Cancellations this period" c={c} metrics={[
            { icon: XCircle, color: c.razz, value: `${PRO_CANCELS.voluntary}`, label: "chose to cancel" },
            { icon: DollarSign, color: c.slate, value: `${PRO_CANCELS.payment}`, label: "payment failed" },
            { icon: UserPlus, color: c.green, value: "+6", label: "net new" },
          ]} />
        </Panel>
      </div>
      <div className="mt-6">
        <Panel title="ProSuite tools" note="Agencies using each tool" c={c}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-8">
            {PRO_TOOLS.map(t => (
              <Row key={t.name} title={t.name} sub={t.does} c={c} metrics={[
                { icon: Building2, color: c.slate, value: n(t.agencies), label: "agencies" },
                { icon: Users, color: c.green, value: n(t.users), label: "users" },
                { icon: Wrench, color: c.razz, value: n(t.active), label: "active" },
              ]} />
            ))}
          </div>
        </Panel>
      </div>

      <Heading title="Site traffic" c={c} />
      <StatCards items={TRAFFIC} c={c} />
      <div className="mt-6 mb-6">
        <Panel title="How people use the site" note="Share of visits" c={c}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-8">
            <Bars title="Most-visited pages" items={MODULES} c={c} />
            <Bars title="Where visits come from" items={SOURCES} c={c} />
            <Bars title="Device" items={DEVICES} c={c} />
            <Bars title="Top states" items={STATES} c={c} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
