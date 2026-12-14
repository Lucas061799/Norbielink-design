"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowUp, ArrowDown, TrendingUp, TrendingDown, AlertCircle, UserX, RefreshCw, ChevronDown, Check, Search,
  Building2, CalendarDays, Minus,
} from "lucide-react";

interface ReportsProps {
  isDark?: boolean;
  onNavigate?: (page: string) => void;
}

const FONT = "var(--font-montserrat), Montserrat, sans-serif";

// report04 — the report01/report02 stats split into tabs. Each tab opens with
// plain-English "What changed" lines (worked out from the numbers), compact
// numbers, then a visual that fits each kind of data. Filters: time range and
// scope (all agencies, a wave, or one agency). Sample data from report02.

type Pair = [number, number];
type RangeId = "7d" | "30d" | "90d" | "12m" | "ytd";
type Scope = { kind: "all" } | { kind: "wave"; w: number } | { kind: "agency"; i: number };
type Tile = { label: string; v?: Pair; text?: string; sub?: string; fmt?: (x: number) => string; lowerIsBetter?: boolean };
type Change = { tone: "up" | "down" | "warn"; text: string };
type Item = { name: string; value: number; sub?: string };

const n = (v: number) => Math.round(v).toLocaleString();
const pct = (v: number) => `${Math.round(v)}%`;
const money = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${Math.round(v)}`);
const prem = (v: number) => (v >= 100 ? `$${Math.round(v)}M` : v >= 1 ? `$${v.toFixed(1)}M` : `$${Math.round(v * 1000)}K`);
const dur = (s: number) => `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
const r = Math.round;
const scale = (p: Pair, k: number, kp = k): Pair => [p[0] * k, p[1] * kp];

const RANGES: { id: RangeId; label: string; prev: string }[] = [
  { id: "7d", label: "Last 7 days", prev: "the 7 days before" },
  { id: "30d", label: "Last 30 days", prev: "the 30 days before" },
  { id: "90d", label: "Last 90 days", prev: "the 90 days before" },
  { id: "12m", label: "Last 12 months", prev: "the 12 months before" },
  { id: "ytd", label: "Year to date", prev: "the same period last year" },
];

// ── Portal data by range (from report02) ─────────────────────────────────
const RANGE_DATA: Record<RangeId, { active: Pair; onboarded: Pair; premium: Pair; series: { l: string; c: number }[] }> = {
  "7d": { active: [46, 42], onboarded: [5, 6], premium: [3.1, 2.9], series: [{ l: "Mon", c: 3 }, { l: "Tue", c: 2 }, { l: "Wed", c: 4 }, { l: "Thu", c: 4 }, { l: "Fri", c: 3 }, { l: "Sat", c: 1 }, { l: "Sun", c: 2 }] },
  "30d": { active: [97, 88], onboarded: [16, 22], premium: [13.4, 12.6], series: [{ l: "Week 1", c: 15 }, { l: "Week 2", c: 17 }, { l: "Week 3", c: 18 }, { l: "Week 4", c: 13 }] },
  "90d": { active: [130, 121], onboarded: [56, 50], premium: [39.6, 36.4], series: [{ l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
  "12m": { active: [153, 140], onboarded: [177, 158], premium: [161, 142], series: [{ l: "Dec", c: 44 }, { l: "Jan", c: 49 }, { l: "Feb", c: 55 }, { l: "Mar", c: 58 }, { l: "Apr", c: 61 }, { l: "May", c: 66 }, { l: "Jun", c: 38 }, { l: "Jul", c: 52 }, { l: "Aug", c: 61 }, { l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
  "ytd": { active: [151, 140], onboarded: [166, 148], premium: [148, 131], series: [{ l: "Jan", c: 49 }, { l: "Feb", c: 55 }, { l: "Mar", c: 58 }, { l: "Apr", c: 61 }, { l: "May", c: 66 }, { l: "Jun", c: 38 }, { l: "Jul", c: 52 }, { l: "Aug", c: 61 }, { l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
};
const FUNNEL_STEPS = ["Marketplace views", "Appetite checks", "Submissions", "Quotes returned", "Bound"];
const FUNNEL: Record<RangeId, Pair[]> = {
  "7d": [[3240, 3080], [1180, 1050], [1120, 1030], [740, 690], [250, 236]],
  "30d": [[13900, 12800], [5120, 4610], [4820, 4510], [3140, 2980], [1090, 1015]],
  "90d": [[41200, 37900], [15100, 13400], [14200, 13050], [9250, 8600], [3180, 2910]],
  "12m": [[168000, 146000], [61400, 52800], [57600, 50200], [37400, 33100], [12900, 11250]],
  "ytd": [[153000, 139000], [56300, 50200], [52800, 47900], [34300, 31200], [11850, 10700]],
};
const TRAFFIC: Record<RangeId, { sessions: Pair; avgDur: Pair; pps: Pair; returning: Pair }> = {
  "7d": { sessions: [1980, 1840], avgDur: [372, 360], pps: [5.2, 5.0], returning: [63, 61] },
  "30d": { sessions: [8450, 7720], avgDur: [388, 375], pps: [5.6, 5.3], returning: [66, 63] },
  "90d": { sessions: [25100, 23200], avgDur: [401, 390], pps: [5.8, 5.6], returning: [69, 66] },
  "12m": { sessions: [102000, 89000], avgDur: [410, 395], pps: [6.0, 5.7], returning: [71, 68] },
  "ytd": { sessions: [93500, 82000], avgDur: [406, 392], pps: [5.9, 5.6], returning: [70, 67] },
};

// Snapshots (not range-based): agencies and users by wave, current vs. a month ago.
const ALL_SNAP = { total: [240, 228] as Pair, loggedIn: [158, 142] as Pair, invited: [963, 880] as Pair, activated: [621, 554] as Pair, usersActive: [328, 294] as Pair };
const WAVES = [
  { name: "Wave 1", long: "Wave 1 · earliest", total: [105, 105] as Pair, loggedIn: [89, 86] as Pair, active: [61, 58] as Pair, invited: [459, 445] as Pair, activated: [362, 348] as Pair, usersActive: [219, 208] as Pair, pro: 0.6 },
  { name: "Wave 2", long: "Wave 2", total: [82, 75] as Pair, loggedIn: [49, 41] as Pair, active: [28, 24] as Pair, invited: [330, 296] as Pair, activated: [183, 152] as Pair, usersActive: [86, 72] as Pair, pro: 0.3 },
  { name: "Wave 3", long: "Wave 3 · newest", total: [53, 48] as Pair, loggedIn: [20, 15] as Pair, active: [8, 6] as Pair, invited: [174, 139] as Pair, activated: [76, 54] as Pair, usersActive: [23, 14] as Pair, pro: 0.1 },
];

const LOB = [
  { name: "General Liability", share: 0.31 }, { name: "Commercial Auto", share: 0.23 }, { name: "Professional Liability", share: 0.18 },
  { name: "Cyber", share: 0.13 }, { name: "Bonds", share: 0.08 }, { name: "Workers' Comp", share: 0.07 },
];
const FEATURES = [
  { name: "Marketplace", agencies: 149, users: 512, freq: "18 / mo" },
  { name: "Quotes", agencies: 142, users: 487, freq: "22 / mo" },
  { name: "Policies", agencies: 128, users: 398, freq: "14 / mo" },
  { name: "Tools & Resources", agencies: 112, users: 364, freq: "5 / mo" },
  { name: "Make a Payment", agencies: 104, users: 262, freq: "4 / mo" },
  { name: "Clients", agencies: 96, users: 241, freq: "9 / mo" },
  { name: "Endorsements", agencies: 89, users: 203, freq: "7 / mo" },
  { name: "Appetite Assistant", agencies: 78, users: 184, freq: "6 / mo" },
  { name: "Accounting", agencies: 71, users: 118, freq: "3 / mo" },
  { name: "Support", agencies: 63, users: 152, freq: "2 / mo" },
  { name: "ProSuite", agencies: 58, users: 190, freq: "11 / mo" },
  { name: "Chat with Norbie", agencies: 41, users: 97, freq: "3 / mo" },
];
const PRO_TOOLS = [
  { name: "Outmarket", agencies: 48, users: 190, active: 37 },
  { name: "NowCerts", agencies: 42, users: 165, active: 32 },
  { name: "Commercial Leads", agencies: 29, users: 88, active: 19 },
  { name: "Compliance Library", agencies: 25, users: 67, active: 9 },
  { name: "CE Tracking", agencies: 20, users: 104, active: 7 },
  { name: "Growth Support", agencies: 11, users: 23, active: 4 },
];
const CANCEL_REASONS: Item[] = [
  { name: "Didn't use enough", value: 36 }, { name: "Price too high", value: 27 }, { name: "Switched platform", value: 18 },
  { name: "Agency closed / M&A", value: 9 }, { name: "Other / no response", value: 9 },
];
const MODULES: Item[] = [{ name: "Marketplace", value: 34 }, { name: "Quotes", value: 22 }, { name: "Policies", value: 15 }, { name: "Agencies", value: 12 }, { name: "Endorsements", value: 8 }, { name: "Reports", value: 5 }, { name: "Other", value: 4 }];
const SOURCES: Item[] = [{ name: "Direct", value: 48 }, { name: "Invite email", value: 27 }, { name: "Bookmark", value: 14 }, { name: "Referral", value: 7 }, { name: "Search", value: 4 }];
const DEVICES: Item[] = [{ name: "Desktop", value: 82 }, { name: "Mobile", value: 14 }, { name: "Tablet", value: 4 }];
const STATES: Item[] = [{ name: "California", value: 21 }, { name: "Texas", value: 13 }, { name: "Florida", value: 11 }, { name: "New York", value: 9 }, { name: "Illinois", value: 7 }];

// ── Sample agencies (same pool as report02's drill-downs) ─────────────────
type Status = "Active" | "Lapsed" | "Never logged in";
const AGENCIES: { name: string; contact: string; users: number; status: Status; since: string; lastLogin: string; wave: number }[] = [
  { name: "Summit Risk Partners", contact: "Dana Pruitt", users: 14, status: "Active", since: "Jan 2025", lastLogin: "Today", wave: 0 },
  { name: "Harbor & Vale Insurance", contact: "Marcus Reed", users: 9, status: "Active", since: "Mar 2025", lastLogin: "Yesterday", wave: 0 },
  { name: "Cedar Ridge Agency", contact: "Priya Nair", users: 6, status: "Active", since: "Jun 2025", lastLogin: "3 days ago", wave: 1 },
  { name: "Blue Harbor Brokers", contact: "Owen Clarke", users: 11, status: "Active", since: "Aug 2025", lastLogin: "2 days ago", wave: 1 },
  { name: "Northgate Assurance", contact: "Hannah Boyd", users: 22, status: "Active", since: "Feb 2025", lastLogin: "Today", wave: 0 },
  { name: "Pine Street Insurance", contact: "Luis Ortega", users: 5, status: "Lapsed", since: "Nov 2024", lastLogin: "6 weeks ago", wave: 0 },
  { name: "Meridian Coverage Group", contact: "Grace Lin", users: 17, status: "Active", since: "Jan 2025", lastLogin: "Today", wave: 0 },
  { name: "Lakeside Underwriters", contact: "Trevor Shaw", users: 8, status: "Lapsed", since: "Apr 2025", lastLogin: "9 weeks ago", wave: 1 },
  { name: "Ironwood Insurance", contact: "Nadia Khan", users: 7, status: "Active", since: "Sep 2025", lastLogin: "1 week ago", wave: 1 },
  { name: "Crestline Risk", contact: "Brian Foley", users: 12, status: "Never logged in", since: "Oct 2026", lastLogin: "Never", wave: 2 },
  { name: "Vanguard Agency", contact: "Sofia Mendes", users: 4, status: "Never logged in", since: "Oct 2026", lastLogin: "Never", wave: 2 },
  { name: "Oakfield Brokers", contact: "Derek Yoon", users: 10, status: "Active", since: "May 2025", lastLogin: "4 days ago", wave: 1 },
];
const PRO_MEMBERS: Record<string, { since: string; tools: string[] }> = {
  "Summit Risk Partners": { since: "Feb 2026", tools: ["Outmarket", "NowCerts", "Commercial Leads", "CE Tracking"] },
  "Harbor & Vale Insurance": { since: "Mar 2026", tools: ["Outmarket", "NowCerts", "Compliance Library"] },
  "Meridian Coverage Group": { since: "Jan 2026", tools: ["Outmarket", "NowCerts", "Commercial Leads", "Growth Support", "CE Tracking"] },
  "Cedar Ridge Agency": { since: "Jun 2026", tools: ["NowCerts"] },
  "Northgate Assurance": { since: "Apr 2026", tools: ["Outmarket", "Commercial Leads"] },
  "Ironwood Insurance": { since: "Sep 2026", tools: ["Outmarket", "NowCerts", "Compliance Library"] },
  "Blue Harbor Brokers": { since: "Oct 2026", tools: ["Outmarket"] },
};

const TABS = ["Overview", "Adoption", "Quoting", "ProSuite", "Traffic"] as const;
type TabId = (typeof TABS)[number];

// ── "What changed" — biggest good and bad move among a tab's numbers ──────
const delta = (v: Pair) => (v[1] > 0 ? ((v[0] - v[1]) / v[1]) * 100 : 0);
function movers(tiles: Tile[]): Change[] {
  const scored = tiles.filter(t => t.v && t.v[1] > 0 && Math.abs(delta(t.v)) >= 0.5).map(t => {
    const d = delta(t.v!);
    return { t, d, good: t.lowerIsBetter ? d < 0 : d > 0 };
  });
  const say = (s: typeof scored[number]) => `${s.t.label} ${s.d > 0 ? "up" : "down"} ${Math.abs(s.d).toFixed(1)}% to ${(s.t.fmt ?? n)(s.t.v![0])}.`;
  const out: Change[] = [];
  const bad = scored.filter(s => !s.good).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  const good = scored.filter(s => s.good).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  if (bad) out.push({ tone: "down", text: say(bad) });
  if (good) out.push({ tone: "up", text: say(good) });
  return out;
}

type Colors = {
  heading: string; text: string; muted: string; faint: string; line: string; card: string; track: string;
  razz: string; razzLight: string; up: string; down: string; warn: string; tabBg: string; pop: string;
};

// ── Building blocks ───────────────────────────────────────────────────────
function Card({ title, note, c, children }: { title: string; note?: string; c: Colors; children: ReactNode }) {
  return (
    <div className="rounded-xl px-5 sm:px-6 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
      <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
        <h3 className="text-[16px] font-bold" style={{ color: c.heading }}>{title}</h3>
        {note && <span className="text-[13px]" style={{ color: c.faint }}>{note}</span>}
      </div>
      {children}
    </div>
  );
}

function WhatChanged({ items, c }: { items: Change[]; c: Colors }) {
  return (
    <Card title="What changed" c={c}>
      <div className="space-y-2.5">
        {items.map(it => {
          const Icon = it.tone === "up" ? TrendingUp : it.tone === "down" ? TrendingDown : AlertCircle;
          const color = it.tone === "up" ? c.up : it.tone === "down" ? c.down : c.warn;
          return (
            <div key={it.text} className="flex items-start gap-2.5">
              <Icon className="w-[18px] h-[18px] flex-shrink-0 mt-0.5" style={{ color }} strokeWidth={2.25} />
              <span className="text-[15px]" style={{ color: c.text }}>{it.text}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Tiles({ items, c }: { items: Tile[]; c: Colors }) {
  return (
    <div className={`grid grid-cols-2 ${items.length > 4 ? "lg:grid-cols-3 2xl:grid-cols-6" : "lg:grid-cols-4"} gap-3`}>
      {items.map(t => {
        const d = t.v ? delta(t.v) : 0;
        const good = t.lowerIsBetter ? d <= 0 : d >= 0;
        const Arrow = d >= 0 ? ArrowUp : ArrowDown;
        return (
          <div key={t.label} className="rounded-xl px-4 py-3.5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
            <div className="text-[13px]" style={{ color: c.muted }}>{t.label}</div>
            <div className="text-[26px] font-bold leading-tight mt-0.5" style={{ color: c.heading }}>{t.text ?? (t.fmt ?? n)(t.v![0])}</div>
            {t.v && t.v[1] > 0 ? (
              <div className="flex items-center gap-1 text-[13px] font-medium mt-0.5" style={{ color: good ? c.up : c.down }}>
                <Arrow className="w-3.5 h-3.5" strokeWidth={2.5} />{Math.abs(d).toFixed(1)}%
              </div>
            ) : (
              <div className="text-[13px] mt-0.5" style={{ color: c.faint }}>{t.sub ?? "—"}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Ranked horizontal bars — width relative to the largest value.
function Bars({ items, fmt = n, c }: { items: Item[]; fmt?: (v: number) => string; c: Colors }) {
  const max = Math.max(...items.map(i => i.value)) || 1;
  return (
    <div className="space-y-2.5">
      {items.map(s => (
        <div key={s.name}>
          <div className="grid items-center gap-3" style={{ gridTemplateColumns: "minmax(0,9.5rem) minmax(0,1fr) 3.75rem" }}>
            <span className="text-[14px] truncate" style={{ color: c.text }} title={s.name}>{s.name}</span>
            <span className="h-3 rounded" style={{ background: c.track }}>
              <span className="block h-full rounded" style={{ width: `${s.value > 0 ? Math.max(2, (s.value / max) * 100) : 0}%`, background: c.razz }} />
            </span>
            <span className="text-[14px] font-medium text-right" style={{ color: c.heading }}>{fmt(s.value)}</span>
          </div>
          {s.sub && <div className="text-[12.5px] mt-0.5" style={{ color: c.faint, marginLeft: "calc(min(9.5rem, 40%) + 0.75rem)" }}>{s.sub}</div>}
        </div>
      ))}
    </div>
  );
}

// One bar per row split into segments (e.g. active / logged in / never).
function Stacked({ rows, legend, c }: { rows: { name: string; total: number; parts: number[]; note: string }[]; legend: string[]; c: Colors }) {
  const colors = [c.razz, c.razzLight, c.track];
  return (
    <>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4">
        {legend.map((l, i) => (
          <span key={l} className="flex items-center gap-1.5 text-[13px]" style={{ color: c.muted }}>
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: colors[i], border: i === 2 ? `1px solid ${c.line}` : undefined }} />{l}
          </span>
        ))}
      </div>
      <div className="space-y-4">
        {rows.map(row => {
          const rest = Math.max(0, row.total - row.parts.reduce((a, b) => a + b, 0));
          return (
            <div key={row.name}>
              <div className="flex justify-between gap-3 text-[14px] mb-1.5">
                <span style={{ color: c.text }}>{row.name}</span>
                <span style={{ color: c.muted }}>{row.note}</span>
              </div>
              <div className="flex h-3.5 rounded overflow-hidden" style={{ background: c.track }}>
                {[...row.parts, rest].map((v, i) => (
                  <span key={i} style={{ width: `${row.total > 0 ? (v / row.total) * 100 : 0}%`, background: colors[i] }} title={`${legend[i]}: ${n(v)}`} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Funnel({ steps, c, showStep }: { steps: number[]; c: Colors; showStep?: boolean }) {
  const top = steps[0] || 1;
  return (
    <div className="space-y-2.5">
      {steps.map((v, i) => (
        <div key={FUNNEL_STEPS[i]} className="grid items-center gap-3" style={{ gridTemplateColumns: showStep ? "minmax(0,9rem) minmax(0,1fr) 3.75rem 4.5rem" : "minmax(0,9rem) minmax(0,1fr) 3.75rem" }}>
          <span className="text-[14px] truncate" style={{ color: c.text }}>{FUNNEL_STEPS[i]}</span>
          <span className="h-3.5 rounded" style={{ background: c.track }}>
            <span className="block h-full rounded" style={{ width: `${v > 0 ? Math.max(2, (v / top) * 100) : 0}%`, background: c.razz }} />
          </span>
          <span className="text-[14px] font-medium text-right" style={{ color: c.heading }}>{n(v)}</span>
          {showStep && <span className="text-[12.5px] text-right" style={{ color: c.faint }}>{i === 0 ? "start" : steps[i - 1] > 0 ? `${r((v / steps[i - 1]) * 100)}% on` : "—"}</span>}
        </div>
      ))}
    </div>
  );
}

function Attention({ icon: Icon, count, title, body, c }: { icon: typeof UserX; count: number | string; title: string; body: string; c: Colors }) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl px-4 py-3.5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
      <span className="flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0" style={{ background: c.track }}>
        <Icon className="w-5 h-5" style={{ color: c.razz }} strokeWidth={2.25} />
      </span>
      <div>
        <div className="text-[15px] font-bold" style={{ color: c.heading }}>{count} {title}</div>
        <div className="text-[13.5px] mt-0.5" style={{ color: c.muted }}>{body}</div>
      </div>
    </div>
  );
}

// Used / not used list for one agency (features or ProSuite tools).
function Checklist({ items, c }: { items: { name: string; used: boolean }[]; c: Colors }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
      {items.map(it => (
        <div key={it.name} className="flex items-center gap-2.5">
          {it.used
            ? <Check className="w-[18px] h-[18px] flex-shrink-0" style={{ color: c.up }} strokeWidth={2.5} />
            : <Minus className="w-[18px] h-[18px] flex-shrink-0" style={{ color: c.faint }} strokeWidth={2.5} />}
          <span className="text-[14px]" style={{ color: it.used ? c.text : c.faint }}>{it.name}</span>
          <span className="text-[12.5px] ml-auto" style={{ color: it.used ? c.up : c.faint }}>{it.used ? "In use" : "Not used"}</span>
        </div>
      ))}
    </div>
  );
}

// Dropdown button + popover. A transparent full-screen layer closes it.
function Dropdown({ icon: Icon, label, open, setOpen, width, c, children }: { icon: typeof Building2; label: string; open: boolean; setOpen: (o: boolean) => void; width: number; c: Colors; children: ReactNode }) {
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13.5px] font-semibold cursor-pointer"
        style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.card }}>
        <Icon className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
        <span className="truncate" style={{ maxWidth: 200 }}>{label}</span>
        <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1.5 z-40 rounded-xl py-1.5 overflow-hidden" style={{ width, background: c.pop, border: `1px solid ${c.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
            {children}
          </div>
        </>
      )}
    </div>
  );
}

function Option({ label, sub, selected, onClick, c }: { label: string; sub?: string; selected: boolean; onClick: () => void; c: Colors }) {
  return (
    <button type="button" onClick={onClick} className="w-full flex items-center gap-2 px-3.5 py-2 text-left cursor-pointer"
      style={{ fontFamily: FONT, background: selected ? c.tabBg : "transparent" }}>
      <span className="flex-1 min-w-0">
        <span className="block text-[14px] truncate" style={{ color: selected ? c.razz : c.text, fontWeight: selected ? 700 : 500 }}>{label}</span>
        {sub && <span className="block text-[12px] truncate" style={{ color: c.faint }}>{sub}</span>}
      </span>
      {selected && <Check className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />}
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function ReportFour({ isDark = false }: ReportsProps) {
  const [tab, setTab] = useState<TabId>("Overview");
  const [range, setRange] = useState<RangeId>("30d");
  const [scope, setScope] = useState<Scope>({ kind: "all" });
  const [rangeOpen, setRangeOpen] = useState(false);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [query, setQuery] = useState("");

  const c: Colors = {
    heading: isDark ? "#F9FAFB" : "#1C2030",
    text: isDark ? "#E5E7EB" : "#1F2937",
    muted: isDark ? "#D1D5DB" : "#374151",
    faint: isDark ? "#C4C8D0" : "#4B5563",
    line: isDark ? "rgba(255,255,255,0.10)" : "#E2E4E8",
    card: isDark ? "#161A33" : "#FFFFFF",
    track: isDark ? "rgba(255,255,255,0.08)" : "#EEEFF3",
    razz: isDark ? "#C13FD6" : "#A614C3",
    razzLight: isDark ? "#7A3A8A" : "#E7B6F0",
    up: isDark ? "#34D399" : "#047857",
    down: isDark ? "#F87171" : "#B91C1C",
    warn: isDark ? "#FBBF24" : "#B45309",
    tabBg: isDark ? "rgba(166,20,195,0.16)" : "rgba(166,20,195,0.08)",
    pop: isDark ? "#1E2240" : "#FFFFFF",
  };

  const R = RANGE_DATA[range];
  const rangeInfo = RANGES.find(x => x.id === range)!;
  const isAgency = scope.kind === "agency";
  const tabs = TABS.filter(t => !(isAgency && t === "Traffic"));
  const curTab: TabId = tabs.includes(tab) ? tab : "Overview";
  const scopeLabel = scope.kind === "all" ? "All agencies" : scope.kind === "wave" ? WAVES[scope.w].long : AGENCIES[scope.i].name;

  // Period length relative to 30 days, for counts that grow with time.
  const periodK = FUNNEL[range][4][0] / 1090;
  const periodKPrev = FUNNEL[range][4][1] / 1015;
  // Share of active agencies this range vs. the 30-day figure.
  const activeK = R.active[0] / 97;
  const activeKPrev = R.active[1] / 88;

  let changes: Change[] = [];
  let tiles: Tile[] = [];
  let body: ReactNode = null;
  const grid2 = "grid grid-cols-1 lg:grid-cols-2 gap-4";

  if (scope.kind !== "agency") {
    // ── All agencies, or one wave ──
    const wave = scope.kind === "wave" ? WAVES[scope.w] : null;
    const k: number = wave ? wave.active[0] / 97 : 1;
    const kPrev: number = wave ? wave.active[1] / 88 : 1;
    const snap = wave ?? { total: ALL_SNAP.total, loggedIn: ALL_SNAP.loggedIn, invited: ALL_SNAP.invited, activated: ALL_SNAP.activated, usersActive: ALL_SNAP.usersActive };
    const never: Pair = [snap.total[0] - snap.loggedIn[0], snap.total[1] - snap.loggedIn[1]];
    const agActive: Pair = wave ? [r(wave.active[0] * activeK), r(wave.active[1] * activeKPrev)] : R.active;
    const usersActive: Pair = [r(snap.usersActive[0] * activeK), r(snap.usersActive[1] * activeKPrev)];
    const funnel = FUNNEL[range].map(p => scale(p, k, kPrev));
    const steps = funnel.map(p => r(p[0]));
    const premium = scale(R.premium, k, kPrev);
    const onboarded: Pair = !wave ? R.onboarded : scope.kind === "wave" && scope.w === 2 ? R.onboarded : [0, 0];
    const pending = snap.invited[0] - snap.activated[0];
    const reengage = Math.max(0, snap.loggedIn[0] - agActive[0]);
    const proShare = wave ? wave.pro : 1;
    const featK = wave ? wave.loggedIn[0] / 158 : 1;
    const bindRate = steps[0] > 0 ? ((steps[4] / steps[0]) * 100).toFixed(1) : "0";
    const waveRows = (wave ? [wave] : WAVES).map(w => {
      const a = r(w.active[0] * activeK);
      return { name: w.long, total: w.total[0], parts: [Math.min(a, w.loggedIn[0]), Math.max(0, w.loggedIn[0] - a)], note: `${a} of ${w.total[0]} active` };
    });
    const userRows = (wave ? [wave] : WAVES).map(w => {
      const a = r(w.usersActive[0] * activeK);
      return { name: w.long, total: w.invited[0], parts: [Math.min(a, w.activated[0]), Math.max(0, w.activated[0] - a)], note: `${a} of ${w.invited[0]} active` };
    });
    const weakest = WAVES.map(w => ({ w, a: r(w.active[0] * activeK) })).sort((x, y) => x.a / x.w.total[0] - y.a / y.w.total[0])[0];
    let drop = { i: 1, rate: 1 };
    steps.forEach((v, i) => { if (i > 0 && steps[i - 1] > 0 && v / steps[i - 1] < drop.rate) drop = { i, rate: v / steps[i - 1] }; });

    if (curTab === "Overview") {
      tiles = [
        { label: "Agencies active", v: agActive },
        { label: "Quotes bound", v: funnel[4] },
        { label: "Written premium", v: premium, fmt: prem },
        wave && scope.kind === "wave" && scope.w !== 2 ? { label: "Never logged in", v: never, lowerIsBetter: true } : { label: "New agencies", v: onboarded },
      ];
      changes = [...movers(tiles), {
        tone: "warn",
        text: wave
          ? `${n(never[0])} agencies in ${wave.name} have never logged in. ${agActive[0]} of ${wave.total[0]} are active.`
          : `${n(never[0])} agencies have never logged in. ${weakest.w.name} has only ${weakest.a} of ${weakest.w.total[0]} active.`,
      }];
      body = (
        <div className={grid2}>
          <Card title={wave ? `${wave.name} agencies` : "Agencies by wave"} note={`${snap.total[0]} tracked`} c={c}>
            <Stacked c={c} legend={["Active", "Logged in, not active", "Never logged in"]} rows={waveRows} />
          </Card>
          <Card title="Quote funnel" note={`${bindRate}% view to bind`} c={c}>
            <Funnel steps={steps} c={c} />
          </Card>
        </div>
      );
    } else if (curTab === "Adoption") {
      tiles = [
        { label: "Agencies tracked", v: snap.total },
        { label: "Have logged in", v: snap.loggedIn },
        { label: "Never logged in", v: never, lowerIsBetter: true },
        { label: "Users invited", v: snap.invited },
        { label: "Users activated", v: snap.activated },
        { label: "Users active", v: usersActive },
      ];
      changes = [...movers(tiles), { tone: "warn", text: `${n(pending)} user invites are still pending, ${pct((pending / snap.invited[0]) * 100)} of everyone invited.` }];
      body = (
        <>
          <div className={grid2}>
            <Attention icon={UserX} count={n(never[0])} title="agencies ready to onboard" body={`Invited but never logged in. ${n(pending)} user invites are pending.`} c={c} />
            <Attention icon={RefreshCw} count={n(reengage)} title="agencies ready to re-engage" body={`Logged in before, but not active in ${rangeInfo.label.toLowerCase()}.`} c={c} />
          </div>
          <div className={grid2}>
            <Card title={wave ? `${wave.name} agencies` : "Agencies by wave"} c={c}>
              <Stacked c={c} legend={["Active", "Logged in, not active", "Never logged in"]} rows={waveRows} />
            </Card>
            <Card title={wave ? `${wave.name} users` : "Users by wave"} c={c}>
              <Stacked c={c} legend={["Active", "Activated, not active", "Invite pending"]} rows={userRows} />
            </Card>
          </div>
          {(!wave || (scope.kind === "wave" && scope.w === 2)) && (
            <Card title="New agencies onboarded" note={`${n(R.series.reduce((a, b) => a + b.c, 0))} in ${rangeInfo.label.toLowerCase()}`} c={c}>
              <Bars items={R.series.map(s => ({ name: s.l, value: s.c }))} c={c} />
            </Card>
          )}
        </>
      );
    } else if (curTab === "Quoting") {
      tiles = [
        { label: "Submissions", v: funnel[2] },
        { label: "Quotes returned", v: funnel[3] },
        { label: "Quotes bound", v: funnel[4] },
        { label: "Written premium", v: premium, fmt: prem },
      ];
      changes = [...movers(tiles), { tone: "warn", text: `Biggest drop-off: ${FUNNEL_STEPS[drop.i - 1]} to ${FUNNEL_STEPS[drop.i].toLowerCase()}. Only ${r(drop.rate * 100)}% carry on.` }];
      const feats = FEATURES.map(f => ({ name: f.name, value: r(Math.min(f.agencies * featK * Math.min(1.15, Math.max(0.6, activeK)), snap.loggedIn[0])), sub: `${n(f.users * featK)} users · ${f.freq}` }));
      body = (
        <>
          <div className={grid2}>
            <Card title="Quote funnel" note={`${bindRate}% view to bind`} c={c}>
              <Funnel steps={steps} c={c} showStep />
            </Card>
            <Card title="Written premium by line" note={`${prem(premium[0])} total`} c={c}>
              <Bars items={LOB.map(l => ({ name: l.name, value: premium[0] * l.share }))} fmt={prem} c={c} />
            </Card>
          </div>
          <Card title="Most-used features" note={`Agencies using each, of ${snap.loggedIn[0]} logged in`} c={c}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-2.5">
              <Bars items={feats.slice(0, 6)} c={c} />
              <Bars items={feats.slice(6)} c={c} />
            </div>
          </Card>
        </>
      );
    } else if (curTab === "ProSuite") {
      const members: Pair = [r(58 * proShare), r(48 * proShare)];
      const newSubs: Pair = [r(9 * proShare * periodK), r(6 * proShare * periodKPrev)];
      const cancels: Pair = [r(3 * proShare * periodK), r(4 * proShare * periodKPrev)];
      tiles = [
        { label: "Members", v: members },
        { label: "New subscriptions", v: newSubs },
        { label: "Cancellations", v: cancels, lowerIsBetter: true },
        { label: "Monthly revenue", v: [11600 * proShare, 9800 * proShare], fmt: money },
        { label: "Yearly revenue", v: [139200 * proShare, 117600 * proShare], fmt: money },
        { label: "Tools per agency", v: [3.4, 3.0], fmt: x => x.toFixed(1) },
      ];
      changes = [...movers(tiles), { tone: "warn", text: `"Didn't use enough" is the top reason members cancel (36%).` }];
      body = (
        <>
          <div className={grid2}>
            <Card title="Tools in use" note={`Agencies using each, of ${members[0]} members`} c={c}>
              <Bars items={PRO_TOOLS.map(t => ({ name: t.name, value: r(t.agencies * proShare), sub: `${n(t.users * proShare)} users · ${r(t.active * proShare)} agencies active` }))} c={c} />
            </Card>
            <Card title="Why members cancel" note="Exit survey · last 90 days" c={c}>
              <Bars items={CANCEL_REASONS} fmt={pct} c={c} />
            </Card>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Attention icon={RefreshCw} count={r(7 * proShare)} title="renewals due" body="Annual plans renewing in the next 60 days." c={c} />
            <Attention icon={TrendingUp} count="62%" title="trial to paid" body="Up from 54% the period before." c={c} />
            <Attention icon={AlertCircle} count={cancels[0]} title="cancellations" body={`In ${rangeInfo.label.toLowerCase()}. Churn is 5.2%.`} c={c} />
          </div>
        </>
      );
    } else {
      const T = TRAFFIC[range];
      tiles = [
        { label: "Visits", v: scale(T.sessions, k, kPrev) },
        { label: "Average visit", v: T.avgDur, fmt: dur },
        { label: "Pages per visit", v: T.pps, fmt: x => x.toFixed(1) },
        { label: "Returning visitors", v: T.returning, fmt: pct },
      ];
      changes = [...movers(tiles), { tone: "warn", text: "Only 14% of visits are on mobile." }];
      body = (
        <div className={grid2}>
          <Card title="Most-visited pages" note="Share of page views" c={c}><Bars items={MODULES} fmt={pct} c={c} /></Card>
          <Card title="Where visits come from" note="Share of visits" c={c}><Bars items={SOURCES} fmt={pct} c={c} /></Card>
          <Card title="Device" note="Share of visits" c={c}><Bars items={DEVICES} fmt={pct} c={c} /></Card>
          <Card title="Top states" note="Share of visits" c={c}><Bars items={STATES} fmt={pct} c={c} /></Card>
        </div>
      );
    }
  } else {
    // ── One agency ──
    const i = scope.i;
    const a = AGENCIES[i];
    const never = a.status === "Never logged in";
    const lapsed = a.status === "Lapsed";
    const activated = never ? 0 : Math.max(1, a.users - (i % 4));
    const act = never || lapsed ? 0 : Math.max(1, r(activated * 0.85));
    const actPrev = never ? 0 : lapsed ? Math.max(1, r(activated * 0.6)) : Math.max(1, act - ((i % 3) - 1));
    const pending = a.users - activated;
    const K = never || lapsed ? 0 : a.users / 1200;
    const KPrev = never ? 0 : (a.users / 1200) * (1 + (((i * 7) % 11) - 5) / 50);
    const funnel = FUNNEL[range].map(p => scale(p, K, KPrev));
    const steps = funnel.map(p => r(p[0]));
    const premium: Pair = [R.premium[0] * K, R.premium[1] * KPrev];
    const bindRate = steps[0] > 0 ? (steps[4] / steps[0]) * 100 : 0;
    const portalSteps = FUNNEL[range].map(p => p[0]);
    const portalBind = (portalSteps[4] / portalSteps[0]) * 100;
    const pro = PRO_MEMBERS[a.name];
    const features = FEATURES.map((f, fi) => ({
      name: f.name,
      used: never ? false : lapsed ? fi < 3 : f.name === "ProSuite" ? !!pro : ((fi + i) * 7) % 10 < r((f.agencies / 158) * 10),
    }));
    const statusLine: Change = never
      ? { tone: "warn", text: `${a.name} hasn't logged in yet. ${a.users} users were invited in ${a.since}.` }
      : lapsed
        ? { tone: "warn", text: `Lapsed. Last login was ${a.lastLogin}, so it may be worth a check-in with ${a.contact}.` }
        : { tone: "up", text: `Active. Last login ${a.lastLogin.toLowerCase()}, member since ${a.since}.` };

    if (curTab === "Overview") {
      tiles = [
        { label: "Quotes bound", v: funnel[4] },
        { label: "Written premium", v: premium, fmt: prem },
        { label: "Active users", v: [act, actPrev], sub: `of ${a.users} users` },
        { label: "Last login", text: a.lastLogin, sub: `Member since ${a.since}` },
      ];
      changes = [statusLine, ...movers(tiles).slice(0, 2)];
      body = (
        <div className={grid2}>
          <Card title="Users" note={`${a.users} invited`} c={c}>
            <Stacked c={c} legend={["Active", "Activated, not active", "Invite pending"]} rows={[{ name: a.name, total: a.users, parts: [act, activated - act], note: `${act} of ${a.users} active` }]} />
          </Card>
          <Card title="Quote funnel" note={`${bindRate.toFixed(1)}% view to bind`} c={c}>
            <Funnel steps={steps} c={c} />
          </Card>
        </div>
      );
    } else if (curTab === "Adoption") {
      tiles = [
        { label: "Users invited", text: n(a.users), sub: `Since ${a.since}` },
        { label: "Users activated", text: n(activated), sub: `${pct(a.users ? (activated / a.users) * 100 : 0)} of invited` },
        { label: "Active users", v: [act, actPrev] },
        { label: "Pending invites", text: n(pending), sub: pending ? "Resend from Admin › Users" : "None pending" },
      ];
      changes = [statusLine, pending > 0
        ? { tone: "warn", text: `${pending} of ${a.users} users haven't accepted their invite yet.` }
        : { tone: "up", text: "Every invited user has activated their account." }];
      body = (
        <>
          <div className={grid2}>
            <Attention icon={Building2} count={a.status} title="" body={`Primary contact ${a.contact} · last login ${a.lastLogin.toLowerCase()}.`} c={c} />
            <Attention icon={CalendarDays} count={a.since} title="joined" body={`${WAVES[a.wave].long}.`} c={c} />
          </div>
          <Card title="Users" note={`${a.users} invited`} c={c}>
            <Stacked c={c} legend={["Active", "Activated, not active", "Invite pending"]} rows={[{ name: a.name, total: a.users, parts: [act, activated - act], note: `${act} of ${a.users} active` }]} />
          </Card>
        </>
      );
    } else if (curTab === "Quoting") {
      tiles = [
        { label: "Submissions", v: funnel[2] },
        { label: "Quotes returned", v: funnel[3] },
        { label: "Quotes bound", v: funnel[4] },
        { label: "Written premium", v: premium, fmt: prem },
      ];
      changes = steps[0] > 0
        ? [...movers(tiles), { tone: bindRate >= portalBind ? "up" : "warn", text: `Bind rate is ${bindRate.toFixed(1)}%. The average across all agencies is ${portalBind.toFixed(1)}%.` }]
        : [{ tone: "warn", text: `No quoting activity in ${rangeInfo.label.toLowerCase()}.` }];
      body = (
        <>
          <div className={grid2}>
            <Card title="Quote funnel" note={`${bindRate.toFixed(1)}% vs. ${portalBind.toFixed(1)}% average`} c={c}>
              <Funnel steps={steps} c={c} showStep />
            </Card>
            <Card title="Written premium by line" note={`${prem(premium[0])} total`} c={c}>
              <Bars items={LOB.map(l => ({ name: l.name, value: premium[0] * l.share }))} fmt={prem} c={c} />
            </Card>
          </div>
          <Card title="Features in use" note={`${features.filter(f => f.used).length} of ${features.length}`} c={c}>
            <Checklist items={features} c={c} />
          </Card>
        </>
      );
    } else {
      if (pro) {
        tiles = [
          { label: "Member since", text: pro.since },
          { label: "Tools in use", text: `${pro.tools.length} of ${PRO_TOOLS.length}` },
          { label: "Users", text: n(a.users) },
          { label: "Monthly fee", text: "$200" },
        ];
        const unused = PRO_TOOLS.filter(t => !pro.tools.includes(t.name));
        changes = [
          { tone: "up", text: `ProSuite member since ${pro.since}, using ${pro.tools.length} of ${PRO_TOOLS.length} tools.` },
          ...(unused.length ? [{ tone: "warn" as const, text: `Not using ${unused[0].name} yet. It's used by ${r((unused[0].agencies / 58) * 100)}% of members.` }] : []),
        ];
      } else {
        tiles = [
          { label: "Member", text: "No" },
          { label: "Users", text: n(a.users) },
          { label: "Active users", text: n(act) },
          { label: "Status", text: a.status === "Never logged in" ? "Never" : a.status },
        ];
        changes = [{ tone: "warn", text: `${a.name} isn't on ProSuite. Outmarket and NowCerts are the most-used tools among members.` }];
      }
      body = (
        <Card title={pro ? "ProSuite tools" : "ProSuite tools members use most"} note={pro ? `${pro.tools.length} in use` : "Not a member"} c={c}>
          {pro
            ? <Checklist items={PRO_TOOLS.map(t => ({ name: t.name, used: pro.tools.includes(t.name) }))} c={c} />
            : <Bars items={PRO_TOOLS.map(t => ({ name: t.name, value: t.agencies, sub: `${t.users} users across members` }))} c={c} />}
        </Card>
      );
    }
  }

  const q = query.trim().toLowerCase();
  const matches = AGENCIES.map((a, i) => ({ a, i })).filter(x => !q || `${x.a.name} ${x.a.contact}`.toLowerCase().includes(q));
  const pickScope = (s: Scope) => { setScope(s); setScopeOpen(false); setQuery(""); };
  const sameScope = (s: Scope) => JSON.stringify(s) === JSON.stringify(scope);

  return (
    <div style={{ fontFamily: FONT, color: c.text }}>
      {/* Report header — matches the other report pages */}
      <div className="flex items-center justify-between flex-shrink-0 mb-6" style={{ height: 71, background: isDark ? "#0F1120" : "#FFFFFF", borderBottom: `0.87px solid ${c.line}`, marginTop: -24, marginLeft: -48, marginRight: -48, paddingLeft: 28, paddingRight: 28 }}>
        <h1 className="text-[22px] font-normal" style={{ color: c.heading }}>Reports</h1>
        <span className="text-[11px] font-semibold uppercase px-1.5 py-0.5 rounded" style={{ letterSpacing: "0.08em", color: c.razz, background: "rgba(166,20,195,0.10)" }}>Sample data</span>
      </div>

      {/* Title + filters */}
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold" style={{ color: c.heading }}>{scopeLabel} · {rangeInfo.label}</h2>
          <div className="text-[13px] mt-0.5" style={{ color: c.faint }}>
            Change compared with {rangeInfo.prev}{scope.kind !== "agency" && (curTab === "Adoption") ? ". Agency and user totals are a snapshot vs. a month ago" : ""}.
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Dropdown icon={Building2} label={scopeLabel} open={scopeOpen} setOpen={o => { setScopeOpen(o); setRangeOpen(false); }} width={300} c={c}>
            <div className="px-3 pb-1.5 pt-0.5">
              <div className="flex items-center gap-2 px-2.5 rounded-lg" style={{ border: `1px solid ${c.line}` }}>
                <Search className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search agencies" autoFocus
                  className="w-full py-2 text-[14px] bg-transparent outline-none" style={{ fontFamily: FONT, color: c.text }} />
              </div>
            </div>
            <div className="max-h-[340px] overflow-y-auto">
              {!q && (
                <>
                  <Option label="All agencies" sub="240 tracked" selected={sameScope({ kind: "all" })} onClick={() => pickScope({ kind: "all" })} c={c} />
                  <div className="px-3.5 pt-2.5 pb-1 text-[12px] font-semibold" style={{ color: c.faint }}>By wave</div>
                  {WAVES.map((w, wi) => (
                    <Option key={w.name} label={w.long} sub={`${w.total[0]} agencies`} selected={sameScope({ kind: "wave", w: wi })} onClick={() => pickScope({ kind: "wave", w: wi })} c={c} />
                  ))}
                  <div className="px-3.5 pt-2.5 pb-1 text-[12px] font-semibold" style={{ color: c.faint }}>Agencies</div>
                </>
              )}
              {matches.map(({ a, i }) => (
                <Option key={a.name} label={a.name} sub={`${a.contact} · ${a.status}`} selected={sameScope({ kind: "agency", i })} onClick={() => pickScope({ kind: "agency", i })} c={c} />
              ))}
              {q && matches.length === 0 && <div className="px-3.5 py-3 text-[13.5px]" style={{ color: c.faint }}>No agencies match &ldquo;{query}&rdquo;</div>}
            </div>
          </Dropdown>
          <Dropdown icon={CalendarDays} label={rangeInfo.label} open={rangeOpen} setOpen={o => { setRangeOpen(o); setScopeOpen(false); }} width={200} c={c}>
            {RANGES.map(x => (
              <Option key={x.id} label={x.label} selected={x.id === range} onClick={() => { setRange(x.id); setRangeOpen(false); }} c={c} />
            ))}
          </Dropdown>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-5" role="tablist">
        {tabs.map(t => {
          const on = t === curTab;
          return (
            <button key={t} type="button" role="tab" aria-selected={on} onClick={() => setTab(t)}
              className="px-4 py-2 rounded-lg text-[14px] cursor-pointer"
              style={{ fontFamily: FONT, fontWeight: on ? 700 : 500, color: on ? c.razz : c.muted, background: on ? c.tabBg : "transparent" }}>
              {t}
            </button>
          );
        })}
      </div>

      <div className="space-y-4 pb-6">
        <WhatChanged items={changes} c={c} />
        <Tiles items={tiles} c={c} />
        {body}
      </div>
    </div>
  );
}
