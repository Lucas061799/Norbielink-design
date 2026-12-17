"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  ArrowUp, ArrowDown, TrendingUp, TrendingDown, AlertCircle, UserX, RefreshCw, ChevronDown, Check, Search,
  Building2, CalendarDays, Minus, X, Download, FileText, FileSpreadsheet, Table as TableIcon, Eye,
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
type SeriesPoint = { l: string; v: number };
type CompareBundle = { current: SeriesPoint[]; prev?: SeriesPoint[]; lastYear?: SeriesPoint[]; fmt?: (x: number) => string };
type Tile = { label: string; v?: Pair; text?: string; sub?: string; fmt?: (x: number) => string; lowerIsBetter?: boolean; detail?: ReactNode; detailNote?: string; exportRows?: () => string[][]; exportAllRows?: () => string[][]; exportAllLabel?: string; compare?: CompareBundle; group?: TileGroup };
// A group of tiles that share one chart/concept (e.g. the three segments of
// the Platform mix bar). When a tile declares `group`, its drill-down shows a
// pill bar at the top listing every option — one click swaps the open
// drill-down to that sibling without closing the dialog.
type TileGroup = { name: string; options: Tile[] };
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
const RANGE_DATA: Record<RangeId, { active: Pair; onboarded: Pair; premium: Pair; series: { l: string; c: number }[]; seriesPrev?: number[]; seriesLastYear?: number[] }> = {
  "7d": { active: [46, 42], onboarded: [5, 6], premium: [3.1, 2.9], series: [{ l: "Mon", c: 3 }, { l: "Tue", c: 2 }, { l: "Wed", c: 4 }, { l: "Thu", c: 4 }, { l: "Fri", c: 3 }, { l: "Sat", c: 1 }, { l: "Sun", c: 2 }],
    seriesPrev: [2, 2, 3, 3, 2, 1, 1], seriesLastYear: [1, 2, 2, 3, 2, 1, 1] },
  "30d": { active: [97, 88], onboarded: [16, 22], premium: [13.4, 12.6], series: [
    { l: "Nov 15", c: 0 }, { l: "Nov 16", c: 1 }, { l: "Nov 17", c: 2 }, { l: "Nov 18", c: 3 }, { l: "Nov 19", c: 2 }, { l: "Nov 20", c: 3 }, { l: "Nov 21", c: 2 },
    { l: "Nov 22", c: 1 }, { l: "Nov 23", c: 1 }, { l: "Nov 24", c: 3 }, { l: "Nov 25", c: 3 }, { l: "Nov 26", c: 2 }, { l: "Nov 27", c: 3 }, { l: "Nov 28", c: 3 },
    { l: "Nov 29", c: 0 }, { l: "Nov 30", c: 1 }, { l: "Dec 1", c: 2 }, { l: "Dec 2", c: 3 }, { l: "Dec 3", c: 3 }, { l: "Dec 4", c: 1 }, { l: "Dec 5", c: 2 },
    { l: "Dec 6", c: 1 }, { l: "Dec 7", c: 0 }, { l: "Dec 8", c: 2 }, { l: "Dec 9", c: 2 }, { l: "Dec 10", c: 2 }, { l: "Dec 11", c: 2 }, { l: "Dec 12", c: 1 },
    { l: "Dec 13", c: 0 }, { l: "Dec 14", c: 1 },
  ],
    seriesPrev: [
      1, 0, 2, 2, 3, 2, 1,
      0, 1, 2, 3, 2, 2, 1,
      0, 1, 1, 2, 3, 2, 2,
      1, 0, 1, 2, 2, 1, 2, 1, 1,
    ],
    seriesLastYear: [
      1, 1, 1, 2, 2, 1, 0,
      1, 0, 2, 2, 1, 2, 2,
      0, 1, 1, 2, 2, 1, 1,
      0, 0, 1, 2, 2, 1, 1, 0, 1,
    ] },
  "90d": { active: [130, 121], onboarded: [56, 50], premium: [39.6, 36.4], series: [
    { l: "Sep 15", c: 16 }, { l: "Sep 22", c: 19 }, { l: "Sep 29", c: 14 }, { l: "Oct 6", c: 22 }, { l: "Oct 13", c: 18 }, { l: "Oct 20", c: 25 },
    { l: "Oct 27", c: 21 }, { l: "Nov 3", c: 15 }, { l: "Nov 10", c: 20 }, { l: "Nov 17", c: 17 }, { l: "Nov 24", c: 13 }, { l: "Dec 1", c: 16 }, { l: "Dec 8", c: 14 },
  ] },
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

// Lines of business the Marketplace actually supports. Shares are a
// plausible book-mix for a specialty brokerage weighted toward
// contractor programs; must sum to 1.0.
const LOB = [
  { name: "Contractor General Liability", share: 0.19 },
  { name: "Commercial Auto",              share: 0.13 },
  { name: "Workers' Comp",                share: 0.11 },
  { name: "Non-Contractors GL/BOP",       share: 0.09 },
  { name: "Professional Liability",       share: 0.08 },
  { name: "Builders Risk",                share: 0.06 },
  { name: "Excess",                       share: 0.06 },
  { name: "Lessor's Risk",                share: 0.05 },
  { name: "Bonds",                        share: 0.05 },
  { name: "Home Based Business",          share: 0.04 },
  { name: "Inland Marine",                share: 0.04 },
  { name: "Pollution Liability",          share: 0.03 },
  { name: "Cannabis",                     share: 0.03 },
  { name: "Boat/Marina Contractors GL",   share: 0.02 },
  { name: "Cyber Risk",                   share: 0.02 },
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
// Where submissions actually enter the system. The Quote funnel ("Marketplace
// views → Appetite checks → Submissions → Quotes returned → Bound") only
// reflects the marketplace-origin path; in reality some agencies file
// submissions straight from the Norbielink Quotes section without ever hitting
// Marketplace, and the BTIS Admin team keys some in on an agency's behalf. The
// Quoting tab shows the full breakdown as a sibling card so the funnel's
// "Submissions" count ties back to real traffic rather than feeling off.
const QUOTE_SOURCES = [
  { name: "Marketplace",              share: 0.54, desc: "Found a market in the Marketplace, then submitted." },
  { name: "Norbielink direct",        share: 0.19, desc: "Submitted straight from the Quotes section — carrier already picked." },
  { name: "Legacy view",              share: 0.19, desc: "Routed in from the pre-Norbielink legacy portal; still live for agencies that haven't migrated." },
  { name: "Admin submitted",          share: 0.08, desc: "Keyed in by the BTIS Admin team on the agency's behalf." },
];
// Compact labels for the long LOB names. Used by the donut's centre label
// when hovered — the full names overflow the inner circle and get cut off;
// the legend still shows the full name. If a name isn't in the map, the
// full name is used (short enough to fit).
const LOB_SHORT: Record<string, string> = {
  "Contractor General Liability":   "Contractor GL",
  "Non-Contractors GL/BOP":         "Non-Ctr GL/BOP",
  "Professional Liability":         "Pro Liability",
  "Home Based Business":            "Home-Based Biz",
  "Pollution Liability":            "Pollution",
  "Boat/Marina Contractors GL":     "Marina Ctr GL",
};
const PRO_TOOLS = [
  { name: "Outmarket", agencies: 48, users: 190, active: 37 },
  { name: "NowCerts", agencies: 42, users: 165, active: 32 },
  { name: "Commercial Leads", agencies: 29, users: 88, active: 19 },
  { name: "Compliance Library", agencies: 25, users: 67, active: 9 },
  { name: "CE Tracking", agencies: 20, users: 104, active: 7 },
  { name: "Growth Support", agencies: 11, users: 23, active: 4 },
];
// What a single "use" of each ProSuite tool means in the real world. The
// ProSuite usage card reads these to say "Outmarket · 142 searches" instead
// of the useless "Outmarket · In use".
const TOOL_UNITS: Record<string, { singular: string; plural: string }> = {
  "Outmarket":          { singular: "search",   plural: "searches"   },
  "NowCerts":           { singular: "cert",     plural: "certs"      },
  "Commercial Leads":   { singular: "lead",     plural: "leads"      },
  "Compliance Library": { singular: "doc open", plural: "doc opens"  },
  "CE Tracking":        { singular: "CE",       plural: "CEs"        },
  "Growth Support":     { singular: "session",  plural: "sessions"   },
};
const CANCEL_REASONS: Item[] = [
  { name: "Didn't use enough", value: 36 }, { name: "Price too high", value: 27 }, { name: "Switched platform", value: 18 },
  { name: "Agency closed / M&A", value: 9 }, { name: "Other / no response", value: 9 },
];
const MODULES: Item[] = [{ name: "Marketplace", value: 34 }, { name: "Quotes", value: 22 }, { name: "Policies", value: 15 }, { name: "Agencies", value: 12 }, { name: "Endorsements", value: 8 }, { name: "Reports", value: 5 }, { name: "Other", value: 4 }];
const SOURCES: Item[] = [{ name: "Direct", value: 48 }, { name: "Invite email", value: 27 }, { name: "Bookmark", value: 14 }, { name: "Referral", value: 7 }, { name: "Search", value: 4 }];
const DEVICES: Item[] = [{ name: "Desktop", value: 82 }, { name: "Mobile", value: 14 }, { name: "Tablet", value: 4 }];
const STATES: Item[] = [{ name: "California", value: 21 }, { name: "Texas", value: 13 }, { name: "Florida", value: 11 }, { name: "New York", value: 9 }, { name: "Illinois", value: 7 }];

// Analysis layer for drill-downs — the tile.detail renders the raw data, this
// adds a plain-English takeaway on top so each dialog answers "so what?" not
// just "here's the data again". Keyed by `tab:label` (fallback to `label`).
// When a key matches the currently-opened tile, TileDetail renders the
// banner above tile.detail automatically — no per-tile wiring needed.
const DRILLDOWN_INSIGHTS: Record<string, { tone?: "info" | "warn"; title: string; body: string }> = {
  // ── Overview (All agencies) ─────────────────────────────────────────────
  "Overview:Agencies active": {
    title: "66% of your book is active — healthy top-of-funnel, but 82 agencies have never signed in",
    body: "Active rate is up 4pts vs. prior period. The gap is the 82 never-logged-in agencies, which is roughly a third of your book. Prioritize onboarding there over chasing already-active agencies.",
  },
  "Overview:Quotes bound": {
    title: "Bind volume up, but the view→quote drop-off is where you lose most of the funnel",
    body: "End-to-end view-to-bind sits at ~8%. The biggest leak is early (Marketplace views → Submissions). Shrinking that step by 2pts would add more bound policies than any carrier-side tweak.",
  },
  "Overview:Avg premium / bound": {
    title: "Avg $12K means small-business dominates — a handful of large accounts carries the dollars",
    body: "38% of bound policies are under $5K. Those drive policy count but just 4% of premium dollars. The top $150K+ band is only 3% of policies yet contributes 27% of your premium.",
  },
  "Overview:Never logged in": {
    tone: "warn",
    title: "82 agencies have never activated — biggest unlocked slice of your book",
    body: "If even 20% of these convert in the next quarter, that's 16 new active agencies. They were sold the product; something is breaking in the handoff.",
  },
  "Overview:New agencies": {
    title: "New agencies trend is steady — compare to whether activation keeps pace",
    body: "Onboarding velocity is fine; the real question is how fast new agencies move from invite → first bound policy. Current median is 23 days — benchmark is 14.",
  },

  // ── Adoption (All agencies) ─────────────────────────────────────────────
  "Adoption:Agencies tracked": {
    title: "Your book: 240 agencies across 3 waves — composition is now stabilizing",
    body: "Wave 1 (earliest) is ~44% and the most engaged; Wave 3 (newest) is ~22% and still ramping. Growth has slowed intentionally — focus is on activating what's in, not acquiring more.",
  },
  "Adoption:Have logged in": {
    title: "158 of 240 agencies have signed in — 66% activation vs. 72% last quarter",
    body: "The dip is driven by Wave 3 new joiners who haven't completed first login. Chase these in their first 14 days; after that, activation rate falls off a cliff.",
  },
  "Adoption:Never logged in": {
    tone: "warn",
    title: "82 agencies invited but never touched the product — concentrated in Wave 2 and 3",
    body: "Wave 3 has 30 never-active out of 53 invites (57% failure rate) — concerning for a cohort that's barely 6 months old. Hands-on onboarding calls for this cohort may be the highest-ROI intervention.",
  },
  "Adoption:Users invited": {
    title: "963 user invites sent, but 342 are still pending — a 36% invite-to-activate gap",
    body: "The gap is driven by two patterns: (1) primary contacts who haven't sent invites to their team at all, and (2) invites older than 30 days with no follow-up. The Resend-all tool here plus a weekly nudge cadence can close most of it.",
  },
  "Adoption:Users activated": {
    title: "621 users activated — strong top-of-funnel, but a third go inactive within 60 days",
    body: "Activation itself isn't the bottleneck anymore (64% of invited users activate). The next challenge is retention — see the Users active breakdown for who's slipping.",
  },
  "Adoption:Users active": {
    title: "328 active users — your true working base. Concentrated in ~30 agencies.",
    body: "Just 30 agencies account for 72% of active users. If any one of those drops off, the active-user number moves meaningfully — monitor your top 30 individually, not just the aggregate.",
  },
  "Adoption:Migrated to Norbielink": {
    title: "81 users now on Norbielink full-time — up 15.7% this period",
    body: "Northgate Assurance leads migration (18 users on Norbielink, only 6 still on legacy). Use them as a case study for the 29 users who haven't migrated yet.",
  },
  "Adoption:Norbielink + legacy": {
    tone: "warn",
    title: "15 users still touching both platforms — transitional, should trend to zero",
    body: "These are users running both the old and new portal in parallel. Coach them off legacy — most do this because they haven't learned where features moved. A 20-minute 1:1 usually fully migrates them.",
  },
  "Adoption:Still on legacy": {
    tone: "warn",
    title: "29 users never touched Norbielink — pure legacy holdouts, down 17.1% though",
    body: "The decline is good news but 29 is still enough to matter. Most are at agencies where the primary contact hasn't led by example. Focus on the agency, not the individual user.",
  },
  "Agencies ready to onboard": {
    tone: "warn",
    title: "82 agencies ready to onboard — pipeline waiting on your activation playbook",
    body: "Each one was sold, invited, and then stalled. A structured 14-day activation sequence (welcome email + live call + 7-day nudge + 14-day check-in) typically converts 40-50% of this list.",
  },
  "Agencies ready to re-engage": {
    tone: "warn",
    title: "61 agencies have slipped — active before, silent now",
    body: "Re-engagement is typically 2-3x easier than first-time activation. Start with the ones who were most recently active; they remember the product and need a reason to come back (new feature announcement, carrier addition, rate change).",
  },
  "Agencies by wave": {
    title: "Wave 3 (newest) has the lowest active rate — expected, but worth watching",
    body: "Wave 1 is at 58% active, Wave 2 at 34%, Wave 3 at 15%. The slope isn't unusual for a tiered rollout, but Wave 3 should climb to ~30% by month 6. Currently tracking below that.",
  },
  "Users by wave": {
    title: "Per-user activation drops sharply from Wave 1 to Wave 3",
    body: "Wave 1 shows 47% of invited users are active; Wave 3 is 13%. Suggests onboarding motion weakened as volume scaled. Consider cohort-specific onboarding materials.",
  },

  // ── Quoting (All agencies) ──────────────────────────────────────────────
  "Quoting:Bind rate": {
    title: "7.8% end-to-end bind rate — healthy for mid-market, but hides a mid-funnel leak",
    body: "Appetite-check → Submission conversion is where most of the drop happens (62% carry on). Fixing that one step by 5pts would improve overall bind rate by about 1pt — a 13% relative lift.",
  },
  "Quoting:Avg premium / bound": {
    title: "Avg $12K — stable vs. prior period, but the distribution matters more than the mean",
    body: "The bottom 38% (sub-$5K) of policies drag the mean down. Removing them from the calculation lifts the real working-book average to $38K. Use median ($8K) for a truer sense of your typical policy.",
  },
  "Quoting:Written premium": {
    title: "$13.4M bound · Contractor GL leads at 19% of the book",
    body: "Three lines (Contractor GL, Workers' Comp, Professional Liability) account for 38% of your written premium. Diversifying the long tail (10+ sub-5% lines) is where there's untapped carrier capacity.",
  },
  "Quote funnel": {
    title: "Biggest leak: the mid-funnel. 62% of appetite-checks become submissions, but you lose 38% there alone.",
    body: "The funnel is efficient at the top (Marketplace views → Appetite checks is strong) and reasonable at the bottom (Quotes returned → Bound at ~41%). The weak link is the middle. Agencies tend to abandon when they can't find a market on the first try — carrier breadth is the lever.",
  },

  // ── ProSuite ────────────────────────────────────────────────────────────
  "ProSuite:Members": {
    title: "28 member agencies — ProSuite penetration is 12% of your book",
    body: "Comparable products run 18-25% penetration. The gap is mostly awareness: 70% of active non-member agencies have never seen the ProSuite overview. A single in-portal banner moves this number.",
  },
  "ProSuite:New subscriptions": {
    title: "New subscriptions are flat — acquisition engine needs a push",
    body: "The current 3-month new-sub rate is 1.2 agencies/month. At that pace it takes 20 months to double the member base. If you're planning a feature-ship or pricing change, now is the right window.",
  },
  "ProSuite:Cancellations": {
    tone: "warn",
    title: "Cancellations are low in absolute terms but 'Too expensive' is #1 reason",
    body: "6 cancellations this period. 38% cite price. Compare that to 'didn't use it' (24%) — the latter is a product-fit issue, not a pricing one. Address both differently.",
  },
  "ProSuite:Tools per agency": {
    title: "Members average 3.4 tools — 70% use the same 4 tools; the long tail of 8 tools is under-adopted",
    body: "Clients Portal, Payments, Policy Notes, and Snapshots dominate usage. The other 8 tools average less than 0.3 adoptions per member — strong candidates for either stronger promotion or quiet deprecation.",
  },
  "Why members cancel": {
    tone: "warn",
    title: "Price (38%) + didn't use it (24%) = 62% of churn is preventable",
    body: "Price objections suggest the trial didn't demonstrate enough value. 'Didn't use it' suggests the activation path is unclear. Both can be addressed with a stronger first-30-days onboarding flow.",
  },
  "Renewals due": {
    title: "7 members renew in the next 60 days — flag any who haven't used ProSuite in 30 days",
    body: "Of these 7, usually 1-2 slip into cancellation. Proactive renewal outreach (a 'what you got out of ProSuite this year' email with their own stats) materially improves retention.",
  },
  "Trial to paid": {
    title: "62% trial → paid, up from 54% — the latest onboarding flow is working",
    body: "The shift came after the Q3 onboarding redesign. Keep iterating in that direction — the biggest future lever is the 38% who don't convert: survey them.",
  },

  // ── Single-agency views ────────────────────────────────────────────────
  "Bound policies": {
    title: "Recency and concentration — the two things to watch on any agency's bound-policy list",
    body: "Look at how clustered the dates are: a smooth cadence suggests healthy ongoing production; clumps suggest campaigns. Also look at line-of-business mix; over-concentration in one LOB is a dependency risk.",
  },
  "Agency status": {
    title: "This agency's profile tells you more than the status word alone",
    body: "Look at the gap between invited and activated users, the time since last login, and the mix of roles on the team. Those three numbers predict future production better than status alone.",
  },
};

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
// Legacy portal vs NorbieLink — per agency, how many of the agency's users log
// into which platform in a 30-day window. `both` means the user was active on
// both; it's a strict subset of legacy and norbielink individually (not added
// twice). Agencies that never logged in have 0 across the board.
const LEGACY_USAGE: Record<string, { legacy: number; norbielink: number; both: number }> = {
  "Summit Risk Partners":    { legacy: 2, norbielink: 12, both: 2 },
  "Harbor & Vale Insurance": { legacy: 1, norbielink: 8,  both: 1 },
  "Cedar Ridge Agency":      { legacy: 0, norbielink: 5,  both: 0 },
  "Blue Harbor Brokers":     { legacy: 3, norbielink: 8,  both: 2 },
  "Northgate Assurance":     { legacy: 6, norbielink: 18, both: 4 },
  "Pine Street Insurance":   { legacy: 5, norbielink: 0,  both: 0 },
  "Meridian Coverage Group": { legacy: 2, norbielink: 15, both: 2 },
  "Lakeside Underwriters":   { legacy: 6, norbielink: 2,  both: 1 },
  "Ironwood Insurance":      { legacy: 1, norbielink: 6,  both: 1 },
  "Crestline Risk":          { legacy: 0, norbielink: 0,  both: 0 },
  "Vanguard Agency":         { legacy: 0, norbielink: 0,  both: 0 },
  "Oakfield Brokers":        { legacy: 3, norbielink: 7,  both: 2 },
};

// Individual users — synthetic named list drawn from the agencies' primary
// contacts plus plausible teammates, so the user-drilldown shows real-looking
// names and personal activity, not just agency totals.
type UserPlatform = "legacy" | "norbielink" | "both";
const USERS: { name: string; email: string; agency: string; role: string; platform: UserPlatform; lastActive: string; logins30: number }[] = [
  // Summit Risk Partners
  { name: "Dana Pruitt",    email: "dana@summitrisk.com",   agency: "Summit Risk Partners",    role: "Principal", platform: "both",       lastActive: "Today",       logins30: 24 },
  { name: "Elena Vasquez",  email: "elena@summitrisk.com",  agency: "Summit Risk Partners",    role: "Producer",  platform: "norbielink", lastActive: "Today",       logins30: 19 },
  { name: "Ryan Caldwell",  email: "ryan@summitrisk.com",   agency: "Summit Risk Partners",    role: "CSR",       platform: "norbielink", lastActive: "Yesterday",   logins30: 15 },
  { name: "Hugo Martin",    email: "hugo@summitrisk.com",   agency: "Summit Risk Partners",    role: "Producer",  platform: "legacy",     lastActive: "3 days ago",  logins30: 7  },
  // Harbor & Vale
  { name: "Marcus Reed",    email: "marcus@harborvale.com", agency: "Harbor & Vale Insurance", role: "Principal", platform: "both",       lastActive: "Yesterday",   logins30: 21 },
  { name: "Katya Ivanov",   email: "katya@harborvale.com",  agency: "Harbor & Vale Insurance", role: "Producer",  platform: "norbielink", lastActive: "Today",       logins30: 16 },
  { name: "James Whitfield",email: "james@harborvale.com",  agency: "Harbor & Vale Insurance", role: "CSR",       platform: "norbielink", lastActive: "2 days ago",  logins30: 11 },
  // Cedar Ridge
  { name: "Priya Nair",     email: "priya@cedarridge.com",  agency: "Cedar Ridge Agency",      role: "Principal", platform: "norbielink", lastActive: "3 days ago",  logins30: 12 },
  { name: "Theo Park",      email: "theo@cedarridge.com",   agency: "Cedar Ridge Agency",      role: "Producer",  platform: "norbielink", lastActive: "1 week ago",  logins30: 8  },
  // Blue Harbor
  { name: "Owen Clarke",    email: "owen@blueharbor.com",   agency: "Blue Harbor Brokers",     role: "Principal", platform: "both",       lastActive: "2 days ago",  logins30: 17 },
  { name: "Isabella Romero",email: "isa@blueharbor.com",    agency: "Blue Harbor Brokers",     role: "Producer",  platform: "norbielink", lastActive: "Today",       logins30: 14 },
  { name: "Patrick O'Hara", email: "pat@blueharbor.com",    agency: "Blue Harbor Brokers",     role: "Producer",  platform: "legacy",     lastActive: "5 days ago",  logins30: 5  },
  // Northgate
  { name: "Hannah Boyd",    email: "hannah@northgate.com",  agency: "Northgate Assurance",     role: "Principal", platform: "both",       lastActive: "Today",       logins30: 28 },
  { name: "Daniel Kim",     email: "daniel@northgate.com",  agency: "Northgate Assurance",     role: "Producer",  platform: "norbielink", lastActive: "Today",       logins30: 22 },
  { name: "Lauren Pierce",  email: "lauren@northgate.com",  agency: "Northgate Assurance",     role: "CSR",       platform: "legacy",     lastActive: "4 days ago",  logins30: 9  },
  // Pine Street — legacy-only agency
  { name: "Luis Ortega",    email: "luis@pinestreet.com",   agency: "Pine Street Insurance",   role: "Principal", platform: "legacy",     lastActive: "6 weeks ago", logins30: 2  },
  { name: "Carmen Diaz",    email: "carmen@pinestreet.com", agency: "Pine Street Insurance",   role: "CSR",       platform: "legacy",     lastActive: "2 months ago",logins30: 1  },
  // Meridian
  { name: "Grace Lin",      email: "grace@meridian.com",    agency: "Meridian Coverage Group", role: "Principal", platform: "both",       lastActive: "Today",       logins30: 26 },
  { name: "Noah Fischer",   email: "noah@meridian.com",     agency: "Meridian Coverage Group", role: "Producer",  platform: "norbielink", lastActive: "Today",       logins30: 20 },
  // Lakeside
  { name: "Trevor Shaw",    email: "trevor@lakeside.com",   agency: "Lakeside Underwriters",   role: "Principal", platform: "legacy",     lastActive: "9 weeks ago", logins30: 2  },
  { name: "Mei Zhou",       email: "mei@lakeside.com",      agency: "Lakeside Underwriters",   role: "Producer",  platform: "legacy",     lastActive: "2 months ago",logins30: 1  },
  // Ironwood
  { name: "Nadia Khan",     email: "nadia@ironwood.com",    agency: "Ironwood Insurance",      role: "Principal", platform: "both",       lastActive: "1 week ago",  logins30: 10 },
  { name: "Samir Patel",    email: "samir@ironwood.com",    agency: "Ironwood Insurance",      role: "Producer",  platform: "norbielink", lastActive: "4 days ago",  logins30: 9  },
  // Oakfield
  { name: "Derek Yoon",     email: "derek@oakfield.com",    agency: "Oakfield Brokers",        role: "Principal", platform: "both",       lastActive: "4 days ago",  logins30: 13 },
  { name: "Aisha Rahman",   email: "aisha@oakfield.com",    agency: "Oakfield Brokers",        role: "Producer",  platform: "norbielink", lastActive: "2 days ago",  logins30: 11 },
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
  razz: string; razzLight: string; up: string; down: string; warn: string; tabBg: string; pop: string; hoverBg: string;
  isDark: boolean;
};

// ── Building blocks ───────────────────────────────────────────────────────
function Card({ title, note, c, children, onClick }: { title: string; note?: string; c: Colors; children: ReactNode; onClick?: () => void }) {
  const interactive = !!onClick;
  const content = (
    <>
      <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
        <h3 className="text-[16px] font-bold" style={{ color: c.heading }}>{title}</h3>
        {note && <span className="text-[13px]" style={{ color: c.faint }}>{note}</span>}
      </div>
      {children}
    </>
  );
  if (interactive) {
    return (
      <button type="button" onClick={onClick}
        className="rounded-xl px-5 sm:px-6 py-5 text-left w-full cursor-pointer transition-colors flex flex-col items-stretch"
        style={{ background: c.card, border: `1px solid ${c.line}` }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = c.razz)}
        onMouseLeave={e => (e.currentTarget.style.borderColor = c.line)}>
        {content}
      </button>
    );
  }
  return (
    <div className="rounded-xl px-5 sm:px-6 py-5 flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
      {content}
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

function Tiles({ items, c, onPick, cols }: { items: Tile[]; c: Colors; onPick: (t: Tile) => void; cols?: string }) {
  return (
    <div className={`grid grid-cols-2 ${cols ?? (items.length > 4 ? "lg:grid-cols-3 2xl:grid-cols-6" : "lg:grid-cols-4")} gap-3`}>
      {items.map(t => {
        const d = t.v ? delta(t.v) : 0;
        const good = t.lowerIsBetter ? d <= 0 : d >= 0;
        const Arrow = d >= 0 ? ArrowUp : ArrowDown;
        return (
          <button key={t.label} type="button" onClick={() => onPick(t)}
            className="text-left rounded-xl px-4 py-3.5 cursor-pointer transition-colors"
            style={{ background: c.card, border: `1px solid ${c.line}` }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = c.razz)}
            onMouseLeave={e => (e.currentTarget.style.borderColor = c.line)}>
            <div className="text-[13px]" style={{ color: c.muted }}>{t.label}</div>
            <div className="text-[26px] font-bold leading-tight mt-0.5" style={{ color: c.heading }}>{t.text ?? (t.fmt ?? n)(t.v![0])}</div>
            {t.v && t.v[1] > 0 ? (
              <div className="flex items-center gap-1 text-[13px] font-medium mt-0.5" style={{ color: good ? c.up : c.down }}>
                <Arrow className="w-3.5 h-3.5" strokeWidth={2.5} />{Math.abs(d).toFixed(1)}%
              </div>
            ) : (
              <div className="text-[13px] mt-0.5" style={{ color: c.faint }}>{t.sub ?? "—"}</div>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Compare-period picker used inside drill-downs. Dropdown + presets + custom date range.
type CmpMode = "off" | "prev" | "prevQ" | "prev2Q" | "prev3Q" | "year" | "custom";
type CmpState = { mode: CmpMode; customFrom?: string; customTo?: string };
const CMP_PRESETS: { k: CmpMode; label: string; sub?: string }[] = [
  { k: "off",    label: "No comparison" },
  { k: "prevQ",  label: "Previous quarter", sub: "90 days earlier" },
  { k: "year",   label: "Last year", sub: "same period, 12 months ago" },
  { k: "custom", label: "Custom range…" },
];
// Factor applied to current value to estimate the compare baseline, in the
// synthetic demo. Reasonable monotonic drop as we go further back.
function cmpFactor(cmp: CmpState, delta: number, nameHash: number): number {
  const noise = 0.9 + (nameHash % 100) / 500;
  switch (cmp.mode) {
    case "prev":   return 1 - delta / 100;
    case "prevQ":  return 0.92 * noise;
    case "prev2Q": return 0.86 * noise;
    case "prev3Q": return 0.81 * noise;
    case "year":   return 0.78 * noise;
    case "custom": {
      if (!cmp.customTo) return 0.9 * noise;
      const end = new Date("2026-12-14").getTime();
      const to = new Date(cmp.customTo).getTime();
      if (isNaN(to)) return 0.9 * noise;
      const daysAgo = Math.max(0, (end - to) / (1000 * 60 * 60 * 24));
      const factor = Math.max(0.5, Math.min(1.0, 1 - (daysAgo / 365) * 0.25)) * noise;
      return factor;
    }
    default: return 1;
  }
}
function cmpLabel(cmp: CmpState): string {
  if (cmp.mode === "custom" && cmp.customFrom && cmp.customTo) return `${cmp.customFrom} to ${cmp.customTo}`;
  return CMP_PRESETS.find(p => p.k === cmp.mode)?.label ?? "No comparison";
}
function ComparePicker({ cmp, setCmp, c }: { cmp: CmpState; setCmp: (s: CmpState) => void; c: Colors }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[12.5px]" style={{ color: c.muted }}>Compare to</span>
      <div className="relative">
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer"
          style={{ color: c.text, background: c.card, border: `1px solid ${c.line}` }}>
          {cmpLabel(cmp)}
          <ChevronDown className="w-3.5 h-3.5" style={{ color: c.faint }} />
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <div className="absolute left-0 mt-1 z-40 rounded-xl py-1.5 overflow-hidden" style={{ minWidth: 260, background: c.pop ?? c.card, border: `1px solid ${c.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
              {CMP_PRESETS.map(p => {
                const sel = cmp.mode === p.k;
                return (
                  <button key={p.k} type="button" onClick={() => { setCmp({ ...cmp, mode: p.k }); if (p.k !== "custom") setOpen(false); }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-left cursor-pointer"
                    style={{ background: sel ? c.tabBg : "transparent" }}>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px]" style={{ color: sel ? c.razz : c.text, fontWeight: sel ? 700 : 500 }}>{p.label}</span>
                      {p.sub && <span className="block text-[11.5px]" style={{ color: c.faint }}>{p.sub}</span>}
                    </span>
                    {sel && <Check className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />}
                  </button>
                );
              })}
              {cmp.mode === "custom" && (
                <div className="px-3.5 pt-2 pb-3 border-t" style={{ borderColor: c.line }}>
                  <div className="text-[11px] uppercase font-semibold mb-1.5" style={{ color: c.faint, letterSpacing: "0.04em" }}>Custom range</div>
                  <div className="flex items-center gap-2">
                    <input type="date" value={cmp.customFrom ?? ""} onChange={e => setCmp({ ...cmp, customFrom: e.target.value })}
                      className="flex-1 min-w-0 text-[13px] px-2 py-1.5 rounded-md outline-none"
                      style={{ background: c.card, border: `1px solid ${c.line}`, color: c.text }} />
                    <span className="text-[12px]" style={{ color: c.faint }}>to</span>
                    <input type="date" value={cmp.customTo ?? ""} onChange={e => setCmp({ ...cmp, customTo: e.target.value })}
                      className="flex-1 min-w-0 text-[13px] px-2 py-1.5 rounded-md outline-none"
                      style={{ background: c.card, border: `1px solid ${c.line}`, color: c.text }} />
                  </div>
                  <button type="button" onClick={() => setOpen(false)}
                    className="mt-2 w-full px-3 py-1.5 rounded-md text-[12.5px] font-semibold cursor-pointer"
                    style={{ background: c.razz, color: "#fff" }}>Apply</button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Compact inline sparkline — no dots, no axis, just a trend line.
// Used inside dense tables where each row needs its own micro-trend.
function MiniSparkline({ values, c, trend = "neutral", width = 100, height = 24 }: { values: number[]; c: Colors; trend?: "up" | "down" | "neutral"; width?: number; height?: number }) {
  if (values.length === 0) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(1, max - min);
  const w = width, h = height;
  const pad = 2;
  const stroke = trend === "up" ? c.up : trend === "down" ? c.down : c.razz;
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const yFor = (v: number) => pad + (h - pad * 2) - ((v - min) / range) * (h - pad * 2);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"} ${(pad + i * step).toFixed(1)} ${yFor(v).toFixed(1)}`).join(" ");
  const area = line + ` L ${(pad + (values.length - 1) * step).toFixed(1)} ${(h - pad).toFixed(1)} L ${pad} ${(h - pad).toFixed(1)} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ display: "block" }}>
      <path d={area} fill={stroke} fillOpacity={0.12} />
      <path d={line} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Deterministic pseudo-random for per-feature synthetic trends/agencies.
function hash(s: string) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function featureSeries(featureName: string, base: number, len = 30, trendBias = 0): number[] {
  const h0 = hash(featureName);
  const out: number[] = [];
  for (let i = 0; i < len; i++) {
    const seed = ((h0 + i * 2654435761) >>> 0) / 0xffffffff;
    const noise = (seed - 0.5) * 0.3;
    const weekly = Math.sin((i / 7) * Math.PI) * 0.1;
    const trend = (i / (len - 1)) * trendBias;
    out.push(Math.max(0, base * (1 + noise + weekly + trend)));
  }
  return out;
}

// Inline agency panel — expands below a clicked top-agency row. Compact: no cover-the-screen
// swap, no second Back button. Click the same row again (or the × here) to collapse.
function AgencyInlinePanel({ agency, contextName, usageLabel, usageValue, c, periodLabel, onClose }: {
  agency: typeof AGENCIES[number];
  contextName: string; usageLabel: string; usageValue: number | string;
  c: Colors; periodLabel: string; onClose: () => void;
}) {
  const h0 = hash(agency.name + "::" + contextName);
  const userCount = Math.max(2, Math.min(agency.users, Math.round(3 + (h0 % 5))));
  const userNames = [
    "Dana Pruitt", "Marcus Reed", "Priya Nair", "Owen Clarke", "Hannah Boyd", "Grace Lin",
    "Luis Ortega", "Trevor Shaw", "Nadia Khan", "Brian Foley", "Sofia Mendes", "Rhea Patel",
  ];
  const roles = ["Producer", "CSR", "Principal", "Admin", "Service"];
  const usersList = Array.from({ length: userCount }, (_, i) => {
    const seed = (((h0 + i * 2654435761) >>> 0) / 0xffffffff);
    return {
      name: i === 0 ? agency.contact : userNames[(h0 + i * 7) % userNames.length],
      role: roles[(h0 + i * 11) % roles.length],
      sessions: Math.max(1, Math.round(seed * 28)),
      lastActive: seed > 0.8 ? "Today" : seed > 0.5 ? "This week" : seed > 0.25 ? "2 weeks ago" : "Over a month ago",
    };
  });
  const totalSessions = usersList.reduce((a, b) => a + b.sessions, 0);
  return (
    <div className="ml-6 mt-2 mb-3 pl-4 py-3" style={{ borderLeft: `2px solid ${c.razz}` }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="text-[12.5px] flex items-center gap-2 flex-wrap" style={{ color: c.muted }}>
          <span><span className="tabular-nums" style={{ color: c.heading, fontWeight: 600 }}>{userCount}</span> users on {contextName}</span>
          <span style={{ color: c.faint }}>·</span>
          <span><span className="tabular-nums" style={{ color: c.heading, fontWeight: 600 }}>{totalSessions}</span> sessions</span>
          <span style={{ color: c.faint }}>·</span>
          <span>{usageLabel}: <span className="tabular-nums" style={{ color: c.heading, fontWeight: 600 }}>{typeof usageValue === "number" ? n(usageValue) : usageValue}</span></span>
        </div>
        <button type="button" onClick={onClose} aria-label="Collapse"
          className="rounded p-0.5 cursor-pointer flex-shrink-0" style={{ color: c.faint, background: "transparent" }}>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-1">
        {usersList.map((u, i) => (
          <div key={u.name + i} className="grid items-center gap-3 text-[12.5px]" style={{ gridTemplateColumns: "minmax(0,1.6fr) 6rem 3rem 7rem" }}>
            <span className="truncate" style={{ color: c.heading, fontWeight: 500 }} title={u.name}>{u.name}</span>
            <span className="text-[11.5px]" style={{ color: c.faint }}>{u.role}</span>
            <span className="text-right tabular-nums" style={{ color: c.text }}>{u.sessions}</span>
            <span className="text-right text-[11.5px]" style={{ color: u.lastActive === "Today" ? c.up : u.lastActive === "Over a month ago" ? c.down : c.faint }}>{u.lastActive}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Third-level drill-down: a single agency's usage of a specific thing (feature/tool/LOB).
// Shows agency contact, aggregate stats, synthetic per-user usage list, and a sessions sparkline.
function AgencyFocus({ agency, contextName, contextKind, usageLabel, usageValue, c, periodLabel, onBack }: {
  agency: typeof AGENCIES[number];
  contextName: string; contextKind: "feature" | "tool" | "LOB";
  usageLabel: string; usageValue: number | string;
  c: Colors; periodLabel: string; onBack: () => void;
}) {
  const h0 = hash(agency.name + "::" + contextName);
  const userCount = Math.max(2, Math.min(agency.users, Math.round(3 + (h0 % 5))));
  const userNames = [
    "Dana Pruitt", "Marcus Reed", "Priya Nair", "Owen Clarke", "Hannah Boyd", "Grace Lin",
    "Luis Ortega", "Trevor Shaw", "Nadia Khan", "Brian Foley", "Sofia Mendes", "Rhea Patel",
  ];
  const roles = ["Producer", "CSR", "Principal", "Admin", "Service"];
  const usersList = Array.from({ length: userCount }, (_, i) => {
    const seed = (((h0 + i * 2654435761) >>> 0) / 0xffffffff);
    return {
      name: i === 0 ? agency.contact : userNames[(h0 + i * 7) % userNames.length],
      role: roles[(h0 + i * 11) % roles.length],
      sessions: Math.max(1, Math.round(seed * 28)),
      lastActive: seed > 0.8 ? "Today" : seed > 0.5 ? "This week" : seed > 0.25 ? "2 weeks ago" : "Over a month ago",
    };
  });
  const sessionsSeries = featureSeries(agency.name + contextName, Math.max(1, userCount), 30, 0).map((v, i) => ({ l: `Day ${i + 1}`, v }));
  const totalSessions = usersList.reduce((a, b) => a + b.sessions, 0);
  const kindLabel = contextKind === "feature" ? "Feature usage" : contextKind === "tool" ? "ProSuite tool usage" : "Line of business";
  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="text-[13px] font-medium cursor-pointer flex items-center gap-1.5" style={{ color: c.razz }}>← Back to {contextName}</button>
      <div>
        <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.08em" }}>Agency · {kindLabel}: {contextName}</div>
        <h3 className="text-[22px] font-bold mt-1" style={{ color: c.heading }}>{agency.name}</h3>
        <div className="text-[13px] mt-1" style={{ color: c.muted }}>Primary contact: {agency.contact} · {agency.users} total users · Last sign-in {agency.lastLogin.toLowerCase()}</div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Users on {contextName}</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{userCount}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>of {agency.users} at this agency</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Sessions</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(totalSessions)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>in {periodLabel}</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>{usageLabel}</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{typeof usageValue === "number" ? n(usageValue) : usageValue}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>recorded</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Status</div>
          <div className="text-[18px] font-bold mt-1" style={{ color: agency.status === "Active" ? c.up : agency.status === "Lapsed" ? c.down : c.faint }}>{agency.status}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>Since {agency.since}</div>
        </div>
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Daily sessions on {contextName}</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
        </div>
        <Sparkline points={sessionsSeries} c={c} height={120} />
      </div>
      <div className="rounded-xl" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 px-5 py-4" style={{ borderBottom: `1px solid ${c.line}` }}>
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Users at {agency.name} on {contextName}</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{userCount} user{userCount === 1 ? "" : "s"}</span>
        </div>
        <div className="grid items-center gap-3 px-5 py-2 text-[11px] uppercase font-semibold" style={{ gridTemplateColumns: "minmax(0,1.6fr) 7rem 5rem 8rem", color: c.faint, letterSpacing: "0.04em", background: c.track }}>
          <span>User</span>
          <span>Role</span>
          <span className="text-right">Sessions</span>
          <span className="text-right">Last active</span>
        </div>
        {usersList.map((u, i) => (
          <div key={u.name + i} className="grid items-center gap-3 px-5 py-2.5 text-[13px]" style={{ gridTemplateColumns: "minmax(0,1.6fr) 7rem 5rem 8rem", borderTop: `1px solid ${c.line}`, color: c.text }}>
            <span className="truncate font-medium" style={{ color: c.heading }} title={u.name}>{u.name}</span>
            <span className="text-[12.5px]" style={{ color: c.muted }}>{u.role}</span>
            <span className="text-right tabular-nums" style={{ color: c.text }}>{u.sessions}</span>
            <span className="text-right text-[12.5px]" style={{ color: u.lastActive === "Today" ? c.up : u.lastActive === "Over a month ago" ? c.down : c.muted }}>{u.lastActive}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Second-level drill-down for a single feature.
function FeatureFocus({ row, waves, agencies, c, periodLabel, onBack }: {
  row: { name: string; agencies: number; users: number; share: number; perMo: string; perUser: number; delta: number };
  waves: typeof WAVES; agencies: typeof AGENCIES; c: Colors; periodLabel: string; onBack: () => void;
}) {
  const series = featureSeries(row.name, Math.max(2, row.agencies / 30), 30, row.delta / 100);
  const seriesPoints = series.map((v, i) => ({ l: `Day ${i + 1}`, v }));
  // Top using agencies: pick 8 from AGENCIES deterministically, weighted by feature hash
  const h0 = hash(row.name);
  const topAgencies = [...agencies]
    .map((a, i) => ({ a, score: (((h0 + i * 2654435761) >>> 0) / 0xffffffff) * (a.users + 1) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, 8)
    .map(({ a }, i) => ({ name: a.name, contact: a.contact, uses: Math.max(1, Math.round(parseFloat(row.perMo + "") * (0.6 + ((h0 + i) % 5) * 0.2))) }));
  // Wave adoption shares (synthetic)
  const waveShares = waves.map((w, i) => {
    const s = (((h0 + i * 7) >>> 0) / 0xffffffff) * 0.45 + 0.25 + (i === 0 ? 0.2 : 0);
    return { name: w.long, pct: Math.min(0.98, s), count: Math.round(w.loggedIn[0] * Math.min(0.98, s)) };
  });
  const trendDir = row.delta > 1 ? "up" : row.delta < -1 ? "down" : "neutral";
  const TrendArrow = row.delta >= 0 ? ArrowUp : ArrowDown;
  const [agFocusName, setAgFocusName] = useState<string | null>(null);
  return (
    <div className="space-y-5">
      <div>
        <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.08em" }}>Feature</div>
        <h3 className="text-[20px] font-bold mt-1" style={{ color: c.heading }}>{row.name}</h3>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>Agencies</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(row.agencies)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{pct(row.share)} of logged-in</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>Unique users</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(row.users)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{(row.users / Math.max(1, row.agencies)).toFixed(1)} per agency</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>Uses</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{row.perMo}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>per active user</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>vs previous</div>
          <div className="flex items-center gap-1 text-[22px] font-bold mt-1 tabular-nums" style={{ color: row.delta >= 0 ? c.up : c.down }}>
            <TrendArrow className="w-5 h-5" strokeWidth={2.5} />{Math.abs(row.delta).toFixed(1)}%
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>vs. prior period</div>
        </div>
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Daily active agencies</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
        </div>
        <Sparkline points={seriesPoints} c={c} height={130} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <h4 className="text-[15px] font-bold mb-4" style={{ color: c.heading }}>Top agencies using {row.name}</h4>
          <div className="space-y-1">
            {topAgencies.map(a => {
              const full = agencies.find(x => x.name === a.name);
              const expanded = agFocusName === a.name;
              return (
                <div key={a.name}>
                  <button type="button" disabled={!full} onClick={() => setAgFocusName(expanded ? null : a.name)}
                    aria-expanded={expanded}
                    className="w-full flex items-center justify-between gap-3 px-2 py-2 -mx-2 rounded-md text-left cursor-pointer"
                    style={{ background: "transparent" }}
                    onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                    <div className="flex items-center gap-2 min-w-0">
                      <ChevronDown className="w-3.5 h-3.5 flex-shrink-0 transition-transform" style={{ color: c.faint, transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }} />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium truncate" style={{ color: c.heading }}>{a.name}</div>
                        <div className="text-[11.5px]" style={{ color: c.faint }}>{a.contact}</div>
                      </div>
                    </div>
                    <div className="text-[13px] font-semibold tabular-nums whitespace-nowrap" style={{ color: c.razz }}>{a.uses} uses / mo</div>
                  </button>
                  {expanded && full && (
                    <AgencyInlinePanel agency={full} contextName={row.name} usageLabel="Uses / mo" usageValue={a.uses} c={c} periodLabel={periodLabel} onClose={() => setAgFocusName(null)} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <h4 className="text-[15px] font-bold mb-4" style={{ color: c.heading }}>Adoption by wave</h4>
          <div className="space-y-3.5">
            {waveShares.map(w => (
              <div key={w.name}>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span style={{ color: c.text }}>{w.name}</span>
                  <span className="tabular-nums" style={{ color: c.muted }}>{w.count} · {pct(w.pct * 100)}</span>
                </div>
                <div className="h-2 rounded" style={{ background: c.track }}>
                  <span className="block h-full rounded" style={{ width: `${w.pct * 100}%`, background: c.razz }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Suppress unused-trend warning in some color contexts */}
      <span style={{ display: "none" }}>{trendDir}</span>
    </div>
  );
}

// First-level drill-down table for Most-used features.
// Clickable rows open FeatureFocus; adds mini sparkline column + insight band + compare toggle.
function MostUsedFeaturesDetail({ rows, c, periodLabel }: {
  rows: { name: string; agencies: number; users: number; share: number; perMo: string; perUser: number; delta: number }[];
  c: Colors; periodLabel: string;
}) {
  const [focused, setFocused] = useState<typeof rows[number] | null>(null);
  const [cmp, setCmp] = useState<CmpState>({ mode: "off" });
  const up = rows.filter(r => r.delta > 0.5).length;
  const down = rows.filter(r => r.delta < -0.5).length;
  const biggest = [...rows].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  const displayRows = rows.map(r => {
    const factor = cmpFactor(cmp, r.delta, hash(r.name));
    const altVal = cmp.mode === "off" ? r.agencies : r.agencies * factor;
    const altDelta = cmp.mode === "off" ? r.delta : ((r.agencies - altVal) / Math.max(0.01, altVal)) * 100;
    return { ...r, altVal: Math.round(altVal), altDelta };
  });
  const cols = "minmax(10rem,12rem) minmax(13rem,1fr) 6rem 3.5rem 3.5rem 4.5rem";
  return (
    <div className="space-y-4">
      <div className="rounded-xl px-4 py-3 text-[13px]" style={{ background: c.track, border: `1px solid ${c.line}`, color: c.text }}>
        <span style={{ color: c.text, fontWeight: 500 }}>{up} up</span>
        <span style={{ color: c.faint }}> · </span>
        <span style={{ color: c.text, fontWeight: 500 }}>{down} down</span>
        <span style={{ color: c.faint }}> · Biggest mover </span>
        <span style={{ color: c.heading, fontWeight: 600 }}>{biggest.name}</span>
        <span style={{ color: biggest.delta >= 0 ? c.up : c.down, fontWeight: 600 }}> {biggest.delta >= 0 ? "+" : ""}{biggest.delta.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <ComparePicker cmp={cmp} setCmp={setCmp} c={c} />
        <span className="text-[11.5px]" style={{ color: c.faint }}>Click any row for the feature detail</span>
      </div>
      <div className="rounded-xl" style={{ background: c.card, border: `1px solid ${c.line}`, overflowX: "auto" }}>
        <div className="grid items-center gap-3 px-4 py-2.5 text-[11px] uppercase font-semibold" style={{ gridTemplateColumns: cols, color: c.faint, letterSpacing: "0.04em", background: c.track, borderBottom: `1px solid ${c.line}` }}>
          <span>Feature</span>
          <span>Adoption</span>
          <span>Trend (30d)</span>
          <span className="text-right">Users</span>
          <span className="text-right">/ mo</span>
          <span className="text-right">vs prev</span>
        </div>
        {displayRows.map(x => {
          const trend = x.altDelta > 1 ? "up" : x.altDelta < -1 ? "down" : "neutral";
          const series = featureSeries(x.name, Math.max(2, x.agencies / 30), 30, x.delta / 100);
          const altLabel = `${x.altVal} · ${pct((x.altVal / Math.max(1, rows[0].agencies)) * 100)}`;
          const expanded = focused?.name === x.name;
          return (
            <div key={x.name} style={{ borderBottom: `1px solid ${c.line}` }}>
              <button type="button" onClick={() => setFocused(expanded ? null : x)} aria-expanded={expanded}
                className="w-full grid items-center gap-3 px-4 py-2.5 text-left text-[13px] cursor-pointer"
                style={{ gridTemplateColumns: cols, color: c.text, background: "transparent" }}
                onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                <span className="truncate font-medium flex items-center gap-1.5" style={{ color: c.heading }} title={x.name}>
                  <ChevronDown className="w-3 h-3 flex-shrink-0 transition-transform" style={{ color: c.faint, transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }} />
                  {x.name}
                </span>
                <span className="flex items-center gap-2 min-w-0">
                  <span className="h-2 rounded flex-1 min-w-[40px]" style={{ background: c.track }}>
                    <span className="block h-full rounded" style={{ width: `${Math.max(2, (x.altVal / Math.max(1, rows[0].agencies)) * 100)}%`, background: c.razz }} />
                  </span>
                  <span className="text-[12px] tabular-nums whitespace-nowrap flex-shrink-0" style={{ color: c.muted, minWidth: 54, textAlign: "right" }}>{altLabel}</span>
                </span>
                <span><MiniSparkline values={series} c={c} trend={trend} /></span>
                <span className="text-right tabular-nums" style={{ color: c.text }}>{n(x.users)}</span>
                <span className="text-right tabular-nums" style={{ color: c.muted }}>{x.perMo}</span>
                <span className="text-right text-[12.5px] font-semibold tabular-nums flex items-center justify-end gap-0.5" style={{ color: x.altDelta >= 0 ? c.up : c.down }}>
                  {x.altDelta >= 0 ? <ArrowUp className="w-3 h-3" strokeWidth={2.5} /> : <ArrowDown className="w-3 h-3" strokeWidth={2.5} />}
                  {Math.abs(x.altDelta).toFixed(1)}%
                </span>
              </button>
              {expanded && (
                <div className="ml-6 pl-4 py-4 pr-4" style={{ borderLeft: `2px solid ${c.razz}` }}>
                  <FeatureFocus row={x} waves={WAVES} agencies={AGENCIES} c={c} periodLabel={periodLabel} onBack={() => setFocused(null)} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Generic ranked-list drill-down table. Each row shows: name, bar+value, mini
// sparkline, delta chip, and an optional extra numeric column. Rows are clickable
// and open the caller-supplied focus view. Also shows an insight band and a
// "rank by Current / Previous period / Last year" toggle.
function RankedDetail<T extends { name: string; value: number; delta: number; extra?: number | string }>({
  rows, c, periodLabel, valueHeader, valueFmt = n, extraHeader, upLabel = "up", downLabel = "down", unitSingular = "item", renderFocus,
}: {
  rows: T[]; c: Colors; periodLabel: string;
  valueHeader: string; valueFmt?: (v: number) => string;
  extraHeader?: string;
  upLabel?: string; downLabel?: string; unitSingular?: string;
  renderFocus: (row: T) => ReactNode;
}) {
  const [focused, setFocused] = useState<T | null>(null);
  const [cmp, setCmp] = useState<CmpState>({ mode: "off" });
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver(entries => { for (const e of entries) setCompact(e.contentRect.width < 560); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const up = rows.filter(r => r.delta > 0.5).length;
  const down = rows.filter(r => r.delta < -0.5).length;
  const biggest = [...rows].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  const topVal = Math.max(...rows.map(r => r.value), 1);
  const displayRows = rows.map(r => {
    const factor = cmpFactor(cmp, r.delta, hash(r.name));
    const altVal = cmp.mode === "off" ? r.value : r.value * factor;
    const altDelta = cmp.mode === "off" ? r.delta : ((r.value - altVal) / Math.max(0.01, altVal)) * 100;
    return { ...r, altVal, altDelta };
  });
  const cols = compact
    ? "minmax(0,1fr) 5rem 4.5rem"
    : extraHeader
      ? "minmax(10rem,12rem) minmax(13rem,1fr) 6rem 4rem 4.5rem"
      : "minmax(10rem,12rem) minmax(13rem,1fr) 6rem 4.5rem";
  return (
    <div ref={wrapRef} className="space-y-4">
      <div className="rounded-xl px-4 py-3 text-[13px]" style={{ background: c.track, border: `1px solid ${c.line}`, color: c.text }}>
        <span style={{ color: c.text, fontWeight: 500 }}>{up} up</span>
        <span style={{ color: c.faint }}> · </span>
        <span style={{ color: c.text, fontWeight: 500 }}>{down} down</span>
        <span style={{ color: c.faint }}> · Biggest mover </span>
        <span style={{ color: c.heading, fontWeight: 600 }}>{biggest.name}</span>
        <span style={{ color: biggest.delta >= 0 ? c.up : c.down, fontWeight: 600 }}> {biggest.delta >= 0 ? "+" : ""}{biggest.delta.toFixed(1)}%</span>
      </div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <ComparePicker cmp={cmp} setCmp={setCmp} c={c} />
        <span className="text-[11.5px]" style={{ color: c.faint }}>Click any row for the {unitSingular} detail</span>
      </div>
      <div className="rounded-xl" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="grid items-center gap-3 px-4 py-2.5 text-[11px] uppercase font-semibold" style={{ gridTemplateColumns: cols, color: c.faint, letterSpacing: "0.04em", background: c.track, borderBottom: `1px solid ${c.line}` }}>
          <span>Name</span>
          {!compact && <span>{valueHeader}</span>}
          <span className={compact ? "" : ""}>Trend</span>
          {!compact && extraHeader && <span className="text-right">{extraHeader}</span>}
          <span className="text-right">{cmp.mode === "off" ? "vs prev" : "vs cmp"}</span>
        </div>
        {displayRows.map(x => {
          const trend = x.altDelta > 1 ? "up" : x.altDelta < -1 ? "down" : "neutral";
          const series = featureSeries(x.name, Math.max(2, x.value / 30), 30, x.delta / 100);
          const pctShare = (x.altVal / topVal) * 100;
          const expanded = focused?.name === x.name;
          return (
            <div key={x.name} style={{ borderBottom: `1px solid ${c.line}` }}>
              <button type="button" onClick={() => setFocused(expanded ? null : x)} aria-expanded={expanded}
                className="w-full grid items-center gap-3 px-4 py-2.5 text-left text-[13px] cursor-pointer"
                style={{ gridTemplateColumns: cols, color: c.text, background: "transparent" }}
                onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                <span className="min-w-0 flex flex-col gap-0.5">
                  <span className="truncate font-medium flex items-center gap-1.5" style={{ color: c.heading }} title={x.name}>
                    <ChevronDown className="w-3 h-3 flex-shrink-0 transition-transform" style={{ color: c.faint, transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }} />
                    {x.name}
                  </span>
                  {compact && (
                    <span className="flex items-center gap-2 min-w-0 pl-4">
                      <span className="h-1.5 rounded flex-1 min-w-[40px]" style={{ background: c.track }}>
                        <span className="block h-full rounded" style={{ width: `${Math.max(2, pctShare)}%`, background: c.razz }} />
                      </span>
                      <span className="text-[11.5px] tabular-nums whitespace-nowrap flex-shrink-0" style={{ color: c.muted }}>{valueFmt(x.altVal)}{extraHeader && typeof x.extra !== "undefined" ? ` · ${x.extra} ${(extraHeader || "").toLowerCase()}` : ""}</span>
                    </span>
                  )}
                </span>
                {!compact && (
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="h-2 rounded flex-1 min-w-[40px]" style={{ background: c.track }}>
                      <span className="block h-full rounded" style={{ width: `${Math.max(2, pctShare)}%`, background: c.razz }} />
                    </span>
                    <span className="text-[12px] tabular-nums whitespace-nowrap flex-shrink-0" style={{ color: c.muted, minWidth: 54, textAlign: "right" }}>{valueFmt(x.altVal)}</span>
                  </span>
                )}
                <span><MiniSparkline values={series} c={c} trend={trend} width={compact ? 70 : 100} /></span>
                {!compact && extraHeader && <span className="text-right tabular-nums" style={{ color: c.text }}>{x.extra ?? "—"}</span>}
                <span className="text-right text-[12.5px] font-semibold tabular-nums flex items-center justify-end gap-0.5" style={{ color: x.altDelta >= 0 ? c.up : c.down }}>
                  {x.altDelta >= 0 ? <ArrowUp className="w-3 h-3" strokeWidth={2.5} /> : <ArrowDown className="w-3 h-3" strokeWidth={2.5} />}
                  {Math.abs(x.altDelta).toFixed(1)}%
                </span>
              </button>
              {expanded && (
                <div className="ml-6 pl-4 py-4 pr-4" style={{ borderLeft: `2px solid ${c.razz}` }}>
                  {renderFocus(x)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Focus view for a single line of business (opened from Written premium drill-down).
function LobFocus({ row, totalPremium, agencies, c, periodLabel }: {
  row: { name: string; value: number; delta: number };
  totalPremium: number; agencies: typeof AGENCIES; c: Colors; periodLabel: string;
}) {
  const series = featureSeries(row.name, Math.max(2, row.value / 30 / 1000), 30, row.delta / 100).map((v, i) => ({ l: `Day ${i + 1}`, v: v * 1000 }));
  const h0 = hash(row.name);
  const topAgencies = [...agencies]
    .map((a, i) => ({ a, score: (((h0 + i * 2654435761) >>> 0) / 0xffffffff) * (a.users + 1) }))
    .sort((x, y) => y.score - x.score).slice(0, 6)
    .map(({ a }, i) => ({ name: a.name, contact: a.contact, premium: Math.round(row.value * (0.12 + ((h0 + i) % 6) * 0.015)) }));
  const avgPolicy = Math.round(row.value / Math.max(1, Math.round(row.value / 12000)));
  const policyCount = Math.round(row.value / avgPolicy);
  const TrendArrow = row.delta >= 0 ? ArrowUp : ArrowDown;
  const [agFocusName, setAgFocusName] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.08em" }}>Line of business</div>
        <h3 className="text-[22px] font-bold mt-1" style={{ color: c.heading }}>{row.name}</h3>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Premium</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{prem(row.value)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{pct((row.value / Math.max(1, totalPremium)) * 100)} of book</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Policies</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(policyCount)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>bound this range</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Avg premium</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{prem(avgPolicy)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>per policy</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>vs previous</div>
          <div className="flex items-center gap-1 text-[22px] font-bold mt-1 tabular-nums" style={{ color: row.delta >= 0 ? c.up : c.down }}>
            <TrendArrow className="w-5 h-5" strokeWidth={2.5} />{Math.abs(row.delta).toFixed(1)}%
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>vs. prior period</div>
        </div>
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Bound premium</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
        </div>
        <Sparkline points={series} c={c} fmt={prem} height={130} />
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <h4 className="text-[15px] font-bold mb-4" style={{ color: c.heading }}>Top agencies writing {row.name}</h4>
        <div className="space-y-1">
          {topAgencies.map(a => {
            const full = agencies.find(x => x.name === a.name);
            const expanded = agFocusName === a.name;
            return (
              <div key={a.name}>
                <button type="button" disabled={!full} onClick={() => setAgFocusName(expanded ? null : a.name)}
                  aria-expanded={expanded}
                  className="w-full flex items-center justify-between gap-3 px-2 py-2 -mx-2 rounded-md text-left cursor-pointer"
                  style={{ background: "transparent" }}
                  onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  <div className="flex items-center gap-2 min-w-0">
                    <ChevronDown className="w-3.5 h-3.5 flex-shrink-0 transition-transform" style={{ color: c.faint, transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }} />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium truncate" style={{ color: c.heading }}>{a.name}</div>
                      <div className="text-[11.5px]" style={{ color: c.faint }}>{a.contact}</div>
                    </div>
                  </div>
                  <div className="text-[13px] font-semibold tabular-nums whitespace-nowrap" style={{ color: c.razz }}>{prem(a.premium)}</div>
                </button>
                {expanded && full && (
                  <AgencyInlinePanel agency={full} contextName={row.name} usageLabel="Premium" usageValue={prem(a.premium)} c={c} periodLabel={periodLabel} onClose={() => setAgFocusName(null)} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Focus view for a single ProSuite tool.
function ToolFocus({ row, c, periodLabel }: {
  row: { name: string; value: number; delta: number; extra?: number | string };
  c: Colors; periodLabel: string;
}) {
  const series = featureSeries(row.name, Math.max(2, row.value / 6), 30, row.delta / 100).map((v, i) => ({ l: `Day ${i + 1}`, v }));
  const h0 = hash(row.name);
  const topAgencies = [...AGENCIES]
    .map((a, i) => ({ a, score: (((h0 + i * 2654435761) >>> 0) / 0xffffffff) * (a.users + 1) }))
    .sort((x, y) => y.score - x.score).slice(0, 6)
    .map(({ a }, i) => ({ name: a.name, contact: a.contact, sessions: Math.max(1, Math.round(row.value / 3 * (0.6 + ((h0 + i) % 5) * 0.2))) }));
  const activeUsers = typeof row.extra === "number" ? row.extra : parseInt(String(row.extra || "0"));
  const TrendArrow = row.delta >= 0 ? ArrowUp : ArrowDown;
  const [agFocusName, setAgFocusName] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div>
        <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.08em" }}>ProSuite tool</div>
        <h3 className="text-[22px] font-bold mt-1" style={{ color: c.heading }}>{row.name}</h3>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Agencies</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(row.value)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>have it enabled</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Active users</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(activeUsers)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>this {periodLabel}</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Active rate</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{pct((activeUsers / Math.max(1, row.value * 3)) * 100)}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>of enabled users</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>vs previous</div>
          <div className="flex items-center gap-1 text-[22px] font-bold mt-1 tabular-nums" style={{ color: row.delta >= 0 ? c.up : c.down }}>
            <TrendArrow className="w-5 h-5" strokeWidth={2.5} />{Math.abs(row.delta).toFixed(1)}%
          </div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>vs. prior period</div>
        </div>
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Daily sessions</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
        </div>
        <Sparkline points={series} c={c} height={130} />
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <h4 className="text-[15px] font-bold mb-4" style={{ color: c.heading }}>Top agencies using {row.name}</h4>
        <div className="space-y-1">
          {topAgencies.map(a => {
            const full = AGENCIES.find(x => x.name === a.name);
            const expanded = agFocusName === a.name;
            return (
              <div key={a.name}>
                <button type="button" disabled={!full} onClick={() => setAgFocusName(expanded ? null : a.name)}
                  aria-expanded={expanded}
                  className="w-full flex items-center justify-between gap-3 px-2 py-2 -mx-2 rounded-md text-left cursor-pointer"
                  style={{ background: "transparent" }}
                  onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  <div className="flex items-center gap-2 min-w-0">
                    <ChevronDown className="w-3.5 h-3.5 flex-shrink-0 transition-transform" style={{ color: c.faint, transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }} />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium truncate" style={{ color: c.heading }}>{a.name}</div>
                      <div className="text-[11.5px]" style={{ color: c.faint }}>{a.contact}</div>
                    </div>
                  </div>
                  <div className="text-[13px] font-semibold tabular-nums whitespace-nowrap" style={{ color: c.razz }}>{a.sessions} sessions / mo</div>
                </button>
                {expanded && full && (
                  <AgencyInlinePanel agency={full} contextName={row.name} usageLabel="Sessions / mo" usageValue={a.sessions} c={c} periodLabel={periodLabel} onClose={() => setAgFocusName(null)} />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Quote funnel drill-down: per-stage drop-off + bound-rate trend + insight band.
// Shows absolute counts, step-over-step conversion, drop-count, and highlights
// the worst stage.
function QuoteFunnelDetail({ steps, c, periodLabel, bindRate }: { steps: number[]; c: Colors; periodLabel: string; bindRate: string }) {
  const rows = FUNNEL_STEPS.map((name, i) => {
    const prev = i > 0 ? steps[i - 1] : steps[0];
    const conv = i === 0 ? 1 : (prev > 0 ? steps[i] / prev : 0);
    const drop = i === 0 ? 0 : Math.max(0, prev - steps[i]);
    return { name, count: steps[i], conv, drop };
  });
  const worst = [...rows.slice(1)].sort((a, b) => a.conv - b.conv)[0];
  const trend = featureSeries("quote-bind-rate", 7.8, 30, 0.08).map((v, i) => ({ l: `Day ${i + 1}`, v }));
  return (
    <div className="space-y-5">
      <div className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: c.track, border: `1px solid ${c.line}` }}>
        <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: c.down }} strokeWidth={2.25} />
        <div className="text-[13px]" style={{ color: c.text }}>
          <span style={{ color: c.heading, fontWeight: 600 }}>Biggest drop-off: </span>
          {rows.find(r => r.name === worst.name && rows.indexOf(r) > 0)
            ? <>{FUNNEL_STEPS[rows.findIndex(r => r.name === worst.name) - 1]} → {worst.name.toLowerCase()}</>
            : worst.name}
          <span style={{ color: c.faint }}>. Only </span>
          <span style={{ color: c.down, fontWeight: 600 }}>{pct(worst.conv * 100)}</span>
          <span style={{ color: c.faint }}> continue. </span>
          <span style={{ color: c.muted }}>Fix this stage first.</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>View to bind</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{bindRate}%</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>end-to-end conversion</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Bound</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(steps[4])}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>of {n(steps[0])} views</div>
        </div>
        <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint }}>Drop volume</div>
          <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{n(rows.reduce((a, b) => a + b.drop, 0))}</div>
          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>lost across stages</div>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="grid items-center gap-3 px-4 py-2.5 text-[11px] uppercase font-semibold" style={{ gridTemplateColumns: "minmax(9rem,12rem) minmax(0,1fr) 5rem 5rem 5rem", color: c.faint, letterSpacing: "0.04em", background: c.track, borderBottom: `1px solid ${c.line}` }}>
          <span>Stage</span>
          <span>Volume</span>
          <span className="text-right">Count</span>
          <span className="text-right">Conv.</span>
          <span className="text-right">Dropped</span>
        </div>
        {rows.map((r, i) => {
          const isWorst = i > 0 && r === worst;
          return (
            <div key={r.name} className="grid items-center gap-3 px-4 py-2.5 text-[13px]" style={{ gridTemplateColumns: "minmax(9rem,12rem) minmax(0,1fr) 5rem 5rem 5rem", borderBottom: `1px solid ${c.line}`, color: c.text, background: isWorst ? "rgba(220,38,38,0.05)" : "transparent" }}>
              <span className="truncate font-medium flex items-center gap-2" style={{ color: c.heading }}>
                {isWorst && <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.down }} />}
                <span className="flex flex-col min-w-0">
                  <span className="truncate">{r.name}</span>
                  {isWorst && <span className="text-[11px] font-normal" style={{ color: c.down }}>worst drop-off — fix first</span>}
                </span>
              </span>
              <span className="flex items-center gap-2 min-w-0">
                <span className="h-2 rounded flex-1" style={{ background: c.track }}>
                  <span className="block h-full rounded" style={{ width: `${Math.max(2, (r.count / Math.max(1, steps[0])) * 100)}%`, background: c.razz }} />
                </span>
              </span>
              <span className="text-right tabular-nums" style={{ color: c.heading, fontWeight: 500 }}>{n(r.count)}</span>
              <span className="text-right tabular-nums" style={{ color: i === 0 ? c.faint : (r.conv < 0.5 ? c.down : c.muted) }}>{i === 0 ? "start" : pct(r.conv * 100)}</span>
              <span className="text-right tabular-nums" style={{ color: r.drop > 0 ? c.down : c.faint }}>{i === 0 ? "—" : n(r.drop)}</span>
            </div>
          );
        })}
      </div>
      <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-baseline justify-between gap-3 mb-5">
          <h4 className="text-[15px] font-bold" style={{ color: c.heading }}>Bind rate trend</h4>
          <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
        </div>
        <Sparkline points={trend} c={c} fmt={v => `${v.toFixed(1)}%`} height={130} />
      </div>
    </div>
  );
}

// Drilldown drawer — slides in from the right with a backdrop. Shows the
// metric's current value, change vs. the prior period, and a breakdown chart
// supplied by the tile. Esc or backdrop click closes it.
function TileDetail({ tile, periodLabel, prevLabel, scopeLabel, rangeId, c, onClose, siblingTiles, tabName }: { tile: Tile; periodLabel: string; prevLabel: string; scopeLabel: string; rangeId: string; c: Colors; onClose: () => void; siblingTiles?: Tile[]; tabName?: string }) {
  // Local state so a tile with a `group` can swap between its segments
  // (e.g. the three Platform-mix bars) in-place, instead of forcing the user
  // to close the dialog and click a different segment. The pill bar only
  // renders when the current tile has siblings in its group.
  const [current, setCurrent] = useState<Tile>(tile);
  useEffect(() => { setCurrent(tile); }, [tile]);
  const groupOptions = current.group?.options ?? [];
  const inGroup = groupOptions.length > 1;
  const [compareMode, setCompareMode] = useState<"off" | "prev" | "year">("off");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDocClick = (e: globalThis.MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) setExportMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [exportMenuOpen]);
  const v = current.v;
  const d = v ? delta(v) : 0;
  const good = current.lowerIsBetter ? d <= 0 : d >= 0;
  const Arrow = d >= 0 ? ArrowUp : ArrowDown;
  const fmt = current.fmt ?? n;
  const bigValue = current.text ?? (v ? fmt(v[0]) : "—");
  // Compare-mode derived values (only when current.compare is provided).
  const cmp = current.compare;
  const cmpFmt = cmp?.fmt ?? n;
  const cmpGhost = cmp && compareMode === "prev" ? cmp.prev : cmp && compareMode === "year" ? cmp.lastYear : undefined;
  const cmpGhostLabel = compareMode === "prev" ? "Previous period" : compareMode === "year" ? "Same period last year" : "";
  const sum = (xs?: SeriesPoint[]) => xs ? xs.reduce((a, b) => a + b.v, 0) : 0;
  const curSum = cmp ? sum(cmp.current) : 0;
  const cmpSum = sum(cmpGhost);
  const cmpDelta = cmpSum > 0 ? ((curSum - cmpSum) / cmpSum) * 100 : 0;
  const cmpGood = current.lowerIsBetter ? cmpDelta <= 0 : cmpDelta >= 0;
  const CmpArrow = cmpDelta >= 0 ? ArrowUp : ArrowDown;
  return (
    <div role="dialog" aria-modal="true" aria-label={current.label}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: "rgba(10,12,24,0.45)" }} onClick={onClose}>
      <div
        className="w-full max-w-[860px] flex flex-col rounded-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ background: c.card, maxHeight: "88vh", border: `1px solid ${c.line}`, boxShadow: "0 24px 80px rgba(0,0,0,0.28)" }}>
        <div className="flex items-start justify-between gap-3 px-6 py-5 flex-shrink-0">
          <div className="min-w-0">
            <div className="text-[12px] uppercase font-semibold" style={{ color: c.razz, letterSpacing: "0.08em" }}>Metric</div>
            <h3 className="text-[20px] font-bold mt-1" style={{ color: c.heading }}>{current.label}</h3>
            {current.detailNote && <div className="text-[13px] mt-1" style={{ color: c.faint }}>{current.detailNote}</div>}
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Export: three format options (CSV / Excel / PDF). Each bundle
                contains the outer tab context (all sibling tiles with their
                current/previous values) PLUS the drill-down's own summary
                rows PLUS, when the tile provides exportAllRows, the full
                underlying row-level dataset. So one click gets the user
                everything that's on screen, in their preferred format. */}
            <div className="relative" ref={exportMenuRef}>
              {(() => {
                const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
                const esc = (val: string) => /[",\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val;
                const escHtml = (val: string) => val.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
                const detailRows = (): string[][] => current.exportRows
                  ? current.exportRows()
                  : v
                    ? [["Metric", `Current (${periodLabel})`, `Previous (${prevLabel})`, "Change %"], [current.label, fmt(v[0]), fmt(v[1]), v[1] > 0 ? `${d >= 0 ? "+" : ""}${d.toFixed(1)}%` : "—"]]
                    : [["Metric", "Value"], [current.label, bigValue]];
                // Sibling tiles → an at-a-glance summary of what else is on
                // this tab, so the export reads as a page snapshot rather
                // than a single-metric dump.
                const tileSummary = (): string[][] => {
                  const header = ["Metric", `Current (${periodLabel})`, `Previous (${prevLabel})`, "Change %"];
                  const rows = (siblingTiles ?? [tile]).map(t => {
                    const tv = t.v;
                    const tfmt = t.fmt ?? n;
                    if (!tv) return [t.label, t.text ?? "—", "—", "—"];
                    const td = tv[1] > 0 ? ((tv[0] - tv[1]) / tv[1]) * 100 : 0;
                    return [t.label, tfmt(tv[0]), tfmt(tv[1]), tv[1] > 0 ? `${td >= 0 ? "+" : ""}${td.toFixed(1)}%` : "—"];
                  });
                  return [header, ...rows];
                };
                // Section-labeled blocks the format writers compose.
                const sections = (): { title: string; rows: string[][] }[] => {
                  const out: { title: string; rows: string[][] }[] = [];
                  out.push({ title: `${tabName ?? "Report"} — ${scopeLabel} — ${periodLabel}`, rows: tileSummary() });
                  out.push({ title: `${current.label} — current view`, rows: detailRows() });
                  if (current.exportAllRows) out.push({ title: current.exportAllLabel ?? "All underlying rows", rows: current.exportAllRows() });
                  return out;
                };
                const baseName = `${slug(scopeLabel)}_${slug(current.label)}_${rangeId}`;
                const trigger = (href: string, filename: string) => {
                  const a = document.createElement("a");
                  a.href = href; a.download = filename;
                  document.body.appendChild(a); a.click(); a.remove();
                };
                const downloadCSV = () => {
                  const body = sections().map(s => {
                    const header = `# ${s.title}`;
                    const rows = s.rows.map(r => r.map(esc).join(",")).join("\n");
                    return `${header}\n${rows}`;
                  }).join("\n\n");
                  const url = URL.createObjectURL(new Blob([`﻿${body}`], { type: "text/csv;charset=utf-8" }));
                  trigger(url, `${baseName}.csv`);
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                };
                const downloadXLS = () => {
                  // Excel opens HTML saved with .xls extension; this lets us
                  // emit real styled tables (headers, bold totals) without a
                  // heavy OOXML/xlsx runtime dependency.
                  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><style>table{border-collapse:collapse;margin-bottom:24px;}th,td{border:1px solid #d9d9d9;padding:6px 10px;font-family:Arial,sans-serif;font-size:12px;}th{background:#efefef;font-weight:bold;}h3{font-family:Arial,sans-serif;margin:16px 0 6px;}</style></head><body>` +
                    sections().map(s => `<h3>${escHtml(s.title)}</h3><table>${s.rows.map((r, i) => `<tr>${r.map(cell => i === 0 ? `<th>${escHtml(String(cell ?? ""))}</th>` : `<td>${escHtml(String(cell ?? ""))}</td>`).join("")}</tr>`).join("")}</table>`).join("") +
                    `</body></html>`;
                  const url = URL.createObjectURL(new Blob([html], { type: "application/vnd.ms-excel" }));
                  trigger(url, `${baseName}.xls`);
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                };
                const downloadPDF = () => {
                  // Delegate to the browser's print engine: pops a hidden
                  // window with a print-styled copy and calls print(). User
                  // picks "Save as PDF" from the system print dialog.
                  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(`${current.label} — ${scopeLabel}`)}</title><style>body{font-family:-apple-system,Arial,sans-serif;color:#1c2030;padding:32px;}h1{font-size:20px;margin:0 0 4px;}h2{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#a614c3;margin:0 0 20px;}h3{font-size:14px;margin:24px 0 8px;}table{border-collapse:collapse;width:100%;margin-bottom:16px;}th,td{border:1px solid #e2e4e8;padding:6px 10px;font-size:12px;text-align:left;}th{background:#f3f4f6;font-weight:600;}@media print{body{padding:0;}}</style></head><body>` +
                    `<h2>${escHtml(scopeLabel)} · ${escHtml(periodLabel)}</h2><h1>${escHtml(current.label)}</h1>` +
                    sections().map(s => `<h3>${escHtml(s.title)}</h3><table>${s.rows.map((r, i) => `<tr>${r.map(cell => i === 0 ? `<th>${escHtml(String(cell ?? ""))}</th>` : `<td>${escHtml(String(cell ?? ""))}</td>`).join("")}</tr>`).join("")}</table>`).join("") +
                    `<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500);};</script></body></html>`;
                  const w = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
                  if (w) { w.document.open(); w.document.write(html); w.document.close(); }
                  else {
                    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
                    trigger(url, `${baseName}.html`);
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }
                };
                // Match the outer Reports page Export dropdown exactly:
                // same labels, icons, subtitles, widths. The one difference
                // is the detail-scoped content (tab summary + this drill-down
                // + full rows), which we surface in a small header strip.
                const items: { label: string; sub: string; Icon: typeof TableIcon; onClick: () => void }[] = [
                  { label: "Export as CSV",   sub: "Raw data, universal format",   Icon: TableIcon,       onClick: downloadCSV },
                  { label: "Export as Excel", sub: "Styled tables, opens in Excel", Icon: FileSpreadsheet, onClick: downloadXLS },
                  { label: "Export as PDF",   sub: "Branded, print-ready",         Icon: FileText,        onClick: downloadPDF },
                ];
                return (
                  <>
                    <button type="button" onClick={() => setExportMenuOpen(o => !o)}
                      aria-haspopup="menu" aria-expanded={exportMenuOpen}
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium cursor-pointer" style={{ color: c.razz, background: "transparent", border: `1px solid ${c.line}` }}>
                      <Download className="w-3.5 h-3.5" strokeWidth={2.25} />
                      Export
                      <span className="text-[10px] ml-0.5" aria-hidden>▾</span>
                    </button>
                    {exportMenuOpen && (
                      <div role="menu" className="absolute right-0 top-full mt-1.5 rounded-lg overflow-hidden z-10"
                        style={{ width: 260, background: c.card, border: `1px solid ${c.line}`, boxShadow: "0 12px 32px rgba(0,0,0,0.18)" }}>
                        <div className="px-3.5 py-2 text-[11px] uppercase tracking-wide whitespace-nowrap" style={{ color: c.faint, background: c.track, borderBottom: `1px solid ${c.line}`, letterSpacing: "0.06em" }}>
                          Tab summary + this view{current.exportAllRows ? " + full rows" : ""}
                        </div>
                        {items.map((it) => (
                          <button key={it.label} type="button" role="menuitem"
                            onClick={() => { it.onClick(); setExportMenuOpen(false); }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left cursor-pointer transition-colors"
                            style={{ fontFamily: FONT, background: "transparent" }}
                            onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                            <it.Icon className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />
                            <span className="flex-1 min-w-0">
                              <span className="block text-[14px]" style={{ color: c.text, fontWeight: 500 }}>{it.label}</span>
                              <span className="block text-[12px] whitespace-nowrap" style={{ color: c.faint }}>{it.sub}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            <button type="button" onClick={onClose} aria-label="Close"
              className="rounded-lg p-1.5 cursor-pointer" style={{ color: c.faint, background: "transparent", border: `1px solid ${c.line}` }}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        {/* When the group tabs render, they carry their own 1px bottom
            border (with the active 2px bar sitting on top of it) and that
            serves as the header separator — skip the usual mx-6 divider. */}
        {!inGroup && <div className="mx-6" style={{ borderTop: `1px solid ${c.line}` }} />}

        {/* Group tabs — underline-active style. Lighter than a segmented
            container; the active option gets razz color + a 2px razz bar
            underneath + semibold weight. No outer background, so the dialog
            surface stays visually calm. The group name is dropped on purpose
            (the user clicked into this drill-down and already knows what
            chart they came from). */}
        {inGroup && (
          <div className="px-6 flex-shrink-0 flex items-center gap-5 overflow-x-auto" style={{ borderBottom: `1px solid ${c.line}`, marginTop: -1 }}>
            {groupOptions.map((o) => {
              const active = o.label === current.label;
              return (
                <button key={o.label} type="button" role="tab" aria-selected={active}
                  onClick={() => !active && setCurrent(o)}
                  className="relative py-2.5 text-[13.5px] cursor-pointer whitespace-nowrap transition-colors flex-shrink-0"
                  style={{
                    fontFamily: FONT,
                    fontWeight: active ? 700 : 500,
                    color: active ? c.razz : c.muted,
                    background: "transparent",
                    border: 0,
                  }}
                  onMouseEnter={e => { if (!active) e.currentTarget.style.color = c.text; }}
                  onMouseLeave={e => { if (!active) e.currentTarget.style.color = c.muted; }}>
                  {o.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-px h-[2px] rounded-full" style={{ background: c.razz }} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-6 space-y-6">
            {/* Auto-injected analysis banner — looks up (tab, label) or just
                label in DRILLDOWN_INSIGHTS, so every drill-down answers "so
                what?" without touching each tile.detail definition. Skipped
                when the detail is already an AnalyticsBreakdown (which
                renders its own banner at the top). */}
            {(() => {
              const key = `${tabName ?? ""}:${current.label}`;
              const ins = DRILLDOWN_INSIGHTS[key] ?? DRILLDOWN_INSIGHTS[current.label];
              return ins ? <InsightBanner insight={ins} c={c} /> : null;
            })()}

            {/* Headline value — only when this is a real KPI (has v).
                For summary tiles (count/text only), skip it: the header
                already carries title + insight, and the detail is the content. */}
            {v && (
              <div>
                <div className="text-[44px] font-bold leading-none tracking-tight" style={{ color: c.heading }}>{bigValue}</div>
                <div className="text-[13.5px] mt-2" style={{ color: c.faint }}>{current.sub ?? `in ${periodLabel}`}</div>
                {v[1] > 0 && (
                  <div className="flex items-center gap-1.5 text-[13.5px] font-medium mt-3" style={{ color: good ? c.up : c.down }}>
                    <Arrow className="w-4 h-4" strokeWidth={2.5} />{Math.abs(d).toFixed(1)}% vs. {prevLabel}
                  </div>
                )}
              </div>
            )}

            {/* Trend chart card (compare-enabled tile) */}
            {cmp ? (
              <div className="rounded-xl px-5 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                <div className="flex items-baseline justify-between gap-3 mb-5">
                  <h3 className="text-[15px] font-bold" style={{ color: c.heading }}>{current.label}</h3>
                  <span className="text-[12.5px]" style={{ color: c.faint }}>{periodLabel}</span>
                </div>
                <Sparkline points={cmp.current} c={c} fmt={cmpFmt} ghost={cmpGhost} height={140} />
                <div className="flex items-center gap-5 mt-5 text-[12px]" style={{ color: c.muted }}>
                  <span className="flex items-center gap-2"><span style={{ width: 16, height: 2.5, background: c.razz, borderRadius: 2 }} />Current</span>
                  {compareMode !== "off" && (
                    <span className="flex items-center gap-2"><span style={{ width: 16, height: 0, borderTop: `2px dashed ${c.muted}` }} />{cmpGhostLabel}</span>
                  )}
                </div>
              </div>
            ) : (current.detail ?? (
              <div className="text-[13.5px] rounded-xl px-4 py-3" style={{ color: c.faint, background: c.track, border: `1px solid ${c.line}` }}>
                No breakdown available for this metric yet.
              </div>
            ))}

            {/* Compare section */}
            {cmp && (
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h4 className="text-[13px] font-semibold uppercase" style={{ color: c.faint, letterSpacing: "0.06em" }}>Compare</h4>
                </div>
                <div className="flex gap-1 p-1 rounded-lg" role="tablist" style={{ background: c.track, border: `1px solid ${c.line}` }}>
                  {([
                    ["off", "Off", false],
                    ["prev", "Previous period", !cmp.prev],
                    ["year", "Last year", !cmp.lastYear],
                  ] as const).map(([k, l, disabled]) => {
                    const on = compareMode === k;
                    return (
                      <button key={k} type="button" disabled={disabled} onClick={() => setCompareMode(k)}
                        className="flex-1 text-[13px] py-1.5 px-2 rounded-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                        style={{ color: on ? c.razz : c.muted, background: on ? c.card : "transparent", fontWeight: on ? 600 : 500, border: on ? `1px solid ${c.line}` : "1px solid transparent" }}>
                        {l}
                      </button>
                    );
                  })}
                </div>
                {compareMode !== "off" && cmpGhost && cmpSum > 0 && (
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                      <div className="text-[11.5px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>Current</div>
                      <div className="text-[22px] font-bold mt-1" style={{ color: c.heading }}>{cmpFmt(curSum)}</div>
                      <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{periodLabel}</div>
                    </div>
                    <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                      <div className="text-[11.5px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>{compareMode === "prev" ? "Previous" : "Last year"}</div>
                      <div className="text-[22px] font-bold mt-1" style={{ color: c.muted }}>{cmpFmt(cmpSum)}</div>
                      <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{cmpGhostLabel.toLowerCase()}</div>
                    </div>
                    <div className="rounded-lg px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                      <div className="text-[11.5px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.04em" }}>Change</div>
                      <div className="flex items-center gap-1 text-[22px] font-bold mt-1" style={{ color: cmpGood ? c.up : c.down }}>
                        <CmpArrow className="w-5 h-5" strokeWidth={2.5} />{Math.abs(cmpDelta).toFixed(1)}%
                      </div>
                      <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{cmpGood ? "better" : "worse"}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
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
            <span className="h-3 rounded" style={{ background: c.track }} title={`${s.name}: ${fmt(s.value)}`}>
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

// Interactive donut sized for a long list of slices (e.g. the 15 marketplace
// LOBs). Hovering a slice pops it outward and swaps the centre label to that
// slice's name / value / share; the legend highlights in sync. The palette
// walks a razz → razz-light gradient ordered by slice rank so the biggest
// slice is always the deepest brand purple.
function LobDonut({ items, c, fmt, size = 220, onPick, onPickTotal, legendCols = 1, shortFor, unit = "items", hideLegend = false }: { items: Item[]; c: Colors; fmt?: (v: number) => string; size?: number; onPick?: (item: Item) => void; onPickTotal?: () => void; legendCols?: 1 | 2; shortFor?: (name: string) => string; unit?: string; hideLegend?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  // Rank-sorted palette: deep razz (#5C2ED4) → razz pink (#A614C3) → light
  // razz (#E7B6F0), with grey for a trailing bucket if any.
  const stops: [number, number, number][] = [
    [92, 46, 212],   // #5C2ED4
    [142, 32, 204],
    [166, 20, 195], // #A614C3
    [193, 63, 214],
    [211, 107, 234], // #D36BEA
    [231, 182, 240], // #E7B6F0
    [240, 211, 245],
  ];
  const palette = items.map((_, i) => {
    const t = items.length <= 1 ? 0 : i / (items.length - 1);
    const pos = t * (stops.length - 1);
    const lo = Math.floor(pos), hi = Math.min(stops.length - 1, lo + 1);
    const frac = pos - lo;
    const mix = (a: number, b: number) => Math.round(a + (b - a) * frac);
    const [r, g, b] = [mix(stops[lo][0], stops[hi][0]), mix(stops[lo][1], stops[hi][1]), mix(stops[lo][2], stops[hi][2])];
    return `rgb(${r},${g},${b})`;
  });
  const cx = size / 2, cy = size / 2;
  const rOut = size * 0.47, rIn = size * 0.29, pop = 6;
  const point = (a: number, r: number, dx = 0, dy = 0) => [cx + dx + r * Math.cos(a), cy + dy + r * Math.sin(a)] as const;
  let acc = 0;
  const arcs = items.map((it, i) => {
    const a0 = (acc / total) * 2 * Math.PI - Math.PI / 2;
    acc += it.value;
    const a1 = (acc / total) * 2 * Math.PI - Math.PI / 2;
    const am = (a0 + a1) / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const dx = hover === i ? Math.cos(am) * pop : 0;
    const dy = hover === i ? Math.sin(am) * pop : 0;
    const [x1, y1] = point(a0, rOut, dx, dy);
    const [x2, y2] = point(a1, rOut, dx, dy);
    const [x3, y3] = point(a1, rIn, dx, dy);
    const [x4, y4] = point(a0, rIn, dx, dy);
    return { d: `M ${x1} ${y1} A ${rOut} ${rOut} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 ${large} 0 ${x4} ${y4} Z`, share: it.value / total };
  });
  const focus = hover !== null ? { it: items[hover], share: arcs[hover].share } : null;
  return (
    <div className={`flex items-center justify-center gap-8 ${legendCols === 2 ? "" : "flex-wrap gap-12"}`}>
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} onMouseLeave={() => setHover(null)}>
          {arcs.map(({ d }, i) => (
            <path
              key={i}
              d={d}
              fill={palette[i]}
              onMouseEnter={() => setHover(i)}
              onClick={() => onPick?.(items[i])}
              style={{ cursor: onPick ? "pointer" : "default", transition: "d 120ms ease-out", stroke: c.card, strokeWidth: 1 }}
            />
          ))}
        </svg>
        {/* Center overlay: when onPickTotal is set the center is a persistent
            clickable button sized to the donut hole so it's always reachable
            regardless of which slice is currently hovered (previously the
            focus branch replaced the button when any slice was hovered, which
            meant the center was never clickable during natural mouse paths).
            Hover state just swaps the label text inside the button. */}
        {onPickTotal ? (
          // The whole hole is clickable so the center is always reachable
          // even when a slice is under the cursor, but only the "View all"
          // caption shows a hover affordance (solid underline + darker razz)
          // — a full-circle tint felt too heavy on top of the donut.
          <button
            type="button"
            onClick={onPickTotal}
            onMouseEnter={() => setHover(null)}
            className="group absolute flex flex-col items-center justify-center text-center cursor-pointer rounded-full"
            style={{ left: cx - rIn, top: cy - rIn, width: rIn * 2, height: rIn * 2, background: "transparent", border: 0 }}
            title={`See all ${items.length} ${unit} ranked`}
          >
            {focus ? (
              <>
                <div className="text-[11px] uppercase tracking-wide truncate max-w-full" style={{ color: c.faint }} title={focus.it.name}>{shortFor ? shortFor(focus.it.name) : focus.it.name}</div>
                <div className="text-[22px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{fmt ? fmt(focus.it.value) : n(focus.it.value)}</div>
                <div className="text-[12px]" style={{ color: c.razz }}>{(focus.share * 100).toFixed(1)}%</div>
              </>
            ) : (
              <>
                <div className="text-[11px] uppercase tracking-wide" style={{ color: c.faint }}>Total</div>
                <div className="text-[22px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{fmt ? fmt(total) : n(total)}</div>
                <div className="text-[11px] underline decoration-dotted underline-offset-2 transition-all group-hover:decoration-solid group-hover:font-semibold" style={{ color: c.razz }}>View all {items.length} {unit}</div>
              </>
            )}
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
            {focus ? (
              <>
                <div className="text-[11px] uppercase tracking-wide truncate max-w-full" style={{ color: c.faint }} title={focus.it.name}>{shortFor ? shortFor(focus.it.name) : focus.it.name}</div>
                <div className="text-[22px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{fmt ? fmt(focus.it.value) : n(focus.it.value)}</div>
                <div className="text-[12px]" style={{ color: c.razz }}>{(focus.share * 100).toFixed(1)}%</div>
              </>
            ) : (
              <>
                <div className="text-[11px] uppercase tracking-wide" style={{ color: c.faint }}>Total</div>
                <div className="text-[22px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{fmt ? fmt(total) : n(total)}</div>
                <div className="text-[12px]" style={{ color: c.faint }}>{items.length} {unit}</div>
              </>
            )}
          </div>
        )}
      </div>
      {!hideLegend && (
      <div className={`flex-1 min-w-0 grid gap-y-1 gap-x-6 ${legendCols === 2 ? "sm:grid-cols-2" : "grid-cols-1"}`} style={legendCols === 2 ? undefined : { minWidth: 200 }}>
        {items.map((it, i) => {
          const Row = onPick ? "button" : "div";
          // When fmt already renders a percentage (e.g. pct → "34%"), skip
          // the redundant share column so we don't show "34% 34.0%" twice.
          const formatted = fmt ? fmt(it.value) : n(it.value);
          const fmtIsPct = fmt && /%$/.test(formatted);
          return (
            <Row
              key={it.name}
              type={onPick ? ("button" as const) : undefined}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onClick={onPick ? () => onPick(it) : undefined}
              className={`flex items-center gap-2.5 text-[12.5px] rounded px-1.5 py-0.5 transition-colors w-full text-left ${onPick ? "cursor-pointer" : "cursor-default"}`}
              style={{ background: hover === i ? c.track : "transparent", border: 0 }}
            >
              <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: palette[i] }} />
              <span className="flex-1 truncate" style={{ color: c.text }} title={it.name}>{it.name}</span>
              <span className="tabular-nums font-medium flex-shrink-0" style={{ color: c.heading }}>{formatted}</span>
              {!fmtIsPct && (
                <span className="tabular-nums flex-shrink-0 text-right" style={{ color: c.faint, width: 42 }}>{((it.value / total) * 100).toFixed(1)}%</span>
              )}
            </Row>
          );
        })}
      </div>
      )}
    </div>
  );
}

// Trend sparkline for a short time series. Hover a point for the value.
// Rich drill-down block for a share-of-total breakdown. Adds what the bars
// on the parent card can't fit: an insight callout, period-over-period
// deltas per slice, a secondary metric column (e.g. conversion rate per
// source), and an optional benchmark strip. Intended for Traffic drill-downs
// where restating the donut adds no value — the goal is to earn the extra
// real estate with something actionable.
type DrilldownInsight = { tone?: "info" | "warn"; title: string; body: string };
function InsightBanner({ insight, c }: { insight: DrilldownInsight; c: Colors }) {
  const bg = insight.tone === "warn" ? "rgba(217, 119, 6, 0.08)" : "rgba(166, 20, 195, 0.06)";
  const accent = insight.tone === "warn" ? "#D97706" : c.razz;
  const Icon = insight.tone === "warn" ? AlertCircle : TrendingUp;
  return (
    <div className="rounded-xl px-4 py-3 flex items-start gap-3" style={{ background: bg, border: `1px solid ${accent}22` }}>
      <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: accent }} strokeWidth={2.5} />
      <div className="min-w-0">
        <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{insight.title}</div>
        <div className="text-[12.5px] mt-0.5 leading-relaxed" style={{ color: c.text }}>{insight.body}</div>
      </div>
    </div>
  );
}

type AnalyticsRow = { name: string; value: number; deltaPp?: number; secondary?: string; secondaryTone?: "up" | "warn" | "muted" };
function AnalyticsBreakdown({
  rows, c, unit, insight, secondaryLabel, benchmarks, highlights,
}: {
  rows: AnalyticsRow[];
  c: Colors;
  unit: string;
  insight: DrilldownInsight;
  secondaryLabel?: string;
  benchmarks?: { label: string; value: string; delta?: string; deltaTone?: "up" | "warn" | "muted" }[];
  highlights?: { label: string; value: string; sub: string }[];
}) {
  const toneColor = (t?: "up" | "warn" | "muted") => t === "up" ? c.up : t === "warn" ? c.down : c.faint;
  return (
    <div className="space-y-4">
      <InsightBanner insight={insight} c={c} />

      {/* Headline donut + enriched legend with deltas + secondary metric */}
      <div className="rounded-xl p-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
        <div className="flex items-center justify-center gap-12 flex-wrap">
          <LobDonut items={rows.map(r => ({ name: r.name, value: r.value }))} fmt={pct} c={c} size={200} unit={unit} hideLegend />
          <div className="min-w-0 grid gap-y-1" style={{ minWidth: 300 }}>
            {/* Legend header */}
            <div className="grid items-center gap-x-6 text-[11px] uppercase font-semibold pb-1" style={{ color: c.faint, letterSpacing: "0.06em", gridTemplateColumns: `1fr 48px 68px${secondaryLabel ? " 88px" : ""}` }}>
              <span>{unit.charAt(0).toUpperCase() + unit.slice(1, -1)}</span>
              <span className="text-right">Share</span>
              <span className="text-right">vs prev</span>
              {secondaryLabel && <span className="text-right">{secondaryLabel}</span>}
            </div>
            {rows.map(r => (
              <div key={r.name} className="grid items-center gap-x-6 text-[13px] py-1" style={{ gridTemplateColumns: `1fr 48px 68px${secondaryLabel ? " 88px" : ""}` }}>
                <span className="truncate" style={{ color: c.text }} title={r.name}>{r.name}</span>
                <span className="tabular-nums font-semibold text-right" style={{ color: c.heading }}>{pct(r.value)}</span>
                <span className="tabular-nums text-right text-[12.5px]" style={{ color: r.deltaPp !== undefined ? (r.deltaPp >= 0 ? c.up : c.down) : c.faint }}>
                  {r.deltaPp !== undefined ? `${r.deltaPp >= 0 ? "+" : ""}${r.deltaPp.toFixed(1)}pp` : "—"}
                </span>
                {secondaryLabel && (
                  <span className="tabular-nums text-right text-[12.5px] font-medium" style={{ color: toneColor(r.secondaryTone) }}>{r.secondary ?? "—"}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Highlights (biggest mover, concentration, etc.) */}
      {highlights && highlights.length > 0 && (
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${highlights.length}, minmax(0, 1fr))` }}>
          {highlights.map(h => (
            <div key={h.label} className="rounded-xl px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em" }}>{h.label}</div>
              <div className="text-[18px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{h.value}</div>
              <div className="text-[12px] mt-0.5" style={{ color: c.faint }}>{h.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Benchmark comparison strip */}
      {benchmarks && benchmarks.length > 0 && (
        <div className="rounded-xl px-4 py-3" style={{ background: c.track, border: `1px solid ${c.line}` }}>
          <div className="text-[11px] uppercase font-semibold mb-2" style={{ color: c.faint, letterSpacing: "0.06em" }}>How you compare</div>
          <div className="grid gap-y-1.5">
            {benchmarks.map(b => (
              <div key={b.label} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span style={{ color: c.text }}>{b.label}</span>
                <span className="flex items-baseline gap-2 flex-shrink-0">
                  <span className="tabular-nums font-semibold" style={{ color: c.heading }}>{b.value}</span>
                  {b.delta && <span className="tabular-nums text-[12px]" style={{ color: toneColor(b.deltaTone) }}>{b.delta}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Sparkline({ points, c, fmt = n, height = 110, ghost, ghostLabel }: { points: { l: string; v: number }[]; c: Colors; fmt?: (v: number) => string; height?: number; ghost?: { l: string; v: number }[]; ghostLabel?: string }) {
  if (points.length === 0) return null;
  const hasGhost = ghost && ghost.length > 0;
  const allValues = hasGhost ? [...points.map(p => p.v), ...ghost!.map(p => p.v)] : points.map(p => p.v);
  const values = points.map(p => p.v);
  const max = Math.max(...allValues);
  const min = Math.min(...allValues);
  const range = Math.max(1, max - min);
  const padXPct = 2.5, padYPx = 14;
  const h = height - padYPx * 2;
  const xPct = (i: number) => padXPct + (points.length > 1 ? (i / (points.length - 1)) * (100 - padXPct * 2) : 0);
  const yPx = (v: number) => padYPx + h - ((v - min) / range) * h;
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xPct(i).toFixed(3)} ${yPx(p.v).toFixed(2)}`).join(" ");
  const areaD = pathD + ` L ${xPct(points.length - 1).toFixed(3)} ${(height - padYPx).toFixed(2)} L ${xPct(0).toFixed(3)} ${(height - padYPx).toFixed(2)} Z`;
  // Markers: show first, last, max, min only when dense; show all when sparse
  const showAll = points.length <= 12;
  const markIdxs = new Set<number>();
  if (showAll) points.forEach((_, i) => markIdxs.add(i));
  else {
    markIdxs.add(0);
    markIdxs.add(points.length - 1);
    markIdxs.add(values.indexOf(max));
    markIdxs.add(values.indexOf(min));
  }
  // Axis labels: show at most ~6 evenly spaced labels
  const labelStep = Math.max(1, Math.ceil(points.length / 6));
  // Y-axis ticks: pick a nice step giving 3-5 ticks. For small ranges, use the actual min/max.
  const niceStep = (span: number) => {
    const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, span))));
    const norm = span / mag;
    const step = norm > 5 ? 2 : norm > 2 ? 1 : norm > 1 ? 0.5 : 0.2;
    return step * mag;
  };
  const step = niceStep(range);
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  const yTicks: number[] = [];
  for (let v = niceMin; v <= niceMax + 1e-9; v += step) yTicks.push(v);
  const Y_AXIS_W = 42;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const onMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    let best = 0, bestD = Infinity;
    points.forEach((_, i) => {
      const d = Math.abs(xPct(i) - xPercent);
      if (d < bestD) { bestD = d; best = i; }
    });
    setHoverIdx(best);
  };
  const ghostAt = (i: number) => hasGhost && ghost![i] ? ghost![i].v : undefined;
  return (
    <div className="relative flex gap-2" style={{ paddingBottom: 22 }}>
      {/* Y-axis labels — aligned to the chart's inner plot area */}
      <div className="relative flex-shrink-0" style={{ width: Y_AXIS_W, height }}>
        {yTicks.map(v => {
          const vClamped = Math.max(min, Math.min(max, v));
          const top = padYPx + h - ((vClamped - min) / range) * h;
          return (
            <span key={v} className="absolute text-[11px] tabular-nums whitespace-nowrap" style={{ right: 4, top, transform: "translateY(-50%)", color: c.faint }}>
              {fmt(v)}
            </span>
          );
        })}
      </div>
      <div className="relative flex-1" style={{ height }} onMouseMove={onMouseMove} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 100 ${height}`} className="block w-full" style={{ height }} preserveAspectRatio="none">
          {/* horizontal gridlines at each Y tick */}
          {yTicks.map(v => {
            const vClamped = Math.max(min, Math.min(max, v));
            const y = padYPx + h - ((vClamped - min) / range) * h;
            return <line key={v} x1={0} y1={y} x2={100} y2={y} stroke={c.line} strokeWidth={1} vectorEffect="non-scaling-stroke" />;
          })}
          <path d={areaD} fill={c.razz} fillOpacity={0.12} />
          {hasGhost && (() => {
            const gN = ghost!.length;
            const gxPct = (i: number) => padXPct + (gN > 1 ? (i / (gN - 1)) * (100 - padXPct * 2) : 0);
            const gPath = ghost!.map((p, i) => `${i === 0 ? "M" : "L"} ${gxPct(i).toFixed(3)} ${yPx(p.v).toFixed(2)}`).join(" ");
            return <path d={gPath} fill="none" stroke={c.muted} strokeWidth={1.75} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />;
          })()}
          <path d={pathD} fill="none" stroke={c.razz} strokeWidth={2.25} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
          {hoverIdx !== null && (
            <line x1={xPct(hoverIdx)} y1={padYPx - 2} x2={xPct(hoverIdx)} y2={height - padYPx} stroke={c.faint} strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        {hasGhost && ghostLabel && (
          <div className="absolute flex items-center gap-3 text-[11px]" style={{ top: 0, right: 2, color: c.muted }}>
            <span className="flex items-center gap-1.5"><span style={{ width: 14, height: 2, background: c.razz, display: "inline-block" }} />Current</span>
            <span className="flex items-center gap-1.5"><span style={{ width: 14, height: 0, borderTop: `2px dashed ${c.muted}`, display: "inline-block" }} />{ghostLabel}</span>
          </div>
        )}
        {Array.from(markIdxs).map(i => (
          <span
            key={i}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${xPct(i)}%`,
              top: `${yPx(points[i].v)}px`,
              width: 8,
              height: 8,
              transform: "translate(-50%, -50%)",
              background: c.card,
              border: `2px solid ${c.razz}`,
            }}
          />
        ))}
        {hoverIdx !== null && (
          <>
            <span className="absolute rounded-full pointer-events-none" style={{
              left: `${xPct(hoverIdx)}%`, top: `${yPx(points[hoverIdx].v)}px`,
              width: 10, height: 10, transform: "translate(-50%, -50%)",
              background: c.razz, border: `2px solid ${c.card}`, boxShadow: "0 0 0 1px rgba(0,0,0,0.08)",
            }} />
            <div className="absolute pointer-events-none rounded-lg px-3 py-2 text-[12px] whitespace-nowrap" style={{
              left: `${xPct(hoverIdx)}%`,
              top: Math.max(0, yPx(points[hoverIdx].v) - 58),
              transform: `translateX(${xPct(hoverIdx) > 70 ? "-100%" : xPct(hoverIdx) < 15 ? "0" : "-50%"})`,
              background: c.card, color: c.heading, border: `1px solid ${c.line}`, boxShadow: "0 6px 20px rgba(10,12,24,0.12)", zIndex: 5, minWidth: 90,
            }}>
              <div className="text-[11px] mb-0.5" style={{ color: c.faint, letterSpacing: "0.02em" }}>{points[hoverIdx].l}</div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: c.razz }} />
                <span className="text-[11.5px]" style={{ color: c.muted }}>Current</span>
                <span className="font-semibold tabular-nums ml-auto" style={{ color: c.heading }}>{fmt(points[hoverIdx].v)}</span>
              </div>
              {ghostAt(hoverIdx) !== undefined && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-block" style={{ width: 8, height: 0, borderTop: `2px dashed ${c.muted}` }} />
                  <span className="text-[11.5px]" style={{ color: c.muted }}>{ghostLabel ?? "Previous"}</span>
                  <span className="font-semibold tabular-nums ml-auto" style={{ color: c.text }}>{fmt(ghostAt(hoverIdx)!)}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      <div className="absolute" style={{ bottom: 0, left: Y_AXIS_W + 8, right: 0, height: 16, color: c.faint }}>
        {points.map((p, i) => {
          const last = points.length - 1;
          const visible = i === last || (i % labelStep === 0 && i + labelStep <= last);
          if (!visible) return null;
          const isFirst = i === 0;
          const isLast = i === points.length - 1;
          return (
            <span
              key={i}
              className="absolute text-[11px] whitespace-nowrap"
              style={{
                left: `${xPct(i)}%`,
                transform: isFirst ? "translateX(0)" : isLast ? "translateX(-100%)" : "translateX(-50%)",
                top: 0,
              }}
            >{p.l}</span>
          );
        })}
      </div>
    </div>
  );
}

function Funnel({ steps, c, showStep, spacing }: { steps: number[]; c: Colors; showStep?: boolean; spacing?: string }) {
  const top = steps[0] || 1;
  return (
    <div className={spacing ?? "space-y-2.5"}>
      {steps.map((v, i) => (
        <div key={FUNNEL_STEPS[i]} className="grid items-center gap-3" style={{ gridTemplateColumns: showStep ? "minmax(0,9rem) minmax(0,1fr) 3.75rem 4.5rem" : "minmax(0,9rem) minmax(0,1fr) 3.75rem" }}>
          <span className="text-[14px] truncate" style={{ color: c.text }}>{FUNNEL_STEPS[i]}</span>
          <span className="h-3.5 rounded" style={{ background: c.track }} title={`${FUNNEL_STEPS[i]}: ${n(v)}${i > 0 && steps[i-1] > 0 ? ` (${r((v/steps[i-1])*100)}% from ${FUNNEL_STEPS[i-1]})` : ""}`}>
            <span className="block h-full rounded" style={{ width: `${v > 0 ? Math.max(2, (v / top) * 100) : 0}%`, background: c.razz }} />
          </span>
          <span className="text-[14px] font-medium text-right" style={{ color: c.heading }}>{n(v)}</span>
          {showStep && <span className="text-[12.5px] text-right" style={{ color: c.faint }}>{i === 0 ? "start" : steps[i - 1] > 0 ? `${r((v / steps[i - 1]) * 100)}% on` : "—"}</span>}
        </div>
      ))}
    </div>
  );
}

// Drill-down for the Avg premium tile. Distinct from Written premium (LOB
// ranking) and from Bind rate (funnel) — this one answers "how big is the
// typical deal, and how spread out are deal sizes?" by binning bound policies
// into size buckets and showing the distribution plus the mean.
function PremiumDistributionDetail({ boundCount, totalPremium, avgPremium, c, periodLabel }: {
  boundCount: number; totalPremium: number; avgPremium: number; c: Colors; periodLabel: string;
}) {
  // Synthetic lognormal-ish distribution around the mean. Buckets in $K.
  // Shares were picked to reproduce an industry-plausible policy-size mix
  // (lots of small-biz deals, fat tail of enterprise lines).
  const buckets = [
    { label: "Under $5K",   min: 0,    max: 0.005,  share: 0.38 },
    { label: "$5K–$15K",    min: 0.005, max: 0.015, share: 0.31 },
    { label: "$15K–$50K",   min: 0.015, max: 0.050, share: 0.19 },
    { label: "$50K–$150K",  min: 0.050, max: 0.150, share: 0.09 },
    { label: "$150K+",      min: 0.150, max: Infinity, share: 0.03 },
  ];
  const rows = buckets.map(b => {
    const count = Math.round(boundCount * b.share);
    const midpoint = isFinite(b.max) ? (b.min + b.max) / 2 : b.min * 1.6;
    const revenue = count * midpoint;
    return { ...b, count, revenue };
  });
  const totalRev = rows.reduce((s, x) => s + x.revenue, 0) || 1;
  const maxCount = Math.max(1, ...rows.map(r => r.count));
  return (
    <Card title="Bound policies by premium size" note={`${n(boundCount)} policies · mean ${prem(avgPremium)} · ${prem(totalPremium)} total in ${periodLabel}`} c={c}>
      <div className="space-y-2.5">
        {rows.map(r => (
          <div key={r.label} className="grid items-center gap-3" style={{ gridTemplateColumns: "minmax(0,9rem) minmax(0,1fr) 4rem 5rem" }}>
            <span className="text-[13.5px]" style={{ color: c.text }}>{r.label}</span>
            <span className="h-3 rounded" style={{ background: c.track }}>
              <span className="block h-full rounded" style={{ width: `${Math.max(2, (r.count / maxCount) * 100)}%`, background: c.razz }} />
            </span>
            <span className="text-[13.5px] font-medium text-right tabular-nums" style={{ color: c.heading }}>{n(r.count)}</span>
            <span className="text-[12px] text-right" style={{ color: c.faint }}>{((r.revenue / totalRev) * 100).toFixed(0)}% of $</span>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 text-[12.5px]" style={{ borderTop: `1px solid ${c.line}`, color: c.faint }}>
        Small-business deals drive policy count, but the <span style={{ color: c.heading, fontWeight: 600 }}>top {rows[rows.length - 1].label}</span> band contributes <span style={{ color: c.heading, fontWeight: 600 }}>{((rows[rows.length - 1].revenue / totalRev) * 100).toFixed(0)}%</span> of premium dollars. Lift the mean by converting more of those.
      </div>
    </Card>
  );
}

function Attention({ icon: Icon, count, title, body, c, onClick }: { icon: typeof UserX; count: number | string; title: string; body: string; c: Colors; onClick?: () => void }) {
  const inner = (
    <>
      <span className="flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0" style={{ background: c.track }}>
        <Icon className="w-5 h-5" style={{ color: c.razz }} strokeWidth={2.25} />
      </span>
      <div className="min-w-0 text-left">
        <div className="text-[15px] font-bold" style={{ color: c.heading }}>{count} {title}</div>
        <div className="text-[13.5px] mt-0.5" style={{ color: c.muted }}>{body}</div>
      </div>
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick}
        className="flex items-center gap-3.5 rounded-xl px-4 py-3.5 w-full cursor-pointer transition-colors"
        style={{ background: c.card, border: `1px solid ${c.line}` }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = c.razz)}
        onMouseLeave={e => (e.currentTarget.style.borderColor = c.line)}>
        {inner}
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3.5 rounded-xl px-4 py-3.5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
      {inner}
    </div>
  );
}

// Simple agency row list used in drill-down drawers.
function AgencyList({ rows, c }: { rows: { name: string; sub: string; right?: string; rightSub?: string; rightSubTone?: "warn" | "muted"; tone?: "up" | "down" | "warn" }[]; c: Colors }) {
  const toneStyle = (t?: "up" | "down" | "warn"): React.CSSProperties => {
    // "up" uses the brand positive accent — razz gradient in light, brand teal
    // in dark (gradient text goes muddy on #161A33).
    if (t === "up") return brandAccentText(c);
    return { color: t === "down" ? c.down : t === "warn" ? c.warn : c.faint };
  };
  return (
    <div>
      {rows.map((r, i) => (
        <div key={r.name + i} className="flex items-center gap-3 py-2.5" style={{ borderTop: i === 0 ? undefined : `1px solid ${c.line}` }}>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] truncate" style={{ color: c.text, fontWeight: 600 }}>{r.name}</div>
            <div className="text-[12.5px] truncate" style={{ color: c.faint }}>{r.sub}</div>
          </div>
          {(r.right || r.rightSub) && (
            <div className="flex flex-col items-end flex-shrink-0">
              {r.right && <span className="text-[12.5px] font-medium" style={toneStyle(r.tone)}>{r.right}</span>}
              {r.rightSub && <span className="text-[11.5px] font-medium" style={{ color: r.rightSubTone === "warn" ? c.warn : c.faint }}>{r.rightSub}</span>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Brand teal used as the dark-mode positive accent (replaces the razz gradient
// in dark, since gradient text loses legibility on #161A33). The hex matches
// the brand teal used across Policies / Quotes / Clients.
const BRAND_TEAL_DARK = "#5EEAD4";

// Brand positive-accent Check icon. In light mode, strokes with the razz
// gradient; in dark mode, strokes with solid brand teal so it stays legible
// on the dark card background. Each instance carries its own def for isolation.
function BrandCheck({ size = 14, strokeWidth = 2.5, isDark = false }: { size?: number; strokeWidth?: number; isDark?: boolean }) {
  const id = "brand-check-grad";
  if (isDark) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-shrink-0">
        <path d="M20 6 9 17l-5-5" stroke={BRAND_TEAL_DARK} strokeWidth={strokeWidth} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5C2ED4" />
          <stop offset="65%" stopColor="#A614C3" />
        </linearGradient>
      </defs>
      <path d="M20 6 9 17l-5-5" stroke={`url(#${id})`} strokeWidth={strokeWidth} />
    </svg>
  );
}
// Brand positive-accent text — razz gradient in light mode (background-clip
// trick), solid brand teal in dark mode. Call with the Colors object so the
// per-mode switch happens in one place.
function brandAccentText(c: Colors): React.CSSProperties {
  if (c.isDark) return { color: BRAND_TEAL_DARK };
  return {
    backgroundImage: "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    WebkitTextFillColor: "transparent",
  };
}

// Pending-invites list with a quick "Resend" action per row and a bulk
// "Resend all" at the top. Local state tracks which invites have been resent
// so the manager gets immediate feedback without a network round-trip in this
// sample app.
function PendingInvitesList({
  rows, c, inviter,
}: {
  rows: { name: string; role: string; email: string; invitedOn: string }[];
  c: Colors;
  inviter: string;
}) {
  const [resent, setResent] = useState<Set<string>>(new Set());
  const resendOne = (email: string) => setResent(prev => { const nx = new Set(prev); nx.add(email); return nx; });
  const resendAll = () => setResent(new Set(rows.map(r => r.email)));
  const allDone = resent.size >= rows.length && rows.length > 0;
  const RAZZ_GRADIENT = "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)";
  return (
    <div>
      <div className="flex items-center justify-between gap-3 pb-3 mb-2" style={{ borderBottom: `1px solid ${c.line}` }}>
        <div className="text-[12.5px]" style={{ color: c.faint }}>
          {resent.size > 0 ? `${resent.size} of ${rows.length} resent this session` : `Sent by ${inviter} · click Resend to send again`}
        </div>
        <button type="button" onClick={resendAll} disabled={allDone}
          className="flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
          style={{ fontFamily: FONT, background: allDone ? "transparent" : RAZZ_GRADIENT, color: allDone ? undefined : "#fff", border: allDone ? `1px solid ${c.line}` : "none", cursor: allDone ? "default" : "pointer" }}>
          {allDone && <BrandCheck size={14} isDark={c.isDark} />}
          {allDone ? <span style={brandAccentText(c)}>All resent</span> : "Resend all"}
        </button>
      </div>
      {rows.map((r, i) => {
        const done = resent.has(r.email);
        return (
          <div key={r.email + i} className="flex items-center gap-3 py-2.5" style={{ borderTop: i === 0 ? undefined : `1px solid ${c.line}` }}>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] truncate" style={{ color: c.text, fontWeight: 600 }}>{r.name}</div>
              <div className="text-[12.5px] truncate" style={{ color: c.faint }}>{r.role} · {r.email}</div>
            </div>
            <span className="text-[11.5px] flex-shrink-0 hidden sm:inline" style={{ color: c.faint }}>invite sent {r.invitedOn}</span>
            {done ? (
              <span className="flex items-center gap-1 text-[12px] font-semibold flex-shrink-0">
                <BrandCheck size={14} isDark={c.isDark} />
                <span style={brandAccentText(c)}>Resent</span>
              </span>
            ) : (
              <button type="button" onClick={() => resendOne(r.email)}
                className="flex items-center gap-1 text-[12px] font-semibold px-2.5 py-1 rounded-md transition-colors flex-shrink-0"
                style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.razz, background: "transparent", cursor: "pointer" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(166,20,195,0.08)"; e.currentTarget.style.borderColor = c.razz; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = c.line; }}>
                <RefreshCw className="w-3 h-3" /> Resend
              </button>
            )}
          </div>
        );
      })}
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
  const [exportOpen, setExportOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Tile | null>(null);
  // External agency view — simulates what a single agency's own users see when
  // they log in. Locks scope to a single agency and strips internal-only UI
  // (SAMPLE DATA badge, All/Wave options in the scope picker). The picker
  // lives on the Agency view button so internal reps can switch target agency
  // in one click during a call.
  const [externalView, setExternalView] = useState(false);
  const [agencyViewOpen, setAgencyViewOpen] = useState(false);
  const [agencyViewQuery, setAgencyViewQuery] = useState("");
  const externalAgencyIdx = scope.kind === "agency" ? scope.i : 0;
  const externalAgency = AGENCIES[externalAgencyIdx];
  const enterAgencyView = (i: number) => {
    setExternalView(true);
    setScope({ kind: "agency", i });
    setAgencyViewOpen(false);
    setAgencyViewQuery("");
    setScopeOpen(false);
  };
  const exitAgencyView = () => {
    setExternalView(false);
    setScope({ kind: "all" });
    setAgencyViewOpen(false);
    setAgencyViewQuery("");
  };
  const agencyViewMatches = AGENCIES.map((a, i) => ({ a, i }))
    .filter(({ a }) => !agencyViewQuery.trim() || a.name.toLowerCase().includes(agencyViewQuery.trim().toLowerCase()) || a.contact.toLowerCase().includes(agencyViewQuery.trim().toLowerCase()));

  const c: Colors = {
    heading: isDark ? "#F9FAFB" : "#1C2030",
    text: isDark ? "#E5E7EB" : "#1F2937",
    muted: isDark ? "#D1D5DB" : "#374151",
    faint: isDark ? "#C4C8D0" : "#4B5563",
    line: isDark ? "rgba(255,255,255,0.10)" : "#E2E4E8",
    card: isDark ? "#161A33" : "#FFFFFF",
    track: isDark ? "rgba(255,255,255,0.08)" : "#EEEFF3",
    hoverBg: isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB",
    razz: isDark ? "#C13FD6" : "#A614C3",
    razzLight: isDark ? "#4B5160" : "#D1D5DB",
    // "up" / positive — brand color, NEVER green. Light = razz pink, dark =
    // brand teal (more legible on #161A33). Used by trend arrows, status pills,
    // Active labels. For text that should carry the full brand accent treatment
    // (razz gradient in light, teal in dark), apply brandAccentText(c).
    up: isDark ? "#4ADE80" : "#16A34A",
    down: isDark ? "#F87171" : "#B91C1C",
    warn: isDark ? "#FBBF24" : "#B45309",
    tabBg: isDark ? "rgba(166,20,195,0.16)" : "rgba(166,20,195,0.08)",
    pop: isDark ? "#1E2240" : "#FFFFFF",
    isDark,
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
  let tilesOverride: ReactNode | null = null;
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
      // Rich drill-downs shared with the Quoting tab so clicking Quotes bound
      // or Written premium from Overview opens the same per-stage funnel and
      // per-LOB rank + agency breakdown, not a shallow generic chart.
      const quotesBoundDetail = <QuoteFunnelDetail steps={steps} c={c} periodLabel={rangeInfo.label.toLowerCase()} bindRate={bindRate} />;
      const overviewLobRanked = LOB.map((l, i) => {
        const v = premium[0] * l.share;
        const prevV = (premium[1] || v) * l.share;
        const dlt = prevV > 0 ? ((v - prevV) / prevV) * 100 + [4.2, -1.8, 6.1, 9.5, -3.4, 2.1][i % 6] : 0;
        return { name: l.name, value: v, delta: dlt };
      });
      const premiumDetail = (
        <RankedDetail rows={overviewLobRanked} c={c} periodLabel={rangeInfo.label.toLowerCase()} valueHeader="Premium" valueFmt={prem} upLabel="lines up" downLabel="lines down" unitSingular="line" renderFocus={row => <LobFocus row={row} totalPremium={premium[0]} agencies={AGENCIES} c={c} periodLabel={rangeInfo.label.toLowerCase()} />} />
      );
      const activeList = AGENCIES.filter(a => a.status === "Active");
      const neverList = AGENCIES.filter(a => a.status === "Never logged in");
      const recentOnboards = [...AGENCIES].filter(a => {
        const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(a.since.slice(0, 3));
        const y = parseInt(a.since.slice(-4), 10) || 2025;
        return (2026 - y) * 12 + (11 - m) <= 6;
      });
      const activeAgenciesCard = (
        <Card title={`Agencies active · ${activeList.length} shown of ${agActive[0]}`} note={`Sign-ins in ${rangeInfo.label.toLowerCase()}`} c={c}>
          <AgencyList c={c} rows={activeList.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users · wave ${a.wave + 1}`, right: a.lastLogin, tone: "up" as const }))} />
        </Card>
      );
      const neverLoggedInCard = (
        <Card title="Never logged in" note={`${neverList.length} shown of ${n(never[0])}`} c={c}>
          <AgencyList c={c} rows={neverList.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users invited · joined ${a.since}`, right: "Never", tone: "warn" as const }))} />
        </Card>
      );
      const newAgenciesCard = (
        <Card title={`New agencies · ${recentOnboards.length} shown`} note={`Onboarded in the past 6 months · ${n(onboarded[0])} total`} c={c}>
          <AgencyList c={c} rows={recentOnboards.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users · wave ${a.wave + 1}`, right: a.since, tone: a.status === "Active" ? "up" as const : "warn" as const }))} />
        </Card>
      );
      // Written premium tile used to live here but it duplicated the donut
      // card in the body ($13.4M on both). Swapped for Avg premium per bound
      // policy — same underlying book, but a different dimension (dollar
      // efficiency per deal, not composition by line).
      const avgPremOv     = funnel[4][0] > 0 ? premium[0] / funnel[4][0] : 0;
      const avgPremOvPrev = funnel[4][1] > 0 ? premium[1] / funnel[4][1] : 0;
      tiles = [
        { label: "Agencies active", v: agActive, detailNote: "Agencies with at least one sign-in in this range.", detail: activeAgenciesCard, exportRows: () => [["Agency", "Contact", "Users", "Wave", "Last login"], ...activeList.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.lastLogin])] },
        { label: "Quotes bound", v: funnel[4], detailNote: `Policies bound through NorbieLink. ${bindRate}% end-to-end view-to-bind.`, detail: quotesBoundDetail, exportRows: () => [["Stage", "Count", "Conversion", "Dropped"], ...FUNNEL_STEPS.map((nm, i) => [nm, String(steps[i]), i === 0 ? "start" : (steps[i-1] > 0 ? `${r((steps[i]/steps[i-1])*100)}%` : "0%"), i === 0 ? "" : String(Math.max(0, steps[i-1] - steps[i]))])] },
        { label: "Avg premium / bound", v: [avgPremOv, avgPremOvPrev], fmt: prem, detailNote: "Dollar size of the typical bound policy. Click to see how bound policies spread across premium-size bands.", detail: <PremiumDistributionDetail boundCount={Math.round(funnel[4][0])} totalPremium={premium[0]} avgPremium={avgPremOv} c={c} periodLabel={rangeInfo.label.toLowerCase()} /> },
        wave && scope.kind === "wave" && scope.w !== 2
          ? { label: "Never logged in", v: never, lowerIsBetter: true, detailNote: "Agencies invited but never signed in.", detail: neverLoggedInCard, exportRows: () => [["Agency", "Contact", "Users", "Wave", "Joined"], ...neverList.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.since])] }
          : { label: "New agencies", v: onboarded, detailNote: `Onboarded in ${rangeInfo.label.toLowerCase()}.`, detail: newAgenciesCard, exportRows: () => [["Agency", "Contact", "Users", "Wave", "Since", "Status"], ...recentOnboards.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.since, a.status])] },
      ];
      changes = [...movers(tiles), {
        tone: "warn",
        text: wave
          ? `${n(never[0])} agencies in ${wave.name} have never logged in. ${agActive[0]} of ${wave.total[0]} are active.`
          : `${n(never[0])} agencies have never logged in. ${weakest.w.name} has only ${weakest.a} of ${weakest.w.total[0]} active.`,
      }];
      const weakestWaves = WAVES.map(w => ({
        name: w.long,
        sub: `${r(w.active[0] * activeK)} of ${w.total[0]} active · ${pct((r(w.active[0] * activeK) / w.total[0]) * 100)} active rate`,
        right: `${pct((r(w.active[0] * activeK) / w.total[0]) * 100)}`,
        tone: (r(w.active[0] * activeK) / w.total[0]) < 0.4 ? "warn" as const : "up" as const,
      }));
      // Internal Overview = "who's in the book" (wave mix) + "what the book
      // writes" (LOB donut). The Quote funnel used to sit here as a second
      // card in the same row, but it's the entire point of the Quoting tab
      // (one click away, same numbers) so it was pure duplication — matches
      // the same cleanup we did on the Single-Agency Overview.
      const overviewLobItems = overviewLobRanked.map(l => ({ name: l.name, value: l.value }));
      body = (
        <>
          <Card title="Written premium by line" note={`${prem(premium[0])} total · click a line for agency breakdown, or the center for the full ranked list`} c={c}>
            <LobDonut
              items={overviewLobItems}
              fmt={prem}
              c={c}
              size={240}
              legendCols={2}
              unit="lines"
              shortFor={(nm) => LOB_SHORT[nm] ?? nm}
              onPickTotal={() => openDrilldown({
                label: "Written premium by line",
                text: prem(premium[0]),
                sub: `${overviewLobItems.length} lines across every agency`,
                detailNote: `${overviewLobRanked[0].name} leads at ${pct(overviewLobRanked[0].value / Math.max(1, premium[0]) * 100)} of the book. Click any line for its agency breakdown.`,
                detail: premiumDetail,
                exportRows: () => [["LOB", "Premium", "% of book", "Change vs prev"], ...overviewLobRanked.map(l => [l.name, prem(l.value), pct((l.value / Math.max(1, premium[0])) * 100), (l.delta >= 0 ? "+" : "") + l.delta.toFixed(1) + "%"])],
              })}
              onPick={(it) => {
                const row = overviewLobRanked.find(l => l.name === it.name)!;
                openDrilldown({
                  label: `${row.name} across all agencies`,
                  text: prem(row.value),
                  sub: `${pct((row.value / Math.max(1, premium[0])) * 100)} of the book`,
                  detailNote: `Agencies writing ${row.name} premium in ${rangeInfo.label.toLowerCase()}, ranked.`,
                  detail: <Card title={`${row.name} · agencies`} c={c}><LobFocus row={row} totalPremium={premium[0]} agencies={AGENCIES} c={c} periodLabel={rangeInfo.label.toLowerCase()} /></Card>,
                });
              }}
            />
          </Card>
          <Card title={wave ? `${wave.name} agencies` : "Agencies by wave"} note={`${snap.total[0]} tracked`} c={c}
            onClick={() => openDrilldown({ label: wave ? `${wave.name} agencies` : "Agencies by wave", text: `${snap.total[0]}`, sub: "Total tracked", detailNote: "Active rate per wave. Lower rates flag waves that may need re-engagement.", detail: <Card title="Active rate by wave" c={c}><AgencyList c={c} rows={weakestWaves} /></Card> })}>
            <Stacked c={c} legend={["Active", "Logged in, not active", "Never logged in"]} rows={waveRows} />
          </Card>
        </>
      );
    } else if (curTab === "Adoption") {
      const neverAgencies = AGENCIES.filter(a => a.status === "Never logged in");
      const lapsedAgencies = AGENCIES.filter(a => a.status === "Lapsed");
      const activeAgencies = AGENCIES.filter(a => a.status === "Active");
      const loggedInAgencies = AGENCIES.filter(a => a.status !== "Never logged in");
      const statusTone = (s: Status) => s === "Active" ? "up" as const : s === "Lapsed" ? "warn" as const : "warn" as const;
      const allAgenciesList = (
        <Card title={`Agencies tracked · ${n(AGENCIES.length)}`} note={`${activeAgencies.length} active · ${lapsedAgencies.length} lapsed · ${neverAgencies.length} never signed in`} c={c}>
          <AgencyList c={c} rows={AGENCIES.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users · wave ${a.wave + 1} · since ${a.since}`, right: a.lastLogin, tone: statusTone(a.status) }))} />
        </Card>
      );
      const loggedInAgenciesList = (
        <Card title="Agencies that have logged in" note={`${loggedInAgencies.length} shown`} c={c}>
          <AgencyList c={c} rows={loggedInAgencies.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users · wave ${a.wave + 1}`, right: a.lastLogin, tone: statusTone(a.status) }))} />
        </Card>
      );
      const neverAgenciesList = (
        <Card title="Agencies to onboard" note={`${neverAgencies.length} shown of ${n(never[0])}`} c={c}>
          <AgencyList c={c} rows={neverAgencies.map(a => ({ name: a.name, sub: `${a.contact} · ${a.users} users invited · joined ${a.since}`, right: "Never", tone: "warn" }))} />
        </Card>
      );
      const lapsedAgenciesList = (
        <Card title="Agencies to re-engage" note={`${lapsedAgencies.length} shown of ${n(reengage)}`} c={c}>
          <AgencyList c={c} rows={lapsedAgencies.map(a => ({ name: a.name, sub: `${a.contact} · since ${a.since}`, right: a.lastLogin, tone: "warn" }))} />
        </Card>
      );
      // Users breakdown — per-agency invited/pending counts plus the aggregated
      // pending roster (replicates the per-agency Adoption roster seed so names
      // match the drill-down in Agency View).
      const INVITE_FIRST = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Jamie", "Avery", "Quinn", "Sam", "Reese", "Devon"];
      const INVITE_LAST = ["Chen", "Walker", "Nguyen", "Patel", "Brown", "Garcia", "Davis", "Rodriguez", "Wilson", "Kim", "Fisher", "Hayes"];
      const INVITE_ROLES = ["Producer", "CSR", "Admin", "Marketing"];
      type AggPending = { name: string; email: string; role: string; invitedOn: string; agency: string };
      const aggregatedPending: AggPending[] = [];
      const perAgencyPending = new Map<string, number>();
      AGENCIES.forEach((a, ai) => {
        const aNever = a.status === "Never logged in";
        const aLapsed = a.status === "Lapsed";
        const activatedN = aNever ? 0 : Math.max(1, a.users - (ai % 4));
        const pN = a.users - activatedN;
        perAgencyPending.set(a.name, pN);
        if (pN === 0) return;
        // Named USERS belong to this agency only — pending only when the
        // agency hasn't logged in yet (otherwise they're Active/Activated).
        const named = USERS.filter(u => u.agency === a.name);
        const namedPending = aNever ? named : [];
        namedPending.forEach(u => aggregatedPending.push({ name: u.name, email: u.email, role: u.role, invitedOn: a.since, agency: a.name }));
        // Walk the synthetic teammate seed the same way the per-agency roster
        // does, keeping only the ones that would flag as "Invite pending".
        const remainder = Math.max(0, a.users - named.length);
        const nameUsed = new Set(named.map(u => u.name));
        let produced = 0;
        const needed = Math.max(0, pN - namedPending.length);
        for (let k = 0; k < remainder && produced < needed; k++) {
          const base = ((k + 1) * 2654435761 + a.name.length * 16777619 + ai * 97) >>> 0;
          let fnIdx = base % INVITE_FIRST.length;
          let lnIdx = (base >>> 7) % INVITE_LAST.length;
          let nm = `${INVITE_FIRST[fnIdx]} ${INVITE_LAST[lnIdx]}`;
          let attempt = 0;
          while (nameUsed.has(nm) && attempt < INVITE_FIRST.length * INVITE_LAST.length) {
            attempt++;
            fnIdx = (fnIdx + 1) % INVITE_FIRST.length;
            if (fnIdx === base % INVITE_FIRST.length) lnIdx = (lnIdx + 1) % INVITE_LAST.length;
            nm = `${INVITE_FIRST[fnIdx]} ${INVITE_LAST[lnIdx]}`;
          }
          nameUsed.add(nm);
          const fn = INVITE_FIRST[fnIdx], ln = INVITE_LAST[lnIdx];
          const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@${a.name.toLowerCase().replace(/[^a-z]/g, "")}.com`;
          const role = INVITE_ROLES[(base >>> 14) % INVITE_ROLES.length];
          const rr = (base >>> 20) % 100;
          const isPending = aNever ? true : aLapsed ? rr >= 70 : rr >= 85;
          if (isPending) {
            aggregatedPending.push({ name: nm, email, role, invitedOn: a.since, agency: a.name });
            produced++;
          }
        }
      });
      const localPending = aggregatedPending.length;
      const invitedUsersList = (
        <Card title={`${n(snap.invited[0])} invites sent`} note={`Across ${AGENCIES.length} agencies · ${n(pending)} still pending`} c={c}>
          {localPending > 0 && (
            <div className="flex items-center justify-between gap-3 mb-3 px-3 py-2 rounded-lg"
                 style={{ background: c.tabBg, border: `1px solid ${c.line}` }}>
              <div className="text-[12.5px]" style={{ color: c.text }}>
                <span style={{ color: c.heading, fontWeight: 700 }}>{n(localPending)} pending</span>
                <span style={{ color: c.faint }}> across these agencies</span>
              </div>
              <button type="button"
                onClick={() => document.getElementById("report04-pending-invites")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className="text-[11.5px] font-semibold px-3 py-1 rounded-md flex items-center gap-1 flex-shrink-0 transition-colors"
                style={{ fontFamily: FONT, color: c.razz, background: "transparent", border: `1px solid ${c.razz}`, cursor: "pointer" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(166,20,195,0.08)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}>
                View all <ChevronDown className="w-3 h-3" strokeWidth={2.5} />
              </button>
            </div>
          )}
          <AgencyList c={c} rows={AGENCIES.map(a => {
            const pN = perAgencyPending.get(a.name) ?? 0;
            return {
              name: a.name,
              sub: `${a.contact} · invited ${a.since}`,
              right: `${a.users} invited`,
              rightSub: pN > 0 ? `${pN} pending` : undefined,
              rightSubTone: pN > 0 ? ("warn" as const) : ("muted" as const),
              tone: a.status === "Never logged in" ? ("warn" as const) : ("up" as const),
            };
          })} />
          {localPending > 0 && (
            <div id="report04-pending-invites" className="mt-6 pt-4 scroll-mt-4" style={{ borderTop: `1px solid ${c.line}` }}>
              <h4 className="text-[14px] font-bold mb-2" style={{ color: c.heading }}>Pending invites</h4>
              <PendingInvitesList c={c} inviter="each agency's primary contact" rows={aggregatedPending.slice(0, 40).map(p => ({
                name: p.name,
                role: `${p.role} · ${p.agency}`,
                email: p.email,
                invitedOn: p.invitedOn,
              }))} />
            </div>
          )}
        </Card>
      );
      const activatedUsersList = (
        <Card title={`${n(snap.activated[0])} users activated`} note={`Of ${n(snap.invited[0])} invited · ${pct((snap.activated[0] / Math.max(1, snap.invited[0])) * 100)} rate`} c={c}>
          <AgencyList c={c} rows={loggedInAgencies.map(a => {
            const lapsed = a.status === "Lapsed";
            return {
              name: a.name,
              // This card is about activation specifically — every row here HAS
              // activated — so keep the right-side count on brand (razz) for
              // all of them. If the agency has since lapsed, surface that in
              // the subtitle rather than discoloring the activation number.
              sub: `${a.contact} · activated ${a.since}${lapsed ? " · now lapsed" : ""}`,
              right: `${a.users} users`,
              tone: "up" as const,
            };
          })} />
        </Card>
      );
      const activeUsersList = (
        <Card title={`${n(usersActive[0])} users active`} note={`In ${rangeInfo.label.toLowerCase()} · ${pct((usersActive[0] / Math.max(1, snap.activated[0])) * 100)} of activated`} c={c}>
          <AgencyList c={c} rows={activeAgencies.map(a => ({ name: a.name, sub: `${a.contact} · last active ${a.lastLogin.toLowerCase()}`, right: `${a.users} users`, tone: "up" as const }))} />
        </Card>
      );

      // Legacy vs Norbielink migration — totals and prev-period synthetics
      // trending down on legacy, up on Norbielink.
      const legacyTotal   = AGENCIES.reduce((s, a) => s + (LEGACY_USAGE[a.name]?.legacy ?? 0), 0);
      const nlTotal       = AGENCIES.reduce((s, a) => s + (LEGACY_USAGE[a.name]?.norbielink ?? 0), 0);
      const bothTotal     = AGENCIES.reduce((s, a) => s + (LEGACY_USAGE[a.name]?.both ?? 0), 0);
      const legacyPrev    = Math.round(legacyTotal * 1.22); // migration: more on legacy a month ago
      const nlPrev        = Math.round(nlTotal * 0.86);     // fewer on Norbielink a month ago
      // Agencies sorted by remaining legacy footprint (biggest holdouts first).
      const legacyRanked = AGENCIES
        .map(a => ({ a, u: LEGACY_USAGE[a.name] }))
        .filter(x => x.u && (x.u.legacy > 0 || x.u.norbielink > 0))
        .sort((a, b) => b.u!.legacy - a.u!.legacy);
      const legacyUsersList = (
        <Card title={`${n(legacyTotal)} users still on legacy`} note={`${n(bothTotal)} on both · ${n(nlTotal)} fully on Norbielink`} c={c}>
          <AgencyList c={c} rows={legacyRanked.filter(x => x.u!.legacy > 0).map(x => ({
            name: x.a.name,
            sub: `${x.a.contact} · ${x.u!.norbielink} on Norbielink${x.u!.both ? ` · ${x.u!.both} on both` : ""}`,
            right: `${x.u!.legacy} on legacy`,
            tone: x.u!.norbielink === 0 ? "warn" as const : "warn" as const,
          }))} />
        </Card>
      );
      const nlUsersList = (
        <Card title={`${n(nlTotal)} users migrated to Norbielink`} note={`${n(bothTotal)} still use legacy too · ${n(legacyTotal)} haven't migrated`} c={c}>
          <AgencyList c={c} rows={AGENCIES
            .map(a => ({ a, u: LEGACY_USAGE[a.name] }))
            .filter(x => x.u && x.u.norbielink > 0)
            .sort((a, b) => b.u!.norbielink - a.u!.norbielink)
            .map(x => ({
              name: x.a.name,
              sub: `${x.a.contact} · ${x.u!.legacy} still on legacy${x.u!.both ? ` · ${x.u!.both} on both` : ""}`,
              right: `${x.u!.norbielink} on Norbielink`,
              tone: "up" as const,
            }))} />
        </Card>
      );

      // Users on both platforms — transitional state while an agency is
      // migrating. Drill-down shows the named users still straddling both so
      // the manager can see exactly who to coach off legacy.
      const platformLabel = (p: UserPlatform) => p === "both" ? "Norbielink + legacy" : p === "norbielink" ? "Norbielink" : "Legacy only";
      const platformTone = (p: UserPlatform) => p === "both" ? "warn" as const : p === "norbielink" ? "up" as const : "warn" as const;
      const bothUsers = USERS.filter(u => u.platform === "both").sort((a, b) => b.logins30 - a.logins30);
      const bothList = (
        <Card title={`${n(bothTotal)} users on both platforms`} note={`${bothUsers.length} named · the rest are rolled up by agency`} c={c}>
          <AgencyList c={c} rows={bothUsers.map(u => ({
            name: u.name,
            sub: `${u.role} · ${u.agency}`,
            right: `${u.logins30} logins · ${u.lastActive.toLowerCase()}`,
            tone: "warn" as const,
          }))} />
        </Card>
      );
      const bothPrev = Math.round(bothTotal * 1.08); // transitional — slowly shrinks as people drop legacy

      tiles = [
        { label: "Agencies tracked", v: snap.total, detailNote: "Every agency with a NorbieLink account.", detail: allAgenciesList, exportRows: () => [["Agency", "Contact", "Users", "Wave", "Status", "Since", "Last login"], ...AGENCIES.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.status, a.since, a.lastLogin])] },
        { label: "Have logged in", v: snap.loggedIn, detailNote: "Agencies that have signed in at least once.", detail: loggedInAgenciesList, exportRows: () => [["Agency", "Contact", "Users", "Wave", "Status", "Last login"], ...loggedInAgencies.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.status, a.lastLogin])] },
        { label: "Never logged in", v: never, lowerIsBetter: true, detailNote: "Invited but no sign-in yet.", detail: neverAgenciesList, exportRows: () => [["Agency", "Contact", "Users invited", "Wave", "Joined"], ...neverAgencies.map(a => [a.name, a.contact, String(a.users), String(a.wave + 1), a.since])] },
        { label: "Users invited", v: snap.invited, detailNote: "Invites sent across all agencies.", detail: invitedUsersList, exportRows: () => [["Agency", "Contact", "Users invited", "Invited on"], ...AGENCIES.map(a => [a.name, a.contact, String(a.users), a.since])] },
        { label: "Users activated", v: snap.activated, detailNote: "Invited users who completed sign-up.", detail: activatedUsersList, exportRows: () => [["Agency", "Contact", "Users", "Status", "Last login"], ...loggedInAgencies.map(a => [a.name, a.contact, String(a.users), a.status, a.lastLogin])] },
        { label: "Users active", v: usersActive, detailNote: `Users with activity in ${rangeInfo.label.toLowerCase()}.`, detail: activeUsersList, exportRows: () => [["Agency", "Contact", "Users", "Last active"], ...activeAgencies.map(a => [a.name, a.contact, String(a.users), a.lastLogin])] },
        { label: "Still on legacy", v: [legacyTotal, legacyPrev], lowerIsBetter: true,
          detailNote: `Users who signed into the legacy portal in ${rangeInfo.label.toLowerCase()}. Should trend down as agencies migrate.`,
          detail: legacyUsersList,
          exportRows: () => [["Agency", "Contact", "On legacy", "On Norbielink", "On both"], ...legacyRanked.map(x => [x.a.name, x.a.contact, String(x.u!.legacy), String(x.u!.norbielink), String(x.u!.both)])] },
        { label: "Migrated to Norbielink", v: [nlTotal, nlPrev],
          detailNote: `Users active on Norbielink in ${rangeInfo.label.toLowerCase()}. Higher is better.`,
          detail: nlUsersList,
          exportRows: () => [["Agency", "Contact", "On Norbielink", "Still on legacy", "On both"], ...legacyRanked.map(x => [x.a.name, x.a.contact, String(x.u!.norbielink), String(x.u!.legacy), String(x.u!.both)])] },
        { label: "Norbielink + legacy", v: [bothTotal, bothPrev], lowerIsBetter: true,
          detailNote: "Users signing into both platforms this period — a transitional state. Coach these users off legacy to complete the migration.",
          detail: bothList,
          exportRows: () => [["Name", "Email", "Agency", "Role", "Last active", "30-day logins"], ...bothUsers.map(u => [u.name, u.email, u.agency, u.role, u.lastActive, String(u.logins30)])] },
      ];

      // Attach shared `group` metadata so tiles that belong to the same chart
      // can switch between segments in-place inside the drill-down. Two
      // groups on this tab: User funnel (Active / Inactive / Not activated)
      // and Platform mix (Norbielink / Both / Legacy). Each group's options
      // array points at the live tile objects, so the group bar is always in
      // sync with whatever detail content those tiles carry.
      {
        const T = (label: string) => tiles.find(x => x.label === label)!;
        const funnelGroup: TileGroup = { name: "User funnel", options: [T("Users active"), T("Users activated"), T("Users invited")] };
        const platformGroup: TileGroup = { name: "Platform mix", options: [T("Migrated to Norbielink"), T("Norbielink + legacy"), T("Still on legacy")] };
        funnelGroup.options.forEach(t => (t.group = funnelGroup));
        platformGroup.options.forEach(t => (t.group = platformGroup));
      }

      // ── Composite tile row (3 cards instead of 9 flat ones) ──────────────
      // Three stories: did agencies adopt it, did users progress through the
      // funnel, and are users off legacy. Each sub-stat is clickable and
      // opens the same drill-down as the old tile it replaced, so no detail
      // is lost. The flat `tiles` array above still drives movers / exports.
      {
        const T = (label: string) => tiles.find(x => x.label === label)!;
        const adoptionPct = (snap.loggedIn[0] / Math.max(1, snap.total[0])) * 100;
        const adoptionDelta = delta(snap.loggedIn);
        const neverDelta = delta(never);
        const activatedRate = (snap.activated[0] / Math.max(1, snap.invited[0])) * 100;
        const activeFromActivated = (usersActive[0] / Math.max(1, snap.activated[0])) * 100;
        const overallRate = (usersActive[0] / Math.max(1, snap.invited[0])) * 100;
        const platformTotal = Math.max(1, legacyTotal + nlTotal + bothTotal);
        const nlShare = (nlTotal / platformTotal) * 100;
        const bothShare = (bothTotal / platformTotal) * 100;
        const legacyShare = (legacyTotal / platformTotal) * 100;
        const nlDelta = delta([nlTotal, nlPrev]);
        const legacyDelta = delta([legacyTotal, legacyPrev]);
        const bothDelta = delta([bothTotal, bothPrev]);
        const RAZZ_G = "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)";
        const btnCls = "text-left rounded-md px-2 py-1 -mx-2 -my-1 block cursor-pointer transition-colors w-full";
        const hoverOn = (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.background = c.hoverBg; };
        const hoverOff = (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.background = "transparent"; };
        const trendText = (d: number, lowerIsBetter: boolean) => {
          const good = lowerIsBetter ? d <= 0 : d >= 0;
          return <span className="inline-flex items-center gap-0.5 text-[11.5px] font-medium" style={{ color: good ? c.up : c.down }}>
            {d >= 0 ? <ArrowUp className="w-3 h-3" strokeWidth={2.5}/> : <ArrowDown className="w-3 h-3" strokeWidth={2.5}/>}
            {Math.abs(d).toFixed(1)}%
          </span>;
        };

        tilesOverride = (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {/* Agency adoption */}
            <div className="rounded-xl p-6 h-full flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="flex items-baseline justify-between mb-5">
                <div className="text-[13.5px] font-semibold" style={{ color: c.muted }}>Agency adoption</div>
                {trendText(adoptionDelta, false)}
              </div>
              <div className="flex-1 flex flex-col">
                {/* Main — hero + bar, centered in the available space */}
                <div className="flex-1 flex flex-col justify-center">
                  <button type="button" onClick={() => setPicked(T("Have logged in"))} className={btnCls} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="text-[32px] font-bold leading-none tabular-nums" style={{ color: c.heading }}>
                      {n(snap.loggedIn[0])}
                      <span className="text-[20px] font-medium" style={{ color: c.faint }}> / {n(snap.total[0])}</span>
                    </div>
                    <div className="text-[13px] mt-1" style={{ color: c.muted }}>{pct(adoptionPct)} agencies have logged in</div>
                  </button>
                  <div className="mt-4 h-2 rounded-full overflow-hidden" style={{ background: c.track }}>
                    <div className="h-full" style={{ width: `${adoptionPct}%`, background: RAZZ_G }} />
                  </div>
                </div>
                {/* Footer — anchored to the bottom so all three cards share the baseline */}
                <button type="button" onClick={() => setPicked(T("Never logged in"))} className={`${btnCls} mt-4`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                  <div className="flex items-center gap-2 text-[12.5px]" style={{ color: c.muted }}>
                    <span><span className="font-semibold tabular-nums" style={{ color: c.heading }}>{n(never[0])}</span> never signed in</span>
                    {trendText(neverDelta, true)}
                  </div>
                </button>
              </div>
            </div>

            {/* User funnel — stacked bar + 3-col legend, same shape as the
                Platform mix card on its right so the two sit side-by-side as a
                pair. 963 invited = Active + Inactive (activated but lapsed) +
                Not activated (never signed in). Aside keeps the headline conv
                rate; drill-downs point at the matching user lists. */}
            <div className="rounded-xl p-6 h-full flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="flex items-baseline justify-between mb-5">
                <div className="text-[13.5px] font-semibold" style={{ color: c.muted }}>User funnel</div>
                <div className="text-[12.5px] font-medium" style={{ color: c.razz }}>{pct(overallRate)} invited → active</div>
              </div>
              {(() => {
                const invitedN   = snap.invited[0];
                const activatedN = snap.activated[0];
                const activeN    = usersActive[0];
                const inactiveN     = Math.max(0, activatedN - activeN);     // activated but gone inactive
                const notActivatedN = Math.max(0, invitedN - activatedN);    // invited but never activated
                const total         = Math.max(1, invitedN);
                const activeShare      = (activeN       / total) * 100;
                const inactiveShare    = (inactiveN     / total) * 100;
                const notActivatedShare = (notActivatedN / total) * 100;
                return (
                  <div className="flex-1 flex flex-col">
                    <div className="flex-1 flex items-center">
                      <div className="flex h-10 rounded-lg overflow-hidden w-full" style={{ border: `1px solid ${c.line}` }}>
                        {activeShare > 0 && <button type="button" title="Users active" onClick={() => setPicked(T("Users active"))} className="flex items-center justify-center text-[12px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${activeShare}%`, background: RAZZ_G, border: 0 }}>{activeShare >= 10 ? n(activeN) : ""}</button>}
                        {inactiveShare > 0 && <button type="button" title="Users activated but inactive" onClick={() => setPicked(T("Users activated"))} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${inactiveShare}%`, background: c.razzLight, color: c.heading, border: 0 }}>{inactiveShare >= 10 ? n(inactiveN) : ""}</button>}
                        {notActivatedShare > 0 && <button type="button" title="Users not activated" onClick={() => setPicked(T("Users invited"))} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${notActivatedShare}%`, background: c.track, color: c.muted, border: 0 }}>{notActivatedShare >= 10 ? n(notActivatedN) : ""}</button>}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <button type="button" onClick={() => setPicked(T("Users active"))} className={`${btnCls} text-left`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                        <div className="flex items-center gap-1.5 text-[11px] justify-start" style={{ color: c.faint }}>
                          <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: RAZZ_G }} />Active
                        </div>
                        <div className="text-[15px] font-bold tabular-nums leading-tight pl-3.5" style={{ color: c.heading }}>{n(activeN)}</div>
                        <div className="text-[11.5px] pl-3.5" style={{ color: c.faint }}>{pct(activeShare)}</div>
                      </button>
                      <button type="button" onClick={() => setPicked(T("Users activated"))} className={`${btnCls} text-center`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                        <div className="flex items-center gap-1.5 text-[11px] justify-center" style={{ color: c.faint }}>
                          <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.razzLight }} />Inactive
                        </div>
                        <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(inactiveN)}</div>
                        <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(inactiveShare)}</div>
                      </button>
                      <button type="button" onClick={() => setPicked(T("Users invited"))} className={`${btnCls} text-right`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                        <div className="flex items-center gap-1.5 text-[11px] justify-end" style={{ color: c.faint }}>
                          <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.track, border: `1px solid ${c.line}` }} />Not activated
                        </div>
                        <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(notActivatedN)}</div>
                        <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(notActivatedShare)}</div>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Platform mix */}
            <div className="rounded-xl p-6 h-full flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="flex items-baseline justify-between mb-5">
                <div className="text-[13.5px] font-semibold" style={{ color: c.muted }}>Platform mix</div>
                <div className="text-[12.5px] font-medium" style={{ color: c.razz }}>{pct(nlShare + bothShare)} touching Norbielink</div>
              </div>
              <div className="flex-1 flex flex-col">
                <div className="flex-1 flex items-center">
                  <div className="flex h-10 rounded-lg overflow-hidden w-full" style={{ border: `1px solid ${c.line}` }}>
                  {nlShare > 0 && <button type="button" title="Migrated to Norbielink" onClick={() => setPicked(T("Migrated to Norbielink"))} className="flex items-center justify-center text-[12px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${nlShare}%`, background: RAZZ_G, border: 0 }}>{nlShare >= 10 ? n(nlTotal) : ""}</button>}
                  {bothShare > 0 && <button type="button" title="Norbielink + legacy" onClick={() => setPicked(T("Norbielink + legacy"))} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${bothShare}%`, background: c.razzLight, color: c.heading, border: 0 }}>{bothShare >= 10 ? n(bothTotal) : ""}</button>}
                  {legacyShare > 0 && <button type="button" title="Still on legacy" onClick={() => setPicked(T("Still on legacy"))} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${legacyShare}%`, background: c.track, color: c.muted, border: 0 }}>{legacyShare >= 10 ? n(legacyTotal) : ""}</button>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <button type="button" onClick={() => setPicked(T("Migrated to Norbielink"))} className={`${btnCls} text-left`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-start" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: RAZZ_G }} />Norbielink
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight pl-3.5" style={{ color: c.heading }}>{n(nlTotal)}</div>
                    <div className="pl-3.5">{trendText(nlDelta, false)}</div>
                  </button>
                  <button type="button" onClick={() => setPicked(T("Norbielink + legacy"))} className={`${btnCls} text-center`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-center" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.razzLight }} />Both
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(bothTotal)}</div>
                    <div className="flex justify-center">{trendText(bothDelta, true)}</div>
                  </button>
                  <button type="button" onClick={() => setPicked(T("Still on legacy"))} className={`${btnCls} text-right`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-end" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.track, border: `1px solid ${c.line}` }} />Legacy
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(legacyTotal)}</div>
                    <div className="flex justify-end">{trendText(legacyDelta, true)}</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      changes = [...movers(tiles), { tone: "warn", text: `${n(pending)} user invites are still pending, ${pct((pending / snap.invited[0]) * 100)} of everyone invited.` }];
      const waveAgenciesCard = (
        <Card title={wave ? `${wave.name} agencies` : "Agencies by wave"} note={`${snap.total[0]} tracked`} c={c}>
          <Stacked c={c} legend={["Active", "Logged in, not active", "Never logged in"]} rows={waveRows} />
        </Card>
      );
      const waveUsersCard = (
        <Card title={wave ? `${wave.name} users` : "Users by wave"} note={`${n(snap.invited[0])} invited`} c={c}>
          <Stacked c={c} legend={["Active", "Activated, not active", "Invite pending"]} rows={userRows} />
        </Card>
      );
      const onboardTrendCard = (
        <Card title="New agencies onboarded" note={`${n(R.series.reduce((a, b) => a + b.c, 0))} in ${rangeInfo.label.toLowerCase()}`} c={c}>
          <Sparkline points={R.series.map(s => ({ l: s.l, v: s.c }))} c={c} />
        </Card>
      );
      body = (
        <>
          <div className={grid2}>
            <Attention icon={UserX} count={n(never[0])} title="agencies ready to onboard" body={`Invited but never logged in. ${n(pending)} user invites are pending.`} c={c}
              onClick={() => openDrilldown({ label: "Agencies ready to onboard", text: n(never[0]), detailNote: "Invited but never signed in. Reach out to activate them.", detail: neverAgenciesList })} />
            <Attention icon={RefreshCw} count={n(reengage)} title="agencies ready to re-engage" body={`Logged in before, but not active in ${rangeInfo.label.toLowerCase()}.`} c={c}
              onClick={() => openDrilldown({ label: "Agencies ready to re-engage", text: n(reengage), detailNote: `Signed in before, but no activity in ${rangeInfo.label.toLowerCase()}.`, detail: lapsedAgenciesList })} />
          </div>
          <div className={grid2}>
            <Card title={wave ? `${wave.name} agencies` : "Agencies by wave"} c={c}
              onClick={() => openDrilldown({ label: wave ? `${wave.name} agencies` : "Agencies by wave", text: `${snap.total[0]}`, sub: "Total tracked", detailNote: "Composition and activity by onboarding wave.", detail: waveAgenciesCard })}>
              <Stacked c={c} legend={["Active", "Logged in, not active", "Never logged in"]} rows={waveRows} />
            </Card>
            <Card title={wave ? `${wave.name} users` : "Users by wave"} c={c}
              onClick={() => openDrilldown({ label: wave ? `${wave.name} users` : "Users by wave", text: `${n(snap.invited[0])}`, sub: "Total invited", detailNote: "User funnel from invite to activation to activity.", detail: waveUsersCard })}>
              <Stacked c={c} legend={["Active", "Activated, not active", "Invite pending"]} rows={userRows} />
            </Card>
          </div>
          {(!wave || (scope.kind === "wave" && scope.w === 2)) && (
            <Card title="New agencies onboarded" note={`${n(R.series.reduce((a, b) => a + b.c, 0))} in ${rangeInfo.label.toLowerCase()}`} c={c}
              onClick={() => openDrilldown({
                label: "New agencies onboarded",
                text: n(R.series.reduce((a, b) => a + b.c, 0)),
                sub: `in ${rangeInfo.label.toLowerCase()}`,
                detailNote: "Onboarding velocity across this range.",
                exportRows: () => [["Date", "New agencies"], ...R.series.map(s => [s.l, String(s.c)])],
                compare: {
                  current: R.series.map(s => ({ l: s.l, v: s.c })),
                  prev: R.seriesPrev?.map((val, i) => ({ l: R.series[i]?.l ?? "", v: val })),
                  lastYear: R.seriesLastYear?.map((val, i) => ({ l: R.series[i]?.l ?? "", v: val })),
                },
              })}>
              <Sparkline points={R.series.map(s => ({ l: s.l, v: s.c }))} c={c} />
            </Card>
          )}
        </>
      );
    } else if (curTab === "Quoting") {
      const funnelDetailCard = <QuoteFunnelDetail steps={steps} c={c} periodLabel={rangeInfo.label.toLowerCase()} bindRate={bindRate} />;
      // Per-producer breakdown — synthesizes a plausible book of work for
      // every Producer / Principal in USERS, deterministic from the name so
      // numbers stay stable across renders. Each producer gets quotesMade,
      // bind rate, avg premium, and derived bound-count + written premium.
      const producers = USERS.filter(u => u.role === "Producer" || u.role === "Principal");
      const hashStr = (s: string) => {
        let h = 2166136261 >>> 0;
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        return h >>> 0;
      };
      const producerRows = producers.map(u => {
        const seed = hashStr(u.email + u.name);
        const quotesMade = 18 + (seed % 72);
        const bindRatePct = 5.5 + ((seed >>> 7) % 90) / 10;
        const avgPremium = (6500 + ((seed >>> 13) % 24000)) / 1_000_000; // stored in $M to match prem()
        const boundCount = Math.round(quotesMade * bindRatePct / 100);
        const writtenPremium = boundCount * avgPremium;
        const lastQuoteDays = (seed >>> 20) % 14;
        return { user: u, quotesMade, bindRatePct, avgPremium, boundCount, writtenPremium, lastQuoteDays };
      }).sort((a, b) => b.writtenPremium - a.writtenPremium);
      const producerTotalQuotes = producerRows.reduce((s, r) => s + r.quotesMade, 0);
      const producerTotalBound = producerRows.reduce((s, r) => s + r.boundCount, 0);
      const producerAvgBindRate = producerTotalQuotes > 0 ? (producerTotalBound / producerTotalQuotes) * 100 : 0;
      const topProducer = producerRows[0];
      const openProducerDetail = (p: typeof producerRows[number]) => {
        const steps: number[] = [
          p.quotesMade,
          Math.round(p.quotesMade * 0.72),
          Math.round(p.quotesMade * 0.58),
          Math.round(p.quotesMade * 0.44),
          p.boundCount,
        ];
        const theirBindRate = p.bindRatePct;
        const delta = theirBindRate - producerAvgBindRate;
        const theirLobSeed = (p.user.name.length * 97) >>> 0;
        const lobShares = LOB.map((l, i) => {
          const noise = (((theirLobSeed >>> (i % 10)) & 0x7f) / 128) * 0.015;
          return { name: l.name, share: Math.max(0.005, l.share + noise - 0.0075) };
        });
        const lobTotal = lobShares.reduce((s, x) => s + x.share, 0);
        const lobBook = lobShares.map(x => ({ name: x.name, value: (p.writtenPremium * x.share) / lobTotal })).filter(x => x.value > 0.001).sort((a, b) => b.value - a.value);
        const allQuotes = Array.from({ length: p.quotesMade }, (_, i) => {
          // Fresh FNV-1a hash per quote — avoids the arithmetic-progression
          // collisions that made every recent quote land on the same LOB.
          const h1 = hashStr(`${p.user.email}#q${i}`);
          const h2 = hashStr(`${p.user.email}#p${i}`);
          const h3 = hashStr(`${p.user.email}#d${i}`);
          const lobIdx = h1 % LOB.length;
          const bound = (h2 >>> 0) % 1000 < theirBindRate * 10;
          const ago = h3 % 120;
          const premium = p.avgPremium * (0.4 + ((h2 >>> 10) & 0xff) / 256 * 1.2);
          return { lob: LOB[lobIdx].name, premium, bound, days: ago };
        }).sort((a, b) => a.days - b.days);
        const recentQuotes = allQuotes.slice(0, 8);
        const allQuotesRows = allQuotes.map(q => ({
          name: q.lob,
          sub: q.days === 0 ? "today" : q.days === 1 ? "yesterday" : `${q.days} days ago`,
          right: prem(q.premium),
          rightSub: q.bound ? "bound" : "open",
          rightSubTone: q.bound ? ("muted" as const) : ("warn" as const),
          tone: q.bound ? ("up" as const) : undefined,
        }));
        const openAllQuotes = () => setPicked({
          label: `${p.user.name} · all quotes`,
          text: `${p.quotesMade} quotes`,
          sub: `${p.boundCount} bound (${p.bindRatePct.toFixed(1)}%) · ${prem(p.writtenPremium)} written`,
          detailNote: `Every quote ${p.user.name.split(" ")[0]} started in the ${rangeInfo.label.toLowerCase()}, newest first.`,
          detail: <AgencyList c={c} rows={allQuotesRows} />,
          exportRows: () => [["LOB", "Premium", "Status", "Age"], ...allQuotes.map(q => [q.lob, prem(q.premium), q.bound ? "bound" : "open", q.days === 0 ? "today" : `${q.days}d ago`])],
        });
        const producerTile: Tile = {
          label: p.user.name,
          text: prem(p.writtenPremium),
          sub: `${p.user.role} · ${p.user.agency}`,
          detailNote: `${p.user.role} at ${p.user.agency}. Last active ${p.user.lastActive.toLowerCase()}. ${p.user.logins30} logins in the last 30 days.`,
          detail: (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                  <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em" }}>Quotes made</div>
                  <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{p.quotesMade}</div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: c.faint }}>in last {rangeInfo.label.toLowerCase()}</div>
                </div>
                <div className="rounded-xl px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                  <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em" }}>Bind rate</div>
                  <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{p.bindRatePct.toFixed(1)}%</div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: delta >= 0 ? c.up : c.down }}>{delta >= 0 ? "+" : ""}{delta.toFixed(1)}pp vs. team avg</div>
                </div>
                <div className="rounded-xl px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                  <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em" }}>Avg premium</div>
                  <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{prem(p.avgPremium)}</div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: c.faint }}>per bound policy</div>
                </div>
                <div className="rounded-xl px-4 py-3" style={{ background: c.card, border: `1px solid ${c.line}` }}>
                  <div className="text-[11px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em" }}>Written</div>
                  <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: c.heading }}>{prem(p.writtenPremium)}</div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: c.faint }}>{p.boundCount} bound policies</div>
                </div>
              </div>
              <Card title={`${p.user.name.split(" ")[0]}'s quote funnel`} note={`${p.quotesMade} started · ${p.boundCount} bound (${p.bindRatePct.toFixed(1)}%)`} c={c}>
                <Funnel steps={steps} c={c} showStep />
              </Card>
              <Card title="Book mix" note={`Written premium by LOB · ${lobBook.length} active lines`} c={c}>
                <LobDonut items={lobBook} fmt={prem} c={c} size={200} unit="lines" legendCols={2} />
              </Card>
              <Card title="Recent quotes" note={`Last ${recentQuotes.length} of ${p.quotesMade} · newest first`} c={c} onClick={openAllQuotes}>
                <AgencyList c={c} rows={allQuotesRows.slice(0, 8)} />
                <div className="pt-3 mt-1 text-[12.5px] font-medium" style={{ color: c.razz, borderTop: `1px solid ${c.line}` }}>
                  View all {p.quotesMade} quotes →
                </div>
              </Card>
            </div>
          ),
          exportRows: () => [
            ["Metric", "Value"],
            ["Quotes made", String(p.quotesMade)],
            ["Bind rate", `${p.bindRatePct.toFixed(1)}%`],
            ["Avg premium / bound", prem(p.avgPremium)],
            ["Bound policies", String(p.boundCount)],
            ["Written premium", prem(p.writtenPremium)],
            ["Last active", p.user.lastActive],
            ["30-day logins", String(p.user.logins30)],
          ],
        };
        setPicked(producerTile);
      };
      const producersCard = (
        <Card title="Top producers" note={`${producerRows.length} producers · ${n(producerTotalQuotes)} quotes · ${prem(producerRows.reduce((s, r) => s + r.writtenPremium, 0))} written · click any row`} c={c}
          onClick={() => openDrilldown({
            label: "Producer leaderboard",
            text: `${producerRows.length} producers`,
            sub: `${prem(producerRows.reduce((s, r) => s + r.writtenPremium, 0))} written`,
            detailNote: `${topProducer.user.name} leads at ${prem(topProducer.writtenPremium)} written on ${topProducer.boundCount} bound policies. Team-average bind rate is ${producerAvgBindRate.toFixed(1)}%.`,
            exportRows: () => [["Producer", "Agency", "Role", "Quotes", "Bind rate", "Avg premium", "Bound", "Written premium", "Last quote"], ...producerRows.map(r => [r.user.name, r.user.agency, r.user.role, String(r.quotesMade), `${r.bindRatePct.toFixed(1)}%`, prem(r.avgPremium), String(r.boundCount), prem(r.writtenPremium), r.lastQuoteDays === 0 ? "today" : `${r.lastQuoteDays}d ago`])],
            detail: (
              <div className="space-y-4">
                <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${c.line}` }}>
                  <div className="grid items-center gap-x-6 px-4 py-2.5 text-[11px] uppercase font-semibold" style={{ color: c.faint, background: c.track, borderBottom: `1px solid ${c.line}`, letterSpacing: "0.06em", gridTemplateColumns: "minmax(180px, 260px) 70px 95px 95px 125px" }}>
                    <span>Producer</span>
                    <span className="text-center" style={{ marginLeft: -25 }}>Quotes</span>
                    <span className="text-center" style={{ marginLeft: 15 }}>Bind rate</span>
                    <span className="text-center" style={{ marginLeft: 15 }}>Avg prem</span>
                    <span className="text-center" style={{ marginLeft: 20 }}>Written</span>
                  </div>
                  {producerRows.map((r, i) => {
                    const rateDelta = r.bindRatePct - producerAvgBindRate;
                    return (
                      <button key={r.user.email} type="button" onClick={() => openProducerDetail(r)}
                        className="w-full grid items-center gap-x-6 px-4 py-2.5 text-[13.5px] text-left cursor-pointer transition-colors"
                        style={{ gridTemplateColumns: "minmax(180px, 260px) 70px 95px 95px 125px", background: "transparent", borderTop: i > 0 ? `1px solid ${c.line}` : undefined }}
                        onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <div className="min-w-0">
                          <div className="truncate font-medium" style={{ color: c.heading }}>{r.user.name}</div>
                          <div className="text-[12px] truncate" style={{ color: c.faint }}>{r.user.role} · {r.user.agency}</div>
                        </div>
                        <span className="tabular-nums text-center" style={{ color: c.text, marginLeft: -25 }}>{r.quotesMade}</span>
                        <span className="tabular-nums text-center" style={{ color: rateDelta >= 0 ? c.up : c.down, fontWeight: 600, marginLeft: 15 }}>{r.bindRatePct.toFixed(1)}%</span>
                        <span className="tabular-nums text-center" style={{ color: c.text, marginLeft: 15 }}>{prem(r.avgPremium)}</span>
                        <span className="tabular-nums text-center font-semibold" style={{ color: c.heading, marginLeft: 20 }}>{prem(r.writtenPremium)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ),
          })}
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4 px-2 pb-1.5 text-[10.5px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em", borderBottom: `1px solid ${c.line}` }}>
              <span style={{ width: 170 }} className="min-w-0">Producer</span>
              <div className="flex items-center gap-6">
                <span style={{ width: 50 }} className="text-center">Quotes</span>
                <span style={{ width: 60 }} className="text-center">Bind</span>
                <span style={{ width: 65 }} className="text-right">Written</span>
              </div>
            </div>
            {producerRows.slice(0, 5).map((r, i) => {
              const rateDelta = r.bindRatePct - producerAvgBindRate;
              return (
                <button key={r.user.email} type="button" onClick={(e) => { e.stopPropagation(); openProducerDetail(r); }}
                  className="w-full flex items-center justify-between gap-4 rounded-lg px-2 py-2 text-left cursor-pointer transition-colors"
                  style={{ background: "transparent", borderTop: i > 0 ? `1px dashed ${c.line}` : undefined }}
                  onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                  onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  <div className="min-w-0" style={{ width: 170 }}>
                    <div className="truncate text-[13.5px] font-medium" style={{ color: c.heading }}>{r.user.name}</div>
                    <div className="truncate text-[11.5px]" style={{ color: c.faint }}>{r.user.agency}</div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span style={{ width: 50, color: c.text }} className="tabular-nums text-[13px] text-center">{r.quotesMade}</span>
                    <span style={{ width: 60, color: rateDelta >= 0 ? c.up : c.down, fontWeight: 600 }} className="tabular-nums text-[12.5px] text-center">{r.bindRatePct.toFixed(1)}%</span>
                    <span style={{ width: 65, color: c.heading }} className="tabular-nums text-[13px] text-right font-semibold">{prem(r.writtenPremium)}</span>
                  </div>
                </button>
              );
            })}
            <div className="pt-2 text-[12px] font-medium" style={{ color: c.razz }}>
              See all {producerRows.length} producers →
            </div>
          </div>
        </Card>
      );
      const lobRanked = LOB.map((l, i) => {
        const v = premium[0] * l.share;
        const prevV = (premium[1] || v) * l.share;
        const dlt = prevV > 0 ? ((v - prevV) / prevV) * 100 + [4.2, -1.8, 6.1, 9.5, -3.4, 2.1][i % 6] : 0;
        return { name: l.name, value: v, delta: dlt };
      });
      const premDetail = (
        <RankedDetail rows={lobRanked} c={c} periodLabel={rangeInfo.label.toLowerCase()} valueHeader="Premium" valueFmt={prem} upLabel="lines up" downLabel="lines down" unitSingular="line" renderFocus={row => <LobFocus row={row} totalPremium={premium[0]} agencies={AGENCIES} c={c} periodLabel={rangeInfo.label.toLowerCase()} />} />
      );
      // Tiles used to be 3 funnel stages + Written premium, but those three
      // stages are literally the rows of the Quote funnel card below — pure
      // duplication. Swap in dimensions the funnel can't carry: a headline
      // bind rate, the dollar efficiency per bound policy, plus the two
      // outcomes worth standalone emphasis (Bound + Written premium).
      const bindRateNow  = steps[0] > 0 ? (steps[4] / steps[0]) * 100 : 0;
      const bindRatePrev = funnel[0][1] > 0 ? (funnel[4][1] / funnel[0][1]) * 100 : 0;
      const avgPrem      = steps[4] > 0 ? premium[0] / steps[4]           : 0;
      const avgPremPrev  = funnel[4][1] > 0 ? premium[1] / funnel[4][1]   : 0;
      tiles = [
        { label: "Bind rate", v: [bindRateNow, bindRatePrev], fmt: (x) => `${x.toFixed(1)}%`, detailNote: "Portfolio-wide view-to-bind conversion across the full Marketplace funnel.", detail: funnelDetailCard, exportRows: () => [["Stage", "Count", "Conversion", "Dropped"], ...FUNNEL_STEPS.map((nm, i) => [nm, String(steps[i]), i === 0 ? "start" : (steps[i-1] > 0 ? `${r((steps[i]/steps[i-1])*100)}%` : "0%"), i === 0 ? "" : String(Math.max(0, steps[i-1] - steps[i]))])] },
        { label: "Avg premium / bound", v: [avgPrem, avgPremPrev], fmt: prem, detailNote: "Dollar size of the typical bound policy. Click to see how bound policies spread across premium-size bands.", detail: <PremiumDistributionDetail boundCount={Math.round(funnel[4][0])} totalPremium={premium[0]} avgPremium={avgPrem} c={c} periodLabel={rangeInfo.label.toLowerCase()} /> },
        { label: "Written premium", v: premium, fmt: prem, detailNote: `${lobRanked[0].name} leads at ${pct(lobRanked[0].value / Math.max(1, premium[0]) * 100)} of the book. Click any line for agency breakdown.`, detail: premDetail, exportRows: () => [["LOB", "Premium", "% of book", "Change vs prev"], ...lobRanked.map(l => [l.name, prem(l.value), pct((l.value / Math.max(1, premium[0])) * 100), (l.delta >= 0 ? "+" : "") + l.delta.toFixed(1) + "%"])], exportAllLabel: "Per-agency LOB breakdown", exportAllRows: () => {
          const header = ["Agency", "Contact", "Line of business", "Premium", "% of agency book"];
          const out: string[][] = [header];
          AGENCIES.forEach(a => {
            const agencyPrem = premium[0] * (0.04 + ((a.name.length * 13) % 20) / 100);
            LOB.forEach(l => { out.push([a.name, a.contact, l.name, prem(agencyPrem * l.share), (l.share * 100).toFixed(1) + "%"]); });
          });
          return out;
        } },
      ];
      tilesOverride = <Tiles items={tiles} c={c} onPick={setPicked} cols="lg:grid-cols-3" />;
      changes = [...movers(tiles), { tone: "warn", text: `Biggest drop-off: ${FUNNEL_STEPS[drop.i - 1]} to ${FUNNEL_STEPS[drop.i].toLowerCase()}. Only ${r(drop.rate * 100)}% carry on.` }];
      const feats = FEATURES.map(f => ({ name: f.name, value: r(Math.min(f.agencies * featK * Math.min(1.15, Math.max(0.6, activeK)), snap.loggedIn[0])), sub: `${n(f.users * featK)} users · ${f.freq}` }));
      body = (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="Quote funnel" note={`${bindRate}% view to bind · Marketplace-origin path`} c={c}
            onClick={() => openDrilldown({ label: "Quote funnel", text: n(steps[4]), sub: `${bindRate}% view to bind`, detailNote: `Biggest drop-off: ${FUNNEL_STEPS[drop.i - 1]} → ${FUNNEL_STEPS[drop.i].toLowerCase()}, only ${r(drop.rate * 100)}% carry on.`, exportRows: () => [["Stage", "Count", "Conversion", "Dropped"], ...FUNNEL_STEPS.map((nm, i) => [nm, String(steps[i]), i === 0 ? "start" : (steps[i-1] > 0 ? `${r((steps[i]/steps[i-1])*100)}%` : "0%"), i === 0 ? "" : String(Math.max(0, steps[i-1] - steps[i]))])], detail: <QuoteFunnelDetail steps={steps} c={c} periodLabel={rangeInfo.label.toLowerCase()} bindRate={bindRate} /> })}>
            <div className="flex-1 flex flex-col justify-center py-2">
              <div className="space-y-5">
                {FUNNEL_STEPS.map((nm, i) => {
                  const widthPct = steps[0] > 0 ? (steps[i] / steps[0]) * 100 : 0;
                  return (
                    <div key={nm} className="grid items-center gap-4" style={{ gridTemplateColumns: "170px minmax(0,1fr) 65px 60px" }}>
                      <span className="text-[13px] truncate" style={{ color: c.text }}>{nm}</span>
                      <span className="h-3.5 rounded" style={{ background: c.track }} title={`${nm}: ${n(steps[i])}`}>
                        <span className="block h-full rounded" style={{ width: `${Math.max(widthPct, 2)}%`, background: c.razz }} />
                      </span>
                      <span className="tabular-nums text-[13.5px] font-semibold text-right" style={{ color: c.heading }}>{n(steps[i])}</span>
                      <span className="text-[12px] text-right" style={{ color: c.faint }}>{i === 0 ? "start" : steps[i - 1] > 0 ? `${Math.round((steps[i] / steps[i - 1]) * 100)}% on` : "—"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* The "Submissions" row above = all 4.8k submissions regardless
                of origin. The funnel's upstream stages (views / appetite) are
                Marketplace-only, so a one-liner footer attributes submissions
                to each source instead of carrying a redundant sibling card. */}
            <div className="mt-auto pt-3 flex items-center gap-x-4 gap-y-1 flex-wrap text-[12.5px]" style={{ borderTop: `1px solid ${c.line}`, color: c.faint }}>
              <span style={{ color: c.heading, fontWeight: 600 }}>Via:</span>
              {QUOTE_SOURCES.map((s, idx) => (
                <span key={s.name} className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full" style={{ background: ["rgb(92,46,212)", "rgb(166,20,195)", "rgb(217,137,230)", "rgb(240,211,245)"][idx] }} />
                  <span style={{ color: c.text }}>{s.name}</span>
                  <span className="tabular-nums" style={{ color: c.heading, fontWeight: 600 }}>{n(Math.round(steps[2] * s.share))}</span>
                  <span style={{ color: c.faint }}>({Math.round(s.share * 100)}%)</span>
                </span>
              ))}
            </div>
          </Card>
          {producersCard}
          </div>
          <Card title="Most-used features" note={`Agencies using each, of ${snap.loggedIn[0]} logged in`} c={c}
            onClick={() => {
              const rows = FEATURES.map((f, i) => {
                const agencies = r(Math.min(f.agencies * featK * Math.min(1.15, Math.max(0.6, activeK)), snap.loggedIn[0]));
                const users = r(f.users * featK);
                const prevAgencies = r(agencies * (1 - [0.08, 0.06, 0.04, 0.02, 0, -0.02, -0.03, -0.05, 0.07, 0.03, 0.09, -0.08][i % 12]));
                const dlt = prevAgencies > 0 ? ((agencies - prevAgencies) / prevAgencies) * 100 : 0;
                const share = snap.loggedIn[0] > 0 ? (agencies / snap.loggedIn[0]) * 100 : 0;
                const perUser = users > 0 ? +(parseFloat(f.freq) * users / Math.max(1, agencies)).toFixed(1) : 0;
                return { name: f.name, agencies, users, share, perMo: f.freq, perUser, delta: dlt };
              });
              const top = rows[0];
              const bot = rows[rows.length - 1];
              openDrilldown({
                label: "Most-used features",
                text: `${rows.length} features`,
                sub: `tracked across ${snap.loggedIn[0]} logged-in agencies`,
                detailNote: `${top.name} leads at ${pct(top.share)} adoption. ${bot.name} trails at ${pct(bot.share)}.`,
                exportRows: () => [
                  ["Feature", "Agencies", "% of logged-in", "Unique users", "Uses / mo per user", "Change vs prev"],
                  ...rows.map(x => [x.name, String(x.agencies), pct(x.share), String(x.users), String(x.perUser), x.delta >= 0 ? `+${x.delta.toFixed(1)}%` : `${x.delta.toFixed(1)}%`]),
                ],
                detail: <MostUsedFeaturesDetail rows={rows} c={c} periodLabel={rangeInfo.label.toLowerCase()} />,
              });
            }}>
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
      const memberAgencies = AGENCIES.filter(a => PRO_MEMBERS[a.name]);
      const sinceMonths = (s: string) => {
        const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(s.slice(0, 3));
        const y = parseInt(s.slice(-4), 10) || 2026;
        return (2026 - y) * 12 + (11 - m);
      };
      const membersList = (
        <Card title={`ProSuite members · ${memberAgencies.length} shown of ${members[0]}`} note={`Average ${(memberAgencies.reduce((s, a) => s + PRO_MEMBERS[a.name].tools.length, 0) / Math.max(1, memberAgencies.length)).toFixed(1)} tools per member`} c={c}>
          <AgencyList c={c} rows={memberAgencies.map(a => {
            const p = PRO_MEMBERS[a.name];
            return { name: a.name, sub: `${a.contact} · ${p.tools.join(", ")} · member since ${p.since}`, right: `${p.tools.length} tool${p.tools.length === 1 ? "" : "s"}`, tone: a.status === "Active" ? "up" as const : "warn" as const };
          })} />
        </Card>
      );
      const newSubsAgencies = memberAgencies.filter(a => sinceMonths(PRO_MEMBERS[a.name].since) <= 6).sort((x, y) => sinceMonths(PRO_MEMBERS[x.name].since) - sinceMonths(PRO_MEMBERS[y.name].since));
      const newSubsList = (
        <Card title="New ProSuite subscriptions" note={`${newSubsAgencies.length} shown of ${newSubs[0]} in ${rangeInfo.label.toLowerCase()}`} c={c}>
          <AgencyList c={c} rows={newSubsAgencies.map(a => {
            const p = PRO_MEMBERS[a.name];
            return { name: a.name, sub: `${a.contact} · started with ${p.tools.join(", ")}`, right: p.since, tone: "up" as const };
          })} />
        </Card>
      );
      // Synthetic cancellation records — paired with a reason from the exit survey.
      const CANCELLED: { name: string; contact: string; reason: string; wasOn: string[]; cancelledOn: string }[] = [
        { name: "Pine Street Insurance", contact: "Luis Ortega", reason: "Didn't use enough", wasOn: ["Outmarket", "NowCerts"], cancelledOn: "Nov 2026" },
        { name: "Lakeside Underwriters", contact: "Trevor Shaw", reason: "Price too high", wasOn: ["Outmarket", "Compliance Library"], cancelledOn: "Oct 2026" },
        { name: "Oakfield Brokers", contact: "Derek Yoon", reason: "Switched platform", wasOn: ["NowCerts"], cancelledOn: "Sep 2026" },
      ];
      const cancelList = (
        <Card title="Recent cancellations" note={`${CANCELLED.length} shown of ${cancels[0]} in ${rangeInfo.label.toLowerCase()}`} c={c}>
          <AgencyList c={c} rows={CANCELLED.map(cc => ({ name: cc.name, sub: `${cc.contact} · was on ${cc.wasOn.join(", ")} · reason: ${cc.reason}`, right: cc.cancelledOn, tone: "warn" as const }))} />
        </Card>
      );
      const toolsPerList = (
        <Card title="Tools per member" note={`Average ${(memberAgencies.reduce((s, a) => s + PRO_MEMBERS[a.name].tools.length, 0) / Math.max(1, memberAgencies.length)).toFixed(1)} · ${memberAgencies.length} members shown`} c={c}>
          <AgencyList c={c} rows={[...memberAgencies].sort((x, y) => PRO_MEMBERS[y.name].tools.length - PRO_MEMBERS[x.name].tools.length).map(a => {
            const p = PRO_MEMBERS[a.name];
            return { name: a.name, sub: `${a.contact} · ${p.tools.join(", ")}`, right: `${p.tools.length} tools`, tone: p.tools.length >= 3 ? "up" as const : "warn" as const };
          })} />
        </Card>
      );
      tiles = [
        { label: "Members", v: members, detailNote: "Agencies subscribed to ProSuite.", detail: membersList, exportRows: () => [["Agency", "Contact", "Tools", "Member since"], ...memberAgencies.map(a => [a.name, a.contact, PRO_MEMBERS[a.name].tools.join("; "), PRO_MEMBERS[a.name].since])] },
        { label: "New subscriptions", v: newSubs, detailNote: `New members signing up in ${rangeInfo.label.toLowerCase()}.`, detail: newSubsList, exportRows: () => [["Agency", "Contact", "Tools", "Started"], ...newSubsAgencies.map(a => [a.name, a.contact, PRO_MEMBERS[a.name].tools.join("; "), PRO_MEMBERS[a.name].since])] },
        { label: "Cancellations", v: cancels, lowerIsBetter: true, detailNote: `Cancellations in ${rangeInfo.label.toLowerCase()}.`, detail: cancelList, exportRows: () => [["Agency", "Contact", "Was on", "Reason", "Cancelled"], ...CANCELLED.map(cc => [cc.name, cc.contact, cc.wasOn.join("; "), cc.reason, cc.cancelledOn])] },
        { label: "Tools per agency", v: [3.4, 3.0], fmt: x => x.toFixed(1), detailNote: "Average number of ProSuite tools in use per member.", detail: toolsPerList, exportRows: () => [["Agency", "Contact", "Tool count", "Tools"], ...memberAgencies.map(a => [a.name, a.contact, String(PRO_MEMBERS[a.name].tools.length), PRO_MEMBERS[a.name].tools.join("; ")])] },
      ];
      changes = [...movers(tiles), { tone: "warn", text: `"Didn't use enough" is the top reason members cancel (36%).` }];
      const topMembers = AGENCIES.filter(a => PRO_MEMBERS[a.name]).map(a => ({ name: a.name, sub: `${a.contact} · ${PRO_MEMBERS[a.name].tools.length} tools · since ${PRO_MEMBERS[a.name].since}`, right: a.status, tone: a.status === "Active" ? "up" as const : "warn" as const }));
      body = (
        <>
          <div className={grid2}>
            <Card title="Tools in use" note={`Agencies using each, of ${members[0]} members`} c={c}
              onClick={() => {
                const toolRows = PRO_TOOLS.map((t, i) => ({
                  name: t.name,
                  value: r(t.agencies * proShare),
                  delta: [6.3, -2.1, 11.4, -5.8, 3.2, -1.1][i % 6],
                  extra: r(t.active * proShare),
                }));
                openDrilldown({
                  label: "ProSuite tools",
                  text: `${PRO_TOOLS.length} tools`,
                  sub: "Ranked by agency adoption",
                  detailNote: `${toolRows[0].name} leads with ${toolRows[0].value} agencies. Click any tool for user and session detail.`,
                  exportRows: () => [["Tool", "Agencies", "Active agencies", "Change vs prev"], ...toolRows.map(t => [t.name, String(t.value), String(t.extra), (t.delta >= 0 ? "+" : "") + t.delta.toFixed(1) + "%"])],
                  detail: <RankedDetail rows={toolRows} c={c} periodLabel={rangeInfo.label.toLowerCase()} valueHeader="Agencies" valueFmt={n} extraHeader="Active" upLabel="tools up" downLabel="tools down" unitSingular="tool" renderFocus={row => <ToolFocus row={row} c={c} periodLabel={rangeInfo.label.toLowerCase()} />} />,
                });
              }}>
              <Bars items={PRO_TOOLS.map(t => ({ name: t.name, value: r(t.agencies * proShare), sub: `${n(t.users * proShare)} users · ${r(t.active * proShare)} agencies active` }))} c={c} />
            </Card>
            <Card title="Why members cancel" note="Exit survey · last 90 days" c={c}
              onClick={() => openDrilldown({ label: "Why members cancel", text: "5 reasons", sub: "From exit survey", detailNote: "Top exit-survey themes over the last 90 days.", detail: <Card title="Cancellation reasons" c={c}><LobDonut items={CANCEL_REASONS} fmt={pct} c={c} unit="reasons" /></Card> })}>
              <div className="flex-1 flex items-center justify-center">
                <LobDonut items={CANCEL_REASONS} fmt={pct} c={c} unit="reasons" />
              </div>
            </Card>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Attention icon={RefreshCw} count={r(7 * proShare)} title="renewals due" body="Annual plans renewing in the next 60 days." c={c}
              onClick={() => openDrilldown({ label: "Renewals due", text: `${r(7 * proShare)}`, sub: "Next 60 days", detailNote: "Members whose annual plans renew soon. Reach out before auto-renewal.", detail: <Card title="Upcoming renewals" c={c}><AgencyList c={c} rows={topMembers.slice(0, 7)} /></Card> })} />
            <Attention icon={TrendingUp} count="62%" title="trial to paid" body="Up from 54% the period before." c={c}
              onClick={() => openDrilldown({ label: "Trial to paid", text: "62%", sub: "Up from 54%", detailNote: "Conversion rate from ProSuite trial to paid subscription.", detail: <Card title="Recent conversions" c={c}><AgencyList c={c} rows={topMembers.slice(0, 5)} /></Card> })} />
            <Attention icon={AlertCircle} count={cancels[0]} title="cancellations" body={`In ${rangeInfo.label.toLowerCase()}. Churn is 5.2%.`} c={c}
              onClick={() => openDrilldown({ label: "Cancellations", text: n(cancels[0]), sub: `in ${rangeInfo.label.toLowerCase()}`, detailNote: "Why members churn. See cancellation reasons breakdown.", detail: <Card title="Reasons" c={c}><LobDonut items={CANCEL_REASONS} fmt={pct} c={c} unit="reasons" /></Card> })} />
          </div>
        </>
      );
    } else {
      const T = TRAFFIC[range];
      const sessions = scale(T.sessions, k, kPrev);
      const totalSessions = sessions[0];
      // Per-tile detail cards — each one unpacks the metric on the tile
      // into the breakdown that answers "what's driving this number?".
      const visitsBySourceCard = (
        <Card title="Visits by source" note={`${n(totalSessions)} sessions · how people arrived`} c={c}>
          <AgencyList c={c} rows={SOURCES.map(s => ({
            name: s.name,
            sub: `${pct(s.value)} of visits`,
            right: n(Math.round(totalSessions * s.value / 100)),
            tone: s.value >= 10 ? "up" as const : "warn" as const,
          }))} />
        </Card>
      );
      // Synthetic per-section dwell times, aligned with MODULES so every
      // section has a page-view share to show. Transactional sections
      // (Policies, Marketplace, Quotes) hold attention longer than
      // reference pages (Reports, Other).
      const SECTION_SECS: Record<string, number> = {
        Marketplace: 195, Quotes: 180, Policies: 215, Agencies: 140,
        Endorsements: 125, Reports: 110, Other: 80,
      };
      const timePerSection = [...MODULES]
        .map(m => ({ name: m.name, share: m.value, secs: SECTION_SECS[m.name] ?? 100 }))
        .sort((x, y) => y.secs - x.secs);
      const avgVisitCard = (
        <Card title="Time per section" note={`${dur(T.avgDur[0])} average per visit overall`} c={c}>
          <AgencyList c={c} rows={timePerSection.map(s => ({
            name: s.name,
            sub: `${pct(s.share)} of page views`,
            right: dur(s.secs),
            tone: s.secs >= T.avgDur[0] ? "up" as const : "warn" as const,
          }))} />
        </Card>
      );
      const depthBuckets = [
        { name: "1 page",     share: 24 },
        { name: "2–3 pages",  share: 32 },
        { name: "4–6 pages",  share: 28 },
        { name: "7+ pages",   share: 16 },
      ];
      const depthCard = (
        <Card title="Visit depth" note={`${T.pps[0].toFixed(1)} pages per visit average`} c={c}>
          <AgencyList c={c} rows={depthBuckets.map(b => ({
            name: b.name,
            sub: `${pct(b.share)} of visits`,
            right: n(Math.round(totalSessions * b.share / 100)),
            tone: b.name === "1 page" ? "warn" as const : "up" as const,
          }))} />
        </Card>
      );
      // Returning-visitor split by device. Overall returning rate is the
      // tile value; per-device gives a clue where people come back vs. drop.
      const returningByDevice = [
        { name: "Desktop", returning: 68 },
        { name: "Mobile",  returning: 45 },
        { name: "Tablet",  returning: 52 },
      ];
      const returningCard = (
        <Card title="Returning vs. new" note={`${pct(T.returning[0])} returning overall · split by device`} c={c}>
          <AgencyList c={c} rows={returningByDevice.map(d => ({
            name: d.name,
            sub: `${pct(DEVICES.find(dv => dv.name === d.name)?.value ?? 0)} of visits`,
            right: `${pct(d.returning)} returning`,
            tone: d.returning >= 60 ? "up" as const : "warn" as const,
          }))} />
        </Card>
      );
      tiles = [
        { label: "Visits", v: sessions, detailNote: "Sessions across all agencies, broken out by acquisition source.", detail: visitsBySourceCard, exportRows: () => [["Source", "Share", "Sessions"], ...SOURCES.map(s => [s.name, pct(s.value), String(Math.round(totalSessions * s.value / 100))])] },
        { label: "Average visit", v: T.avgDur, fmt: dur, detailNote: "Average time on site per session, broken out by section.", detail: avgVisitCard, exportRows: () => [["Section", "Avg time", "Share of page views"], ...timePerSection.map(s => [s.name, dur(s.secs), pct(s.share)])] },
        { label: "Pages per visit", v: T.pps, fmt: x => x.toFixed(1), detailNote: "Average pages per session, bucketed by visit depth.", detail: depthCard, exportRows: () => [["Depth", "Share", "Sessions"], ...depthBuckets.map(b => [b.name, pct(b.share), String(Math.round(totalSessions * b.share / 100))])] },
        { label: "Returning visitors", v: T.returning, fmt: pct, detailNote: "Returning-vs-new split overall and by device.", detail: returningCard, exportRows: () => [["Device", "% of visits", "% returning"], ...returningByDevice.map(d => [d.name, pct(DEVICES.find(dv => dv.name === d.name)?.value ?? 0), pct(d.returning)])] },
      ];
      changes = [...movers(tiles), { tone: "warn", text: "Only 14% of visits are on mobile." }];
      // Prior-period deltas + secondary metrics for each traffic breakdown.
      // Synthetic but shaped to tell a story — the point of these drill-downs
      // is to make the data say something, not just restate the summary bars.
      const pagesRows: AnalyticsRow[] = [
        { name: "Marketplace",  value: 34, deltaPp: +2.3, secondary: "4.1%", secondaryTone: "up" },
        { name: "Quotes",       value: 22, deltaPp: +1.1, secondary: "3.2%", secondaryTone: "up" },
        { name: "Policies",     value: 15, deltaPp: -0.4, secondary: "1.9%" },
        { name: "Agencies",     value: 12, deltaPp: +0.2, secondary: "0.8%" },
        { name: "Endorsements", value:  8, deltaPp: -0.6, secondary: "1.4%" },
        { name: "Reports",      value:  5, deltaPp: -0.8, secondary: "0.2%", secondaryTone: "warn" },
        { name: "Other",        value:  4, deltaPp: -1.8, secondary: "—" },
      ];
      const sourcesRows: AnalyticsRow[] = [
        { name: "Direct",       value: 48, deltaPp: +3.1, secondary: "4.2%", secondaryTone: "up" },
        { name: "Invite email", value: 27, deltaPp: -5.2, secondary: "0.9%", secondaryTone: "warn" },
        { name: "Bookmark",     value: 14, deltaPp: +1.8, secondary: "3.5%" },
        { name: "Referral",     value:  7, deltaPp: +0.9, secondary: "6.8%", secondaryTone: "up" },
        { name: "Search",       value:  4, deltaPp: -0.6, secondary: "2.1%" },
      ];
      const devicesRows: AnalyticsRow[] = [
        { name: "Desktop", value: 82, deltaPp: +0.4, secondary: "7m 12s", secondaryTone: "up" },
        { name: "Mobile",  value: 14, deltaPp: -0.8, secondary: "2m 48s", secondaryTone: "warn" },
        { name: "Tablet",  value:  4, deltaPp: +0.4, secondary: "4m 06s" },
      ];
      const statesRows: AnalyticsRow[] = [
        { name: "California", value: 21, deltaPp: +0.9, secondary: "87 agencies", secondaryTone: "up" },
        { name: "Texas",      value: 13, deltaPp: +1.4, secondary: "52 agencies", secondaryTone: "up" },
        { name: "Florida",    value: 11, deltaPp: -0.3, secondary: "43 agencies" },
        { name: "New York",   value:  9, deltaPp: -0.6, secondary: "38 agencies" },
        { name: "Illinois",   value:  7, deltaPp: +0.2, secondary: "29 agencies" },
      ];

      const pagesDetail = (
        <AnalyticsBreakdown
          rows={pagesRows}
          c={c}
          unit="pages"
          secondaryLabel="Next-step rate"
          insight={{
            title: "Marketplace + Quotes = 56% of your attention",
            body: "The quote-funnel pages carry the book. Both are up vs. the prior 30 days. Reports views dropped 0.8pp while Other collapsed −1.8pp — users are self-navigating less, leaning on the core workflow.",
          }}
          highlights={[
            { label: "Biggest gainer", value: "Marketplace", sub: "+2.3pp of page views" },
            { label: "Core-workflow mix", value: "56%", sub: "Marketplace + Quotes" },
            { label: "Longest dwell", value: "Policies", sub: "~3m 35s per visit" },
          ]}
          benchmarks={[
            { label: "Marketplace share · you",         value: "34%", delta: "Browse-heavy",        deltaTone: "muted" },
            { label: "Marketplace share · all agencies", value: "29%", delta: "+5pp above average", deltaTone: "up" },
            { label: "Reports page share · you",         value: "5%",  delta: "vs. 9% market avg · consider training", deltaTone: "warn" },
          ]}
        />
      );
      const sourcesDetail = (
        <AnalyticsBreakdown
          rows={sourcesRows}
          c={c}
          unit="sources"
          secondaryLabel="Bind rate"
          insight={{
            tone: "warn",
            title: "Invite email dropped 5.2pp — and it already converts the worst",
            body: "Invite-email visits are falling and only 0.9% of them turn into a bound policy. Meanwhile Referral (7% of visits) binds at 6.8% — 7× the invite rate. Shift onboarding weight toward referral prompts, and audit the invite-email landing page for the drop.",
          }}
          highlights={[
            { label: "Top-converting source",  value: "Referral",     sub: "6.8% visit → bound" },
            { label: "Biggest decline",         value: "Invite email", sub: "−5.2pp vs. prev period" },
            { label: "Repeat-user share",       value: "48%",          sub: "Direct = loyal usage" },
          ]}
          benchmarks={[
            { label: "Direct share · you",             value: "48%", delta: "Healthy repeat base",   deltaTone: "up" },
            { label: "Invite conversion · you",         value: "0.9%", delta: "vs. 2.4% market avg",   deltaTone: "warn" },
            { label: "Referral conversion · you",       value: "6.8%", delta: "vs. 3.9% market avg",   deltaTone: "up" },
          ]}
        />
      );
      const devicesDetail = (
        <AnalyticsBreakdown
          rows={devicesRows}
          c={c}
          unit="devices"
          secondaryLabel="Avg session"
          insight={{
            title: "Your users are desk-based agents — mobile is not where the work happens",
            body: "Mobile accounts for only 14% of visits (vs. ~55% nationally for consumer sites). Mobile sessions average 2m 48s — less than half of desktop (7m 12s). Mobile optimizations will not move the needle; invest in desktop-first ergonomics (keyboard shortcuts, dense tables, multi-tab flows).",
          }}
          highlights={[
            { label: "Desktop dominance", value: "82%",     sub: "of all visits" },
            { label: "Mobile dwell gap",  value: "−61%",    sub: "vs. desktop session length" },
            { label: "Tablet · niche",    value: "4%",      sub: "edge case — deprioritize" },
          ]}
          benchmarks={[
            { label: "Mobile share · you",          value: "14%", delta: "vs. 55% national avg",         deltaTone: "muted" },
            { label: "Mobile session · you",         value: "2m 48s", delta: "vs. 3m 50s market avg",   deltaTone: "warn" },
            { label: "Mobile returning · you",       value: "45%", delta: "vs. 68% desktop returning",  deltaTone: "warn" },
          ]}
        />
      );
      const statesDetail = (
        <AnalyticsBreakdown
          rows={statesRows}
          c={c}
          unit="states"
          secondaryLabel="Agencies"
          insight={{
            title: "Top-5 states = 61% of traffic — concentration risk if California cools",
            body: "California alone drives 21% of visits. Texas is heating up (+1.4pp) and is the clearest growth bet — 52 agencies already active there. New York is drifting down −0.6pp; worth a touchpoint check.",
          }}
          highlights={[
            { label: "Top-5 concentration", value: "61%", sub: "of all visits" },
            { label: "Fastest-growing",     value: "Texas", sub: "+1.4pp vs. prev period" },
            { label: "Watch state",         value: "New York", sub: "−0.6pp · declining" },
          ]}
          benchmarks={[
            { label: "California share · you",   value: "21%", delta: "vs. 14% market avg",     deltaTone: "muted" },
            { label: "Multi-state agencies",     value: "47", delta: "writing in 3+ states",   deltaTone: "up" },
            { label: "Single-state agencies",    value: "193", delta: "80% are home-state only", deltaTone: "muted" },
          ]}
        />
      );

      body = (
        <div className={grid2}>
          <Card title="Most-visited pages" note="Share of page views" c={c}
            onClick={() => openDrilldown({ label: "Most-visited pages", text: `${MODULES.length} pages`, sub: "Share of page views", detailNote: "How your users spend their time in the portal — and what it means.", detail: pagesDetail })}>
            <Bars items={MODULES} fmt={pct} c={c} />
          </Card>
          <Card title="Where visits come from" note="Share of visits" c={c}
            onClick={() => openDrilldown({ label: "Traffic sources", text: `${SOURCES.length} sources`, sub: "Share of visits", detailNote: "How visitors reach the portal, and which sources actually bind policies.", detail: sourcesDetail })}>
            <Bars items={SOURCES} fmt={pct} c={c} />
          </Card>
          <Card title="Device" note="Share of visits" c={c}
            onClick={() => openDrilldown({ label: "Device split", text: `${DEVICES.length} device types`, sub: "Share of visits", detailNote: "What your users are working on, and how deep each session goes.", detail: devicesDetail })}>
            <Bars items={DEVICES} fmt={pct} c={c} />
          </Card>
          <Card title="Top states" note="Share of visits" c={c}
            onClick={() => openDrilldown({ label: "Top states", text: `${STATES.length} states`, sub: "Share of visits", detailNote: "Where your traffic is coming from — and where concentration risk sits.", detail: statesDetail })}>
            <Bars items={STATES} fmt={pct} c={c} />
          </Card>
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
    const statusLine: Change = never
      ? { tone: "warn", text: `${a.name} hasn't logged in yet. ${a.users} users were invited in ${a.since}.` }
      : lapsed
        ? { tone: "warn", text: `Lapsed. Last login was ${a.lastLogin}, so it may be worth a check-in with ${a.contact}.` }
        : { tone: "up", text: `Active. Last login ${a.lastLogin.toLowerCase()}, member since ${a.since}.` };

    if (curTab === "Overview") {
      // Rich detail reused from the Quoting tab — per-stage drop, bind-rate
      // trend, worst-drop callout — scaled to this agency's own funnel.
      const funnelDetail = <QuoteFunnelDetail steps={steps} c={c} periodLabel={rangeInfo.label.toLowerCase()} bindRate={bindRate.toFixed(1)} />;
      // LOB rank with per-line trend sparklines + delta. renderFocus still
      // uses LobFocus, but with just this agency so the drill-in stays
      // single-agency-scoped.
      const agencyLobRanked = LOB.map((l, i) => {
        const v = premium[0] * l.share;
        const prevV = (premium[1] || v) * l.share;
        const dlt = prevV > 0 ? ((v - prevV) / prevV) * 100 + [4.2, -1.8, 6.1, 9.5, -3.4, 2.1][i % 6] : 0;
        return { name: l.name, value: v, delta: dlt };
      });
      const premDetail = (
        <RankedDetail rows={agencyLobRanked} c={c} periodLabel={rangeInfo.label.toLowerCase()} valueHeader="Premium" valueFmt={prem} upLabel="lines up" downLabel="lines down" unitSingular="line" renderFocus={row => <LobFocus row={row} totalPremium={premium[0]} agencies={[a]} c={c} periodLabel={rangeInfo.label.toLowerCase()} />} />
      );
      // Named active-user roster for the Active users tile. Reuses USERS so
      // the drill-down shows real people (same source the Adoption tab uses
      // for its detailed per-agency user roster) rather than a stacked bar.
      const namedActiveUsers = USERS.filter(u => u.agency === a.name && u.logins30 > 0).sort((x, y) => y.logins30 - x.logins30);
      const activeUsersCard = (
        <Card title={`${act} users active`} note={`In ${rangeInfo.label.toLowerCase()} · ranked by logins`} c={c}>
          {namedActiveUsers.length > 0
            ? <AgencyList c={c} rows={namedActiveUsers.map(u => ({
                name: u.name,
                sub: `${u.role} · ${u.email}`,
                right: `${u.logins30} logins · ${u.lastActive.toLowerCase()}`,
                tone: "up" as const,
              }))} />
            : <div className="text-[13px] py-2" style={{ color: c.faint }}>No one from {a.name} has signed in during {rangeInfo.label.toLowerCase()}.</div>}
          {namedActiveUsers.length > 0 && namedActiveUsers.length < act && (
            <div className="text-[12px] mt-3 pt-3" style={{ color: c.faint, borderTop: `1px solid ${c.line}` }}>
              {act - namedActiveUsers.length} more active users not individually named — see Adoption › Active users for the full roster.
            </div>
          )}
        </Card>
      );
      // Written premium tile dropped — it duplicates the LOB donut in the
      // body. "Avg premium / bound" keeps the dollar story but at a different
      // altitude (per-deal efficiency vs. book composition).
      const avgPremAgency     = funnel[4][0] > 0 ? premium[0] / funnel[4][0] : 0;
      const avgPremAgencyPrev = funnel[4][1] > 0 ? premium[1] / funnel[4][1] : 0;
      tiles = [
        { label: "Quotes bound", v: funnel[4], detailNote: `${a.name}'s view-to-bind funnel in ${rangeInfo.label.toLowerCase()}. ${bindRate.toFixed(1)}% end-to-end.`, detail: funnelDetail, exportRows: () => [["Stage", "Count", "Conversion", "Dropped"], ...FUNNEL_STEPS.map((nm, i) => [nm, String(steps[i]), i === 0 ? "start" : (steps[i-1] > 0 ? `${r((steps[i]/steps[i-1])*100)}%` : "0%"), i === 0 ? "" : String(Math.max(0, steps[i-1] - steps[i]))])] },
        { label: "Avg premium / bound", v: [avgPremAgency, avgPremAgencyPrev], fmt: prem, detailNote: `Dollar size of ${a.name}'s typical bound policy. Click to see how bound policies spread across premium-size bands.`, detail: <PremiumDistributionDetail boundCount={Math.round(funnel[4][0])} totalPremium={premium[0]} avgPremium={avgPremAgency} c={c} periodLabel={rangeInfo.label.toLowerCase()} /> },
        { label: "Active users", v: [act, actPrev], sub: `of ${a.users} users`, detailNote: "How many users signed in this range.", detail: activeUsersCard },
      ];
      // Three tiles should fill the row — override the Tiles default
      // grid-cols-4 (which would leave an empty 4th cell) with grid-cols-3.
      tilesOverride = <Tiles items={tiles} c={c} onPick={setPicked} cols="lg:grid-cols-3" />;
      changes = [statusLine, ...movers(tiles).slice(0, 2)];
      // Overview body = "what's in the book." Recent policies moved to the
      // Quoting tab (that's where submissions/returned/bound live); Quote
      // funnel was already there. The LOB donut's click → per-producer
      // top-contributor breakdown answers the "who's driving that line"
      // question the dollar + share view can't.
      const overviewLobDonutItems = LOB.map(l => ({ name: l.name, value: premium[0] * l.share }));
      const overviewRoster = USERS.filter(u => u.agency === a.name);
      const overviewProducers = overviewRoster.filter(u => u.logins30 > 0).length > 0
        ? overviewRoster.filter(u => u.logins30 > 0)
        : overviewRoster;
      const overviewLobContributors = (lobName: string, lobValue: number) => {
        if (overviewProducers.length === 0) return [] as { user: typeof USERS[number]; amount: number }[];
        const weights = overviewProducers.map(u => {
          const seed = (u.name.length * 2654435761 + lobName.length * 16777619 + i * 97) >>> 0;
          const jitter = 0.6 + ((seed >>> 3) % 80) / 100;
          return Math.max(1, u.logins30) * jitter;
        });
        const sum = weights.reduce((s, w) => s + w, 0) || 1;
        return overviewProducers.map((u, idx) => ({ user: u, amount: (weights[idx] / sum) * lobValue }))
          .sort((x, y) => y.amount - x.amount);
      };
      const openOverviewLobDetail = (lobName: string, lobValue: number) => {
        const rows = overviewLobContributors(lobName, lobValue);
        const topShare = rows.length && lobValue > 0 ? (rows[0].amount / lobValue) * 100 : 0;
        const detail = (
          <Card title={`${lobName} · top contributors`} note={`${prem(lobValue)} written · ${rows.length} producer${rows.length === 1 ? "" : "s"} contributed`} c={c}>
            {rows.length > 0
              ? <AgencyList c={c} rows={rows.map(r => ({
                  name: r.user.name,
                  sub: `${r.user.role} · ${r.user.email}`,
                  right: `${prem(r.amount)} · ${lobValue > 0 ? ((r.amount / lobValue) * 100).toFixed(1) : "0.0"}%`,
                  tone: "up" as const,
                }))} />
              : <div className="text-[13px] py-2" style={{ color: c.faint }}>No active producers on this line in {rangeInfo.label.toLowerCase()}.</div>}
          </Card>
        );
        openDrilldown({
          label: `${lobName} written`,
          text: prem(lobValue),
          sub: rows[0] ? `${rows[0].user.name.split(" ")[0]} leads at ${topShare.toFixed(1)}%` : `${a.name}`,
          detailNote: `Who at ${a.name} wrote ${lobName} premium in ${rangeInfo.label.toLowerCase()}.`,
          detail,
          exportRows: () => [["Producer", "Role", "Email", "Premium", "% of LOB"], ...rows.map(r => [r.user.name, r.user.role, r.user.email, prem(r.amount), lobValue > 0 ? ((r.amount / lobValue) * 100).toFixed(1) + "%" : "0%"])],
        });
      };
      body = (
        <Card title="Written premium by line" note={`${prem(premium[0])} total · click a line to see top contributors, or the center for the full ranked list`} c={c}>
          <LobDonut
            items={overviewLobDonutItems}
            fmt={prem}
            c={c}
            size={220}
            legendCols={2}
            unit="lines"
            shortFor={(nm) => LOB_SHORT[nm] ?? nm}
            onPickTotal={() => openDrilldown({
              label: `${a.name} · written premium by line`,
              text: prem(premium[0]),
              sub: `${overviewLobDonutItems.length} lines in ${a.name}'s book`,
              detailNote: `${agencyLobRanked[0].name} leads at ${pct(agencyLobRanked[0].value / Math.max(1, premium[0]) * 100)} of this agency's book. Click any line for its top producers.`,
              detail: premDetail,
              exportRows: () => [["LOB", "Premium", "% of book", "Change vs prev"], ...agencyLobRanked.map(l => [l.name, prem(l.value), pct((l.value / Math.max(1, premium[0])) * 100), (l.delta >= 0 ? "+" : "") + l.delta.toFixed(1) + "%"])],
            })}
            onPick={(it) => openOverviewLobDetail(it.name, it.value)}
          />
        </Card>
      );
    } else if (curTab === "Adoption") {
      // Build the full per-agency user roster: real names from USERS first,
      // then deterministic synthetic teammates to reach `a.users` total. Each
      // row has concrete status/invite/activation/login fields so every tile
      // in this tab shows real people, not a generic bar.
      type UStatus = "Active" | "Activated, not active" | "Invite pending";
      type AUser = { name: string; email: string; role: string; status: UStatus; invitedOn: string; activatedOn?: string; lastLogin?: string; logins30: number; inviter: string };
      const FIRST = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Jamie", "Avery", "Quinn", "Sam", "Reese", "Devon"];
      const LAST = ["Chen", "Walker", "Nguyen", "Patel", "Brown", "Garcia", "Davis", "Rodriguez", "Wilson", "Kim", "Fisher", "Hayes"];
      const ROLES = ["Producer", "CSR", "Admin", "Marketing"];
      const daysAgoLabel = (d: number) => d === 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : d < 14 ? "1 week ago" : d < 30 ? `${Math.round(d / 7)} weeks ago` : d < 60 ? "1 month ago" : `${Math.round(d / 30)} months ago`;
      const named = USERS.filter(u => u.agency === a.name);
      const roster: AUser[] = [];
      named.forEach(u => {
        const status: UStatus = never ? "Invite pending" : u.logins30 > 0 ? "Active" : "Activated, not active";
        roster.push({ name: u.name, email: u.email, role: u.role, status, invitedOn: a.since, activatedOn: never ? undefined : a.since, lastLogin: status === "Invite pending" ? undefined : u.lastActive, logins30: u.logins30, inviter: a.contact });
      });
      // Synthetic teammates for the remainder. Seeded so every render is stable.
      // Use a multiplicative hash so (fn, ln, role) distribute evenly instead
      // of cycling through a small subset when the stride divides the pool.
      const remainder = Math.max(0, a.users - roster.length);
      const used = new Set(roster.map(u => u.name));
      for (let k = 0; k < remainder; k++) {
        const base = ((k + 1) * 2654435761 + a.name.length * 16777619 + i * 97) >>> 0;
        let fnIdx = base % FIRST.length;
        let lnIdx = (base >>> 7) % LAST.length;
        let name = `${FIRST[fnIdx]} ${LAST[lnIdx]}`;
        let attempt = 0;
        while (used.has(name) && attempt < FIRST.length * LAST.length) {
          attempt++;
          fnIdx = (fnIdx + 1) % FIRST.length;
          if (fnIdx === base % FIRST.length) lnIdx = (lnIdx + 1) % LAST.length;
          name = `${FIRST[fnIdx]} ${LAST[lnIdx]}`;
        }
        used.add(name);
        const fn = FIRST[fnIdx];
        const ln = LAST[lnIdx];
        const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@${a.name.toLowerCase().replace(/[^a-z]/g, "")}.com`;
        const role = ROLES[(base >>> 14) % ROLES.length];
        const r = (base >>> 20) % 100;
        let status: UStatus;
        let activatedOn: string | undefined;
        let lastLogin: string | undefined;
        let logins30 = 0;
        if (never) {
          status = "Invite pending";
        } else if (lapsed) {
          status = r < 70 ? "Activated, not active" : "Invite pending";
          if (status === "Activated, not active") { activatedOn = a.since; lastLogin = daysAgoLabel(45 + (r % 30)); }
        } else {
          if (r < 65)      { status = "Active";                 activatedOn = a.since; lastLogin = daysAgoLabel(r % 10); logins30 = 3 + (r % 18); }
          else if (r < 85) { status = "Activated, not active";  activatedOn = a.since; lastLogin = daysAgoLabel(24 + (r % 20)); }
          else             { status = "Invite pending"; }
        }
        roster.push({ name, email, role, status, invitedOn: a.since, activatedOn, lastLogin, logins30, inviter: a.contact });
      }

      const activeU    = roster.filter(u => u.status === "Active");
      const activatedU = roster.filter(u => u.status !== "Invite pending");
      const pendingU   = roster.filter(u => u.status === "Invite pending");
      const toneFor = (s: UStatus) => s === "Active" ? "up" as const : s === "Invite pending" ? "warn" as const : "warn" as const;

      const activatedUsersCard = (
        <Card title={`${n(activatedU.length)} of ${n(a.users)} users activated`} note={activatedU.length ? `Completed sign-up · ${pct((activatedU.length / a.users) * 100)} activation rate` : "No activations yet"} c={c}>
          <AgencyList c={c} rows={activatedU.map(u => ({
            name: u.name,
            sub: `${u.role} · ${u.email} · activated ${u.activatedOn}`,
            right: u.lastLogin ? `last login ${u.lastLogin.toLowerCase()}` : "",
            tone: toneFor(u.status),
          }))} />
        </Card>
      );
      const activeUsersCard = (
        <Card title={`${n(activeU.length)} users active`} note={`In ${rangeInfo.label.toLowerCase()} · ranked by logins`} c={c}>
          <AgencyList c={c} rows={activeU.sort((x, y) => y.logins30 - x.logins30).map(u => ({
            name: u.name,
            sub: `${u.role} · ${u.email}`,
            right: `${u.logins30} logins · ${(u.lastLogin ?? "").toLowerCase()}`,
            tone: "up" as const,
          }))} />
        </Card>
      );
      const pendingUsersCard = (
        <Card title={pendingU.length ? `${n(pendingU.length)} pending invites` : "No pending invites"} note={pendingU.length ? `Click Resend to send a fresh invite email` : "Everyone has activated"} c={c}>
          {pendingU.length > 0
            ? <PendingInvitesList c={c} inviter={a.contact} rows={pendingU.map(u => ({ name: u.name, role: u.role, email: u.email, invitedOn: u.invitedOn }))} />
            : <div className="text-[13px] py-2" style={{ color: c.faint }}>Every invited user has activated their account.</div>}
        </Card>
      );

      // Platform usage — how many of this agency's users are on Norbielink vs
      // still touching the legacy view. LEGACY_USAGE carries the agency-level
      // counts; USERS gives the named people for the drill-downs.
      const lu = LEGACY_USAGE[a.name] ?? { legacy: 0, norbielink: 0, both: 0 };
      const platformNamed = (p: UserPlatform) => USERS.filter(u => u.agency === a.name && u.platform === p);
      const nlNamed = platformNamed("norbielink");
      const legacyOnlyNamed = platformNamed("legacy");
      const bothNamed = platformNamed("both");
      const stillOnLegacy = lu.legacy + lu.both; // anyone touching legacy
      const nlOnly = lu.norbielink;
      const platformRow = (users: typeof USERS, labelFor: (u: typeof USERS[number]) => string) =>
        users.map(u => ({
          name: u.name,
          sub: `${u.role} · ${u.email}`,
          right: labelFor(u),
          tone: "up" as const,
        }));
      const nlUsersCard = (
        <Card title={`${n(nlOnly)} users on Norbielink`} note={nlNamed.length < nlOnly ? `${nlNamed.length} named · ${nlOnly - nlNamed.length} more rolled up` : "Fully migrated off legacy"} c={c}>
          {nlNamed.length > 0
            ? <AgencyList c={c} rows={platformRow(nlNamed, u => `${u.logins30} logins · ${u.lastActive.toLowerCase()}`)} />
            : <div className="text-[13px] py-2" style={{ color: c.faint }}>No named users on Norbielink yet for this agency.</div>}
        </Card>
      );
      const legacyUsersCard = (
        <Card title={stillOnLegacy ? `${n(stillOnLegacy)} users still on legacy` : "No one on legacy"} note={stillOnLegacy ? `${lu.legacy} legacy only · ${lu.both} on both` : "Entire team is on Norbielink"} c={c}>
          {stillOnLegacy > 0
            ? <AgencyList c={c} rows={[
                ...platformRow(legacyOnlyNamed, u => `legacy only · ${u.logins30} logins`),
                ...bothNamed.map(u => ({
                  name: u.name,
                  sub: `${u.role} · ${u.email}`,
                  right: `on both · ${u.logins30} logins`,
                  tone: "warn" as const,
                })),
              ]} />
            : <div className="text-[13px] py-2" style={{ color: c.faint }}>No users are still on the legacy view.</div>}
        </Card>
      );

      // Top-row tiles are intentionally empty for Agency View › Adoption:
      // the User funnel composite card below already shows invited /
      // activated / active in one place, and three single-number tiles
      // duplicated that data.
      tiles = [];
      tilesOverride = <></>;
      changes = [statusLine, pendingU.length > 0
        ? { tone: "warn", text: `${pendingU.length} of ${a.users} users haven't accepted their invite yet.` }
        : { tone: "up", text: "Every invited user has activated their account." }];
      changes = [statusLine, pendingU.length > 0
        ? { tone: "warn", text: `${pendingU.length} of ${a.users} users haven't accepted their invite yet.` }
        : { tone: "up", text: "Every invited user has activated their account." }];

      // Composite cards mirror the All-agencies Adoption view at this agency's scale.
      // Funnel splits the invited roster into Active / Inactive (activated but not
      // signed in this range) / Not activated (pending invites). Platform mix uses
      // LEGACY_USAGE counts, same denominator across the three segments.
      const RAZZ_G = "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)";
      const btnCls = "text-left rounded-md px-2 py-1 -mx-2 -my-1 block cursor-pointer transition-colors w-full";
      const hoverOn = (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.background = c.hoverBg; };
      const hoverOff = (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.style.background = "transparent"; };
      const funnelTotal = Math.max(1, a.users);
      const activeN = activeU.length;
      const inactiveN = activatedU.length - activeU.length;
      const pendingN = pendingU.length;
      const activeShare = (activeN / funnelTotal) * 100;
      const inactiveShare = (inactiveN / funnelTotal) * 100;
      const pendingShare = (pendingN / funnelTotal) * 100;
      const activeToInvited = a.users ? (activeN / a.users) * 100 : 0;
      const platformTotal = Math.max(1, nlOnly + lu.both + lu.legacy);
      const nlShare = (nlOnly / platformTotal) * 100;
      const bothShare = (lu.both / platformTotal) * 100;
      const legacyShare = (lu.legacy / platformTotal) * 100;
      const touchingNl = ((nlOnly + lu.both) / platformTotal) * 100;
      const T = (label: string, text: string, detailNote: string, detail: React.ReactNode) =>
        openDrilldown({ label, text, detailNote, detail });

      // Detail cards for the two Attention tiles at the top of the tab.
      // Status opens the full roster so the user can see who's driving the
      // agency's activity; Joined opens the wave cohort so they can compare
      // this agency to its onboarding peers.
      const statusDetailCard = (
        <Card title={`${a.name} · ${a.status}`} note={`Primary contact ${a.contact} · last login ${a.lastLogin.toLowerCase()}`} c={c}>
          <AgencyList c={c} rows={roster.map(u => ({
            name: u.name,
            sub: `${u.role} · ${u.email}`,
            right: u.status === "Active" ? `${u.logins30} logins · ${(u.lastLogin ?? "").toLowerCase()}` : u.status === "Invite pending" ? `invite sent ${u.invitedOn}` : u.lastLogin ? `last login ${u.lastLogin.toLowerCase()}` : "activated",
            tone: toneFor(u.status),
          }))} />
        </Card>
      );
      const waveCohort = AGENCIES.filter(x => x.wave === a.wave);
      const cohortDetailCard = (
        <Card title={WAVES[a.wave].long} note={`${waveCohort.length} agencies onboarded in this wave`} c={c}>
          <AgencyList c={c} rows={waveCohort.map(x => ({
            name: x.name === a.name ? `${x.name} · this agency` : x.name,
            sub: `${x.contact} · ${x.users} users invited`,
            right: x.status === "Never logged in" ? "Never signed in" : x.lastLogin,
            tone: x.status === "Active" ? "up" as const : x.status === "Never logged in" ? "warn" as const : "warn" as const,
          }))} />
        </Card>
      );

      body = (
        <>
          <div className={grid2}>
            <Attention icon={Building2} count={a.status} title="" body={`Primary contact ${a.contact} · last login ${a.lastLogin.toLowerCase()}.`} c={c}
              onClick={() => openDrilldown({ label: "Agency status", text: a.status, sub: `last login ${a.lastLogin.toLowerCase()}`, detailNote: `Full roster for ${a.name} — who's active, who's lapsed, who hasn't accepted yet.`, detail: statusDetailCard })} />
            <Attention icon={CalendarDays} count={a.since} title="joined" body={`${WAVES[a.wave].long}.`} c={c}
              onClick={() => openDrilldown({ label: `${WAVES[a.wave].name} cohort`, text: `${waveCohort.length} agencies`, sub: WAVES[a.wave].long, detailNote: `All agencies that joined in ${WAVES[a.wave].long}, with their current status.`, detail: cohortDetailCard })} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* User funnel */}
            <div className="rounded-xl p-6 h-full flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="flex items-baseline justify-between mb-5">
                <div className="text-[13.5px] font-semibold" style={{ color: c.muted }}>User funnel</div>
                <div className="text-[12.5px] font-medium" style={{ color: c.razz }}>{pct(activeToInvited)} invited → active</div>
              </div>
              <div className="flex-1 flex flex-col">
                <div className="flex-1 flex items-center">
                  <div className="flex h-10 rounded-lg overflow-hidden w-full" style={{ border: `1px solid ${c.line}` }}>
                    {activeShare > 0 && <button type="button" title="Active users" onClick={() => T("Active users", n(activeN), `Users who signed in during ${rangeInfo.label.toLowerCase()}.`, activeUsersCard)} className="flex items-center justify-center text-[12px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${activeShare}%`, background: RAZZ_G, border: 0 }}>{activeShare >= 10 ? n(activeN) : ""}</button>}
                    {inactiveShare > 0 && <button type="button" title="Inactive users" onClick={() => T("Inactive users", n(inactiveN), "Activated but no sign-in in this range.", activatedUsersCard)} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${inactiveShare}%`, background: c.razzLight, color: c.heading, border: 0 }}>{inactiveShare >= 10 ? n(inactiveN) : ""}</button>}
                    {pendingShare > 0 && <button type="button" title="Pending invites" onClick={() => T("Pending invites", n(pendingN), `Users invited by ${a.contact} who haven't accepted yet.`, pendingUsersCard)} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${pendingShare}%`, background: c.track, color: c.muted, border: 0 }}>{pendingShare >= 10 ? n(pendingN) : ""}</button>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <button type="button" onClick={() => T("Active users", n(activeN), `Users who signed in during ${rangeInfo.label.toLowerCase()}.`, activeUsersCard)} className={`${btnCls} text-left`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-start" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: RAZZ_G }} />Active
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight pl-3.5" style={{ color: c.heading }}>{n(activeN)}</div>
                    <div className="text-[11.5px] pl-3.5" style={{ color: c.faint }}>{pct(activeShare)}</div>
                  </button>
                  <button type="button" onClick={() => T("Inactive users", n(inactiveN), "Activated but no sign-in in this range.", activatedUsersCard)} className={`${btnCls} text-center`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-center" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.razzLight }} />Inactive
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(inactiveN)}</div>
                    <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(inactiveShare)}</div>
                  </button>
                  <button type="button" onClick={() => T("Pending invites", n(pendingN), `Users invited by ${a.contact} who haven't accepted yet.`, pendingUsersCard)} className={`${btnCls} text-right`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-end" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.track, border: `1px solid ${c.line}` }} />Not activated
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(pendingN)}</div>
                    <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(pendingShare)}</div>
                  </button>
                </div>
              </div>
            </div>

            {/* Platform mix */}
            <div className="rounded-xl p-6 h-full flex flex-col" style={{ background: c.card, border: `1px solid ${c.line}` }}>
              <div className="flex items-baseline justify-between mb-5">
                <div className="text-[13.5px] font-semibold" style={{ color: c.muted }}>Platform mix</div>
                <div className="text-[12.5px] font-medium" style={{ color: c.razz }}>{pct(touchingNl)} touching Norbielink</div>
              </div>
              <div className="flex-1 flex flex-col">
                <div className="flex-1 flex items-center">
                  <div className="flex h-10 rounded-lg overflow-hidden w-full" style={{ border: `1px solid ${c.line}` }}>
                    {nlShare > 0 && <button type="button" title="On Norbielink" onClick={() => T("On Norbielink", n(nlOnly), "Users fully migrated to Norbielink.", nlUsersCard)} className="flex items-center justify-center text-[12px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${nlShare}%`, background: RAZZ_G, border: 0 }}>{nlShare >= 10 ? n(nlOnly) : ""}</button>}
                    {bothShare > 0 && <button type="button" title="On both" onClick={() => T("On both", n(lu.both), "Users touching both Norbielink and the legacy view.", legacyUsersCard)} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${bothShare}%`, background: c.razzLight, color: c.heading, border: 0 }}>{bothShare >= 10 ? n(lu.both) : ""}</button>}
                    {legacyShare > 0 && <button type="button" title="Still on legacy" onClick={() => T("Still on legacy", n(stillOnLegacy), `${lu.legacy} legacy only · ${lu.both} on both.`, legacyUsersCard)} className="flex items-center justify-center text-[12px] font-semibold cursor-pointer transition-opacity hover:opacity-85" style={{ width: `${legacyShare}%`, background: c.track, color: c.muted, border: 0 }}>{legacyShare >= 10 ? n(lu.legacy) : ""}</button>}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <button type="button" onClick={() => T("On Norbielink", n(nlOnly), "Users fully migrated to Norbielink.", nlUsersCard)} className={`${btnCls} text-left`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-start" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: RAZZ_G }} />Norbielink
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight pl-3.5" style={{ color: c.heading }}>{n(nlOnly)}</div>
                    <div className="text-[11.5px] pl-3.5" style={{ color: c.faint }}>{pct(nlShare)}</div>
                  </button>
                  <button type="button" onClick={() => T("On both", n(lu.both), "Users touching both Norbielink and the legacy view.", legacyUsersCard)} className={`${btnCls} text-center`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-center" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.razzLight }} />Both
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(lu.both)}</div>
                    <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(bothShare)}</div>
                  </button>
                  <button type="button" onClick={() => T("Still on legacy", n(stillOnLegacy), `${lu.legacy} legacy only · ${lu.both} on both.`, legacyUsersCard)} className={`${btnCls} text-right`} onMouseEnter={hoverOn} onMouseLeave={hoverOff}>
                    <div className="flex items-center gap-1.5 text-[11px] justify-end" style={{ color: c.faint }}>
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: c.track, border: `1px solid ${c.line}` }} />Legacy
                    </div>
                    <div className="text-[15px] font-bold tabular-nums leading-tight" style={{ color: c.heading }}>{n(lu.legacy)}</div>
                    <div className="text-[11.5px]" style={{ color: c.faint }}>{pct(legacyShare)}</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <Card title="Users" note={`${a.users} invited · ${activeU.length} active · ${pendingU.length} pending`} c={c}>
            <AgencyList c={c} rows={roster.map(u => ({
              name: u.name,
              sub: `${u.role} · ${u.email}`,
              right: u.status === "Active" ? `${u.logins30} logins · ${(u.lastLogin ?? "").toLowerCase()}` : u.status === "Invite pending" ? `invite sent ${u.invitedOn}` : u.lastLogin ? `last login ${u.lastLogin.toLowerCase()}` : "activated",
              tone: toneFor(u.status),
            }))} />
          </Card>
        </>
      );
    } else if (curTab === "Quoting") {
      const premByLob = (
        <Card title="Written premium by line" note={`${prem(premium[0])} total`} c={c}>
          <LobDonut items={LOB.map(l => ({ name: l.name, value: premium[0] * l.share }))} fmt={prem} c={c} unit="lines" />
        </Card>
      );
      // Synthetic per-policy records, seeded from the agency name + index so
      // the same list renders every time. The pool is large enough to cover
      // the submission count; each record gets a status derived from its slot
      // (first `boundCount` are bound, next `returnedCount - boundCount` are
      // quoted, remainder are submitted-only) so the three Quoting tiles can
      // each drill into the matching subset.
      const submissions = Math.max(0, Math.round(funnel[2][0]));
      const returnedCount = Math.max(0, Math.round(funnel[3][0]));
      const boundCount   = Math.max(0, Math.round(funnel[4][0]));
      const CLIENT_FIRST = ["Harbor", "Cedar", "Pine", "Blue", "Granite", "Sunset", "Lakeside", "Northwind", "Summit", "Ridge", "Meadow", "Bay", "Vista", "Oak", "Highland", "River"];
      const CLIENT_LAST  = ["Builders", "Logistics", "Dental", "Family Trust", "Realty", "Automotive", "Marketing", "Café", "Fitness", "Construction", "Boutique", "Studio", "Clinic", "Workshop", "Trading", "Partners"];
      const policyRows = Array.from({ length: submissions }, (_, k) => {
        const base = ((k + 1) * 2654435761 + a.name.length * 16777619 + i * 97) >>> 0;
        const fn = CLIENT_FIRST[base % CLIENT_FIRST.length];
        const ln = CLIENT_LAST[(base >>> 7) % CLIENT_LAST.length];
        const lob = LOB[(base >>> 14) % LOB.length];
        // Premium band driven by LOB average: agency book × LOB share, split
        // across the policies in that LOB. Values are in fractional millions
        // (so prem(0.025) → "$25K"), with ±50% jitter per policy.
        const baseBand = Math.max(0.001, (premium[0] * lob.share) / Math.max(1, boundCount || returnedCount || submissions));
        const jitter = 0.5 + ((base >>> 20) % 100) / 100;
        const premium$ = baseBand * jitter;
        const daysAgo = (base >>> 22) % 30;
        const stage = k < boundCount ? "Bound" : k < returnedCount ? "Quoted" : "Submitted";
        return { client: `${fn} ${ln}`, lob: lob.name, premium$: premium$, daysAgo, stage };
      });
      const dateLabel = (d: number) => d === 0 ? "today" : d === 1 ? "yesterday" : d < 7 ? `${d} days ago` : d < 14 ? "1 week ago" : d < 30 ? `${Math.round(d / 7)} weeks ago` : "1 month ago";
      const policyList = (rows: typeof policyRows, titleTxt: string, note: string) => (
        <Card title={titleTxt} note={note} c={c}>
          {rows.length > 0
            ? <AgencyList c={c} rows={rows.sort((x, y) => x.daysAgo - y.daysAgo).map(r => ({
                name: r.client,
                sub: `${r.lob} · ${dateLabel(r.daysAgo)}`,
                right: r.stage === "Submitted" ? "awaiting carrier" : prem(r.premium$),
                tone: r.stage === "Bound" ? ("up" as const) : r.stage === "Quoted" ? ("warn" as const) : ("warn" as const),
              }))} />
            : <div className="text-[13px] py-2" style={{ color: c.faint }}>No records in {rangeInfo.label.toLowerCase()}.</div>}
        </Card>
      );
      const submissionsCard = policyList(policyRows, `${submissions} submissions`, `All applications started by ${a.name} in ${rangeInfo.label.toLowerCase()}`);
      const returnedCardList = policyList(policyRows.filter(r => r.stage !== "Submitted"), `${returnedCount} quotes returned`, `${pct(submissions ? (returnedCount / submissions) * 100 : 0)} of submissions got a quote back`);
      const boundCardList = policyList(policyRows.filter(r => r.stage === "Bound"), `${boundCount} policies bound`, `${bindRate.toFixed(1)}% bind rate · ${prem(policyRows.filter(r => r.stage === "Bound").reduce((s, r) => s + r.premium$, 0))} in written premium`);
      const policyExport = (filter: (r: typeof policyRows[number]) => boolean) => () => {
        const header = ["Client", "Line of business", "Premium", "Days ago", "Stage"];
        return [header, ...policyRows.filter(filter).map(r => [r.client, r.lob, r.stage === "Submitted" ? "" : prem(r.premium$), String(r.daysAgo), r.stage])];
      };
      // Tiles used to be Submissions / Returned / Bound / Written premium —
      // the first three are literally the funnel rows below, the fourth has
      // no matching card on this tab (Written premium is Overview's donut).
      // Swap in Bind rate + Avg premium / bound so the row carries dimensions
      // the funnel can't: conversion quality and dollar-per-deal efficiency.
      const aBindRateNow   = steps[0] > 0 ? (steps[4] / steps[0]) * 100 : 0;
      const aBindRatePrev  = funnel[0][1] > 0 ? (funnel[4][1] / funnel[0][1]) * 100 : 0;
      const aAvgPremNow    = funnel[4][0] > 0 ? premium[0] / funnel[4][0] : 0;
      const aAvgPremPrev   = funnel[4][1] > 0 ? premium[1] / funnel[4][1] : 0;
      tiles = [
        { label: "Bind rate", v: [aBindRateNow, aBindRatePrev], fmt: (x) => `${x.toFixed(1)}%`, detailNote: `${a.name}'s view-to-bind rate. Portfolio avg is ${portalBind.toFixed(1)}%.`, detail: boundCardList },
        { label: "Avg premium / bound", v: [aAvgPremNow, aAvgPremPrev], fmt: prem, detailNote: `Dollar size of ${a.name}'s typical bound policy. Click to see how bound policies spread across premium-size bands.`, detail: <PremiumDistributionDetail boundCount={Math.round(funnel[4][0])} totalPremium={premium[0]} avgPremium={aAvgPremNow} c={c} periodLabel={rangeInfo.label.toLowerCase()} /> },
        { label: "Written premium", v: premium, fmt: prem, detailNote: `${a.name}'s total bound premium in ${rangeInfo.label.toLowerCase()}.`, detail: premByLob, exportRows: policyExport(r => r.stage === "Bound") },
      ];
      tilesOverride = <Tiles items={tiles} c={c} onPick={setPicked} cols="lg:grid-cols-3" />;
      changes = steps[0] > 0
        ? [...movers(tiles), { tone: bindRate >= portalBind ? "up" : "warn", text: `Bind rate is ${bindRate.toFixed(1)}%. The average across all agencies is ${portalBind.toFixed(1)}%.` }]
        : [{ tone: "warn", text: `No quoting activity in ${rangeInfo.label.toLowerCase()}.` }];
      // Quoting = the funnel + what actually got bound. "Written premium by
      // line" lives on Overview as a donut (same book-composition story, no
      // reason to repeat it here). Recent policies bound moved from Overview
      // to here because this is the tab whose tiles already count submissions
      // / returned / bound — the closed-this-period list belongs with them.
      const bound = policyRows.filter(r => r.stage === "Bound").sort((x, y) => x.daysAgo - y.daysAgo);
      const boundPremiumTotal = bound.reduce((s, r) => s + r.premium$, 0);
      // Per-producer breakdown for this agency. Scale per-producer quote
      // counts so they sum to roughly the agency's submission volume.
      const aHashStr = (s: string) => {
        let h = 2166136261 >>> 0;
        for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; }
        return h >>> 0;
      };
      const agencyProducers = USERS.filter(u => u.agency === a.name && (u.role === "Producer" || u.role === "Principal"));
      const agencyProducerRows = (() => {
        if (agencyProducers.length === 0 || submissions === 0) return [];
        const raws = agencyProducers.map(u => {
          const seed = aHashStr(u.email + u.name);
          const rawQuotes = 1 + (seed % 10);
          const bindRatePct = 5.5 + ((seed >>> 7) % 90) / 10;
          const avgPremium = (6500 + ((seed >>> 13) % 24000)) / 1_000_000;
          return { u, rawQuotes, bindRatePct, avgPremium };
        });
        const rawSum = raws.reduce((s, r) => s + r.rawQuotes, 0);
        const scale = submissions / Math.max(1, rawSum);
        return raws.map(({ u, rawQuotes, bindRatePct, avgPremium }) => {
          const quotesMade = Math.max(1, Math.round(rawQuotes * scale));
          const boundCount = Math.round(quotesMade * bindRatePct / 100);
          const writtenPremium = boundCount * avgPremium;
          return { user: u, quotesMade, bindRatePct, avgPremium, boundCount, writtenPremium };
        }).sort((x, y) => y.writtenPremium - x.writtenPremium);
      })();
      const agencyAvgBindRate = agencyProducerRows.length > 0
        ? agencyProducerRows.reduce((s, r) => s + r.bindRatePct, 0) / agencyProducerRows.length
        : 0;
      body = (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="Quote funnel" note={`${bindRate.toFixed(1)}% vs. ${portalBind.toFixed(1)}% average · Marketplace-origin path`} c={c}>
            <div className="flex-1 flex flex-col justify-center py-2">
              <div className="space-y-5">
                {FUNNEL_STEPS.map((nm, i) => {
                  const widthPct = steps[0] > 0 ? (steps[i] / steps[0]) * 100 : 0;
                  return (
                    <div key={nm} className="grid items-center gap-4" style={{ gridTemplateColumns: "170px minmax(0,1fr) 65px 60px" }}>
                      <span className="text-[13px] truncate" style={{ color: c.text }}>{nm}</span>
                      <span className="h-3.5 rounded" style={{ background: c.track }} title={`${nm}: ${n(steps[i])}`}>
                        <span className="block h-full rounded" style={{ width: `${Math.max(widthPct, 2)}%`, background: c.razz }} />
                      </span>
                      <span className="tabular-nums text-[13.5px] font-semibold text-right" style={{ color: c.heading }}>{n(steps[i])}</span>
                      <span className="text-[12px] text-right" style={{ color: c.faint }}>{i === 0 ? "start" : steps[i - 1] > 0 ? `${Math.round((steps[i] / steps[i - 1]) * 100)}% on` : "—"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-auto pt-3 flex items-center gap-x-4 gap-y-1 flex-wrap text-[12.5px]" style={{ borderTop: `1px solid ${c.line}`, color: c.faint }}>
              <span style={{ color: c.heading, fontWeight: 600 }}>Via:</span>
              {QUOTE_SOURCES.map((s, idx) => (
                <span key={s.name} className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full" style={{ background: ["rgb(92,46,212)", "rgb(166,20,195)", "rgb(217,137,230)", "rgb(240,211,245)"][idx] }} />
                  <span style={{ color: c.text }}>{s.name}</span>
                  <span className="tabular-nums" style={{ color: c.heading, fontWeight: 600 }}>{Math.round(submissions * s.share)}</span>
                  <span style={{ color: c.faint }}>({Math.round(s.share * 100)}%)</span>
                </span>
              ))}
            </div>
          </Card>
          {agencyProducerRows.length > 0 && (
            <Card title="Top producers" note={`${agencyProducerRows.length} at ${a.name} · ${n(agencyProducerRows.reduce((s, r) => s + r.quotesMade, 0))} quotes · ${prem(agencyProducerRows.reduce((s, r) => s + r.writtenPremium, 0))} written`} c={c}>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-4 px-2 pb-1.5 text-[10.5px] uppercase font-semibold" style={{ color: c.faint, letterSpacing: "0.06em", borderBottom: `1px solid ${c.line}` }}>
                  <span style={{ width: 170 }} className="min-w-0">Producer</span>
                  <div className="flex items-center gap-6">
                    <span style={{ width: 50 }} className="text-center">Quotes</span>
                    <span style={{ width: 60 }} className="text-center">Bind</span>
                    <span style={{ width: 65 }} className="text-right">Written</span>
                  </div>
                </div>
                {agencyProducerRows.slice(0, 5).map((r, i) => {
                  const rateDelta = r.bindRatePct - agencyAvgBindRate;
                  return (
                    <div key={r.user.email} className="w-full flex items-center justify-between gap-4 rounded-lg px-2 py-2 text-left"
                      style={{ borderTop: i > 0 ? `1px dashed ${c.line}` : undefined }}>
                      <div className="min-w-0" style={{ width: 170 }}>
                        <div className="truncate text-[13.5px] font-medium" style={{ color: c.heading }}>{r.user.name}</div>
                        <div className="truncate text-[11.5px]" style={{ color: c.faint }}>{r.user.role}</div>
                      </div>
                      <div className="flex items-center gap-6">
                        <span style={{ width: 50, color: c.text }} className="tabular-nums text-[13px] text-center">{r.quotesMade}</span>
                        <span style={{ width: 60, color: rateDelta >= 0 ? c.up : c.down, fontWeight: 600 }} className="tabular-nums text-[12.5px] text-center">{r.bindRatePct.toFixed(1)}%</span>
                        <span style={{ width: 65, color: c.heading }} className="tabular-nums text-[13px] text-right font-semibold">{prem(r.writtenPremium)}</span>
                      </div>
                    </div>
                  );
                })}
                {agencyProducerRows.length > 5 && (
                  <div className="pt-2 text-[12px] font-medium" style={{ color: c.razz }}>
                    See all {agencyProducerRows.length} producers →
                  </div>
                )}
              </div>
            </Card>
          )}
          </div>
          <Card title="Recent policies bound" note={`${bound.length} in ${rangeInfo.label.toLowerCase()} · ${prem(boundPremiumTotal)} written`} c={c}
            onClick={() => openDrilldown({ label: "Bound policies", text: n(bound.length), sub: `${prem(boundPremiumTotal)} in written premium`, detailNote: `All policies bound by ${a.name} in ${rangeInfo.label.toLowerCase()}, ranked most recent first.`, detail: boundCardList, exportRows: policyExport(r => r.stage === "Bound") })}>
            {bound.length > 0
              ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-1">
                  {bound.slice(0, 6).map((p, k) => (
                    <div key={k} className="flex items-center justify-between gap-3 text-[13px]">
                      <div className="min-w-0">
                        <div className="truncate font-medium" style={{ color: c.heading }}>{p.client}</div>
                        <div className="text-[11.5px]" style={{ color: c.faint }}>{p.lob} · {dateLabel(p.daysAgo)}</div>
                      </div>
                      <span className="tabular-nums font-semibold flex-shrink-0" style={{ color: c.razz }}>{prem(p.premium$)}</span>
                    </div>
                  ))}
                  {bound.length > 6 && (
                    <div className="text-[12px] pt-2 sm:col-span-2" style={{ color: c.faint }}>+ {bound.length - 6} more · click to see all</div>
                  )}
                </div>
              : <div className="text-[13px] py-2" style={{ color: c.faint }}>No policies bound in {rangeInfo.label.toLowerCase()}.</div>}
          </Card>
        </>
      );
    } else {
      if (pro) {
        const agencyUsers = USERS.filter(u => u.agency === a.name);
        // Per-tool actual usage for this agency. Volume scales with the
        // agency's own active-user count times each tool's industry-wide
        // intensity (active agencies / total subscribers), so busier agencies
        // on heavily-used tools get bigger numbers. Top users for each tool
        // are a deterministic pick from the agency's active roster so the
        // same person doesn't always show up first — order is seeded by the
        // tool name. This card is what ProSuite member agencies actually
        // care about: "how much did my team get out of each tool this month,
        // and who's driving it".
        const activeAgencyRoster = agencyUsers.filter(u => u.logins30 > 0).sort((x, y) => y.logins30 - x.logins30);
        const toolUsage = pro.tools.map((toolName) => {
          const tool = PRO_TOOLS.find(t => t.name === toolName)!;
          const unit = TOOL_UNITS[toolName] ?? { singular: "use", plural: "uses" };
          const seedBase = (toolName.length * 2654435761 + a.name.length * 16777619 + i * 97) >>> 0;
          const perUser  = 3 + ((seedBase >>> 3) % 18);
          const intensity = tool.active / Math.max(1, tool.agencies);
          const volume   = Math.max(1, Math.round(Math.max(1, act) * perUser * intensity));
          const prev     = Math.max(1, Math.round(volume * (0.82 + ((seedBase >>> 11) % 36) / 100)));
          const delta    = ((volume - prev) / prev) * 100;
          const rotated  = activeAgencyRoster.length
            ? [...activeAgencyRoster.slice((seedBase >>> 17) % activeAgencyRoster.length),
               ...activeAgencyRoster.slice(0, (seedBase >>> 17) % activeAgencyRoster.length)]
            : [];
          const nTop = Math.max(1, Math.min(rotated.length, 2 + ((seedBase >>> 19) % 2)));
          const weights = Array.from({ length: nTop }, (_, u) => (nTop - u) * 2 + 1);
          const wSum = weights.reduce((s, w) => s + w, 0);
          const topUsers = rotated.slice(0, nTop).map((u, ui) => ({
            user: u,
            count: Math.max(1, Math.round((volume * weights[ui]) / wSum)),
          }));
          return { tool, unit, volume, prev, delta, topUsers };
        }).sort((x, y) => y.volume - x.volume);
        const maxVolume = Math.max(1, ...toolUsage.map(t => t.volume));
        const totalEvents = toolUsage.reduce((s, t) => s + t.volume, 0);
        const toolsUsageCard = (
          <Card title="ProSuite tool usage" note={`${n(totalEvents)} events from your ${act} active user${act === 1 ? "" : "s"} in ${rangeInfo.label.toLowerCase()}`} c={c}>
            {toolUsage.length === 0
              ? <div className="text-[13px] py-2" style={{ color: c.faint }}>No tools subscribed yet.</div>
              : <div className="space-y-5">
                  {toolUsage.map(({ tool, unit, volume, delta, topUsers }, ti) => (
                    <div key={ti} className="pb-4" style={{ borderBottom: ti < toolUsage.length - 1 ? `1px solid ${c.line}` : "none" }}>
                      <div className="flex items-baseline justify-between gap-3 mb-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold truncate" style={{ color: c.heading }}>{tool.name}</div>
                          <div className="text-[12px]" style={{ color: c.faint }}>{n(volume)} {volume === 1 ? unit.singular : unit.plural} · {topUsers.length} user{topUsers.length === 1 ? "" : "s"} driving it</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-[20px] font-bold tabular-nums leading-none" style={{ color: c.heading }}>{n(volume)}</div>
                          <div className="text-[11.5px] font-medium mt-1" style={{ color: delta >= 0 ? c.up : c.down }}>
                            {delta >= 0 ? "↑" : "↓"} {Math.abs(delta).toFixed(1)}% vs prev
                          </div>
                        </div>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden mb-2.5" style={{ background: c.track }}>
                        <div className="h-full rounded-full" style={{ width: `${(volume / maxVolume) * 100}%`, background: "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)" }} />
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
                        {topUsers.map((tu, uk) => (
                          <span key={uk}>
                            <span style={{ color: c.heading, fontWeight: 500 }}>{tu.user.name.split(" ")[0]} {tu.user.name.split(" ").slice(1).map(w => w[0]).join(".")}.</span>
                            <span style={{ color: c.faint }}> · {n(tu.count)} {tu.count === 1 ? unit.singular : unit.plural}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
            }
          </Card>
        );
        // Member-since tile detail: compact history + usage snapshot in
        // place of the old "open the tile to add tools" filler.
        const historyCard = (
          <Card title={`${a.name} · ProSuite history`} note={`Member since ${pro.since}`} c={c}>
            <div className="space-y-2 text-[13px]" style={{ color: c.text }}>
              <div><span style={{ color: c.heading, fontWeight: 600 }}>{pro.since}</span> — subscribed to ProSuite</div>
              <div><span style={{ color: c.heading, fontWeight: 600 }}>{pro.tools.length} tool{pro.tools.length === 1 ? "" : "s"}</span> active: {pro.tools.join(", ") || "none yet"}</div>
              <div><span style={{ color: c.heading, fontWeight: 600 }}>{n(totalEvents)} events</span> across all tools in {rangeInfo.label.toLowerCase()}</div>
            </div>
          </Card>
        );
        // Named ProSuite users at this agency, each with how many tool events
        // they drove this period (vs the old "list of tool names" sidebar).
        const userEventTotal = (u: typeof USERS[number]) => toolUsage.reduce((s, t) => s + (t.topUsers.find(tu => tu.user.name === u.name)?.count ?? 0), 0);
        const usersCard = (
          <Card title={agencyUsers.length ? `${agencyUsers.length} ProSuite users at ${a.name}` : "ProSuite users"} note={agencyUsers.length ? `Ranked by tool events in ${rangeInfo.label.toLowerCase()}` : `${a.users} total at ${a.name}`} c={c}>
            {agencyUsers.length > 0
              ? <AgencyList c={c} rows={agencyUsers.map(u => ({ u, ev: userEventTotal(u) }))
                  .sort((x, y) => y.ev - x.ev)
                  .map(({ u, ev }) => ({
                    name: u.name,
                    sub: `${u.role} · ${u.email}`,
                    right: ev > 0 ? `${n(ev)} tool event${ev === 1 ? "" : "s"}` : u.logins30 > 0 ? "active, no tool events" : "not active this period",
                    tone: ev > 0 ? ("up" as const) : ("warn" as const),
                  }))} />
              : <div className="text-[13px] py-2" style={{ color: c.faint }}>No individually named users on ProSuite for this agency yet.</div>}
          </Card>
        );
        tiles = [
          { label: "Member since", text: pro.since, detailNote: `ProSuite subscription history for ${a.name}.`, detail: historyCard },
          { label: "Tools in use", text: `${pro.tools.length} of ${PRO_TOOLS.length}`, detailNote: `Real usage per tool this ${rangeInfo.label.toLowerCase()}, with the people driving each.`, detail: toolsUsageCard },
          { label: "Users", text: n(a.users), detailNote: "People on ProSuite at this agency, ranked by tool events this period.", detail: usersCard },
          { label: "Active users", text: n(act), detailNote: `Users with activity in ${rangeInfo.label.toLowerCase()}.`, detail: usersCard },
        ];
        const topTool = toolUsage[0];
        const unused = PRO_TOOLS.filter(t => !pro.tools.includes(t.name));
        changes = [
          { tone: "up", text: `ProSuite member since ${pro.since}, ${n(totalEvents)} tool event${totalEvents === 1 ? "" : "s"} in ${rangeInfo.label.toLowerCase()}.` },
          ...(topTool ? [{ tone: "up" as const, text: `${topTool.tool.name} is top at ${n(topTool.volume)} ${topTool.volume === 1 ? topTool.unit.singular : topTool.unit.plural}, driven mostly by ${topTool.topUsers[0]?.user.name.split(" ")[0] ?? "the team"}.` }] : []),
          ...(unused.length ? [{ tone: "warn" as const, text: `Not using ${unused[0].name} yet — most comparable agencies do.` }] : []),
        ];
        body = toolsUsageCard;
      } else {
        const topToolsCard = (
          <Card title="Top ProSuite tools members use" note="Across all members" c={c}>
            <Bars items={PRO_TOOLS.map(t => ({ name: t.name, value: t.agencies, sub: `${t.users} users` }))} c={c} />
          </Card>
        );
        // Named rosters for the non-member tiles. Users → everyone from the
        // named USERS list for this agency; Active users → the subset who
        // logged in during the window. Status → a details card with the same
        // fields as the Overview Status tile.
        const nonMemberUsers = USERS.filter(u => u.agency === a.name);
        const nonMemberActive = nonMemberUsers.filter(u => u.logins30 > 0).sort((x, y) => y.logins30 - x.logins30);
        const nonMemberUsersCard = (
          <Card title={`${a.users} users at ${a.name}`} note={nonMemberUsers.length < a.users ? `${nonMemberUsers.length} named · ${a.users - nonMemberUsers.length} rolled up` : "All accounted for"} c={c}>
            {nonMemberUsers.length > 0
              ? <AgencyList c={c} rows={nonMemberUsers.map(u => ({
                  name: u.name,
                  sub: `${u.role} · ${u.email}`,
                  right: u.logins30 > 0 ? `${u.logins30} logins` : "no recent activity",
                  tone: u.logins30 > 0 ? ("up" as const) : ("warn" as const),
                }))} />
              : <div className="text-[13px] py-2" style={{ color: c.faint }}>No individually named users for this agency yet.</div>}
          </Card>
        );
        const nonMemberActiveCard = (
          <Card title={`${act} users active`} note={`In ${rangeInfo.label.toLowerCase()} · ranked by logins`} c={c}>
            {nonMemberActive.length > 0
              ? <AgencyList c={c} rows={nonMemberActive.map(u => ({
                  name: u.name,
                  sub: `${u.role} · ${u.email}`,
                  right: `${u.logins30} logins · ${u.lastActive.toLowerCase()}`,
                  tone: "up" as const,
                }))} />
              : <div className="text-[13px] py-2" style={{ color: c.faint }}>No one from {a.name} has signed in during {rangeInfo.label.toLowerCase()}.</div>}
          </Card>
        );
        const statusCard = (
          <Card title="Agency status" note={a.status} c={c}>
            <div className="text-[14px] space-y-2" style={{ color: c.text }}>
              <div>Last login: <span style={{ color: c.heading, fontWeight: 600 }}>{a.lastLogin}</span></div>
              <div>Member since: <span style={{ color: c.heading, fontWeight: 600 }}>{a.since}</span></div>
              <div>Wave: <span style={{ color: c.heading, fontWeight: 600 }}>{WAVES[a.wave].long}</span></div>
              <div>Primary contact: <span style={{ color: c.heading, fontWeight: 600 }}>{a.contact}</span></div>
              <div className="pt-2 mt-2 text-[12px]" style={{ color: c.faint, borderTop: `1px solid ${c.line}` }}>Not on ProSuite — most members use Outmarket and NowCerts.</div>
            </div>
          </Card>
        );
        tiles = [
          { label: "Member", text: "No", detailNote: `${a.name} isn't on ProSuite yet — top tools members use.`, detail: topToolsCard },
          { label: "Users", text: n(a.users), detailNote: "Everyone at this agency, with recent activity.", detail: nonMemberUsersCard },
          { label: "Active users", text: n(act), detailNote: `Users with activity in ${rangeInfo.label.toLowerCase()}.`, detail: nonMemberActiveCard },
          { label: "Status", text: a.status === "Never logged in" ? "Never" : a.status, detailNote: `Last login: ${a.lastLogin}.`, detail: statusCard },
        ];
        changes = [{ tone: "warn", text: `${a.name} isn't on ProSuite. Outmarket and NowCerts are the most-used tools among members.` }];
        // Non-member body used to render a big Bars chart of "top ProSuite
        // tools members use" — basically an upsell catalog in a report. The
        // tiles above already cover the one useful thing about this agency
        // (their active-user roster); the catalog is still one click away
        // from the Member tile's drill-down (topToolsCard).
        body = (
          <div className="rounded-xl px-5 sm:px-6 py-5" style={{ background: c.card, border: `1px solid ${c.line}` }}>
            <div className="text-[14px] font-semibold mb-1" style={{ color: c.heading }}>{a.name} isn't on ProSuite yet</div>
            <div className="text-[13px]" style={{ color: c.muted }}>Once subscribed, this tab shows per-tool usage for the team — searches run in Outmarket, certs issued from NowCerts, leads received, and so on. Open the Member tile above to see what members currently use.</div>
          </div>
        );
      }
    }
  }

  const q = query.trim().toLowerCase();
  const matches = AGENCIES.map((a, i) => ({ a, i })).filter(x => !q || `${x.a.name} ${x.a.contact}`.toLowerCase().includes(q));
  const pickScope = (s: Scope) => { setScope(s); setScopeOpen(false); setQuery(""); };
  const sameScope = (s: Scope) => JSON.stringify(s) === JSON.stringify(scope);

  // Export: both CSV and PDF export ONLY the current report's data (current
  // tab + scope + range), never the surrounding portal chrome.
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // CSV: metadata header, summary table of the current tab's tiles, then one
  // detail block per tile that has an exportRows() payload.
  const exportCsv = () => {
    const esc = (x: unknown) => `"${String(x ?? "").replace(/"/g, '""')}"`;
    const row = (cells: (string | number)[]) => cells.map(esc).join(",");
    const lines: string[] = [];
    lines.push(row(["Norbielink portal report"]));
    lines.push(row(["Scope", scopeLabel]));
    lines.push(row(["Section", curTab]));
    lines.push(row(["Period", rangeInfo.label]));
    lines.push(row(["Generated", new Date().toLocaleString()]));
    lines.push("");
    lines.push(row(["SUMMARY"]));
    lines.push(row(["Metric", "Current", "Previous", "Change %", "Note"]));
    tiles.forEach(t => {
      const cur = t.text ?? (t.v ? (t.fmt ?? n)(t.v[0]) : "");
      const prev = t.v && t.v[1] > 0 ? (t.fmt ?? n)(t.v[1]) : "";
      const ch = t.v && t.v[1] > 0 ? `${delta(t.v).toFixed(1)}%` : "";
      lines.push(row([t.label, cur, prev, ch, t.detailNote ?? ""]));
    });
    tiles.forEach(t => {
      if (!t.exportRows) return;
      const rows = t.exportRows();
      if (rows.length === 0) return;
      lines.push("");
      lines.push(row([`DETAIL — ${t.label}`]));
      rows.forEach(r => lines.push(row(r)));
    });
    const csv = lines.join("\n");
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `norbielink_${slug(scopeLabel)}_${slug(curTab)}_${range}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  // Excel: a branded HTML-table document saved as .xls. Excel/Numbers/Sheets
  // all open it natively, with real cell borders, bold headers, and the same
  // razz accents as the PDF — no library dependency required.
  const exportExcel = () => {
    setExportOpen(false);
    const E = { razz: "#A614C3", razzDark: "#5C2ED4", heading: "#1C2030", text: "#1F2937", muted: "#6B7280", line: "#EBECF0", stripe: "#FAFBFC", header: "#F3F4F6" };
    const esc = (v: unknown) => String(v ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const summaryRows = tiles.map(t => {
      const cur = t.text ?? (t.v ? (t.fmt ?? n)(t.v[0]) : "");
      const prev = t.v && t.v[1] > 0 ? (t.fmt ?? n)(t.v[1]) : "";
      const ch = t.v && t.v[1] > 0 ? `${delta(t.v).toFixed(1)}%` : "";
      return [t.label, cur, prev, ch, t.detailNote ?? ""];
    });

    const sectionTitle = (title: string, note?: string) => `
      <tr><td colspan="8" style="padding:14px 10px 6px 10px;background:#ffffff;border:0;">
        <span style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${E.heading};border-left:3px solid ${E.razz};padding-left:8px;">${esc(title)}</span>
        ${note ? `<span style="font-size:11px;color:${E.muted};margin-left:10px;">${esc(note)}</span>` : ""}
      </td></tr>`;
    const spacer = `<tr><td colspan="8" style="height:10px;background:#ffffff;border:0;">&nbsp;</td></tr>`;
    const tableHead = (headers: string[]) => `
      <tr>${headers.map(h => `<th style="font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${E.muted};background:${E.header};border:1px solid ${E.line};padding:8px 10px;text-align:left;">${esc(h)}</th>`).join("")}</tr>`;
    const tableRow = (cells: string[], i: number) =>
      `<tr>${cells.map((c, ci) => `<td style="font-size:12px;color:${ci === 0 ? E.heading : E.text};font-weight:${ci === 0 ? 600 : 400};background:${i % 2 ? E.stripe : "#ffffff"};border:1px solid ${E.line};padding:6px 10px;">${esc(c)}</td>`).join("")}</tr>`;

    const summaryBlock = `
      ${sectionTitle("Summary", `${curTab} · ${rangeInfo.label}`)}
      <tr><td colspan="8" style="padding:0 10px;border:0;">
        <table border="0" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
          ${tableHead(["Metric", "Current", "Previous", "Change %", "Note"])}
          ${summaryRows.map((r, i) => tableRow(r, i)).join("")}
        </table>
      </td></tr>`;

    const detailBlocks = tiles.filter(t => t.exportRows).map(t => {
      const rows = t.exportRows!();
      if (rows.length === 0) return "";
      const [header, ...data] = rows;
      return `
        ${spacer}
        ${sectionTitle(`Detail — ${t.label}`, `${data.length} ${data.length === 1 ? "row" : "rows"}`)}
        <tr><td colspan="8" style="padding:0 10px;border:0;">
          <table border="0" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
            ${tableHead(header)}
            ${data.map((r, i) => tableRow(r, i)).join("")}
          </table>
        </td></tr>`;
    }).join("");

    const generated = new Date().toLocaleString();
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <!--[if gte mso 9]><xml>
    <x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet>
      <x:Name>${esc(curTab)}</x:Name>
      <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
    </x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook>
  </xml><![endif]-->
</head>
<body>
  <table border="0" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-family:Arial,sans-serif;">
    <tr><td colspan="8" style="padding:14px 10px 4px 10px;border:0;">
      <div style="font-size:16px;font-weight:700;color:${E.heading};">Norbielink portal report</div>
    </td></tr>
    <tr><td colspan="2" style="padding:2px 10px;font-size:11px;color:${E.muted};border:0;">Scope</td><td colspan="6" style="padding:2px 10px;font-size:12px;color:${E.text};font-weight:600;border:0;">${esc(scopeLabel)}</td></tr>
    <tr><td colspan="2" style="padding:2px 10px;font-size:11px;color:${E.muted};border:0;">Section</td><td colspan="6" style="padding:2px 10px;font-size:12px;color:${E.text};font-weight:600;border:0;">${esc(curTab)}</td></tr>
    <tr><td colspan="2" style="padding:2px 10px;font-size:11px;color:${E.muted};border:0;">Period</td><td colspan="6" style="padding:2px 10px;font-size:12px;color:${E.text};font-weight:600;border:0;">${esc(rangeInfo.label)}</td></tr>
    <tr><td colspan="2" style="padding:2px 10px;font-size:11px;color:${E.muted};border:0;">Generated</td><td colspan="6" style="padding:2px 10px;font-size:12px;color:${E.text};border:0;">${esc(generated)}</td></tr>
    ${spacer}
    ${summaryBlock}
    ${detailBlocks}
  </table>
</body>
</html>`;

    const blob = new Blob([`﻿${html}`], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `norbielink_${slug(scopeLabel)}_${slug(curTab)}_${range}.xls`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  // PDF: pop a new window with a branded, print-optimized HTML of just the
  // current report's data (matching the ReportTwo email-digest style), then
  // trigger the browser print dialog. User picks "Save as PDF".
  const exportPdf = () => {
    setExportOpen(false);
    const EM = {
      razz: "#A614C3", razzDark: "#5C2ED4",
      text: "#1F2937", heading: "#1C2030", muted: "#6B7280", faint: "#9CA3AF",
      line: "#EBECF0", track: "#F3F4F6", bg: "#F3F4F6",
      font: "Montserrat,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif",
    };
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const LOGO_URL = `${origin}/norbielink-logo.png`;
    const BTIS_LOGO_URL = `${origin}/btis-logo.png`;

    const sectionHeader = (title: string, note?: string) => `
      <tr><td style="padding:22px 28px 10px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="width:4px;padding-right:10px;vertical-align:middle;"><div style="width:4px;height:14px;border-radius:2px;background:linear-gradient(180deg,${EM.razzDark} 0%,${EM.razz} 100%);"></div></td>
            <td style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${EM.heading};">${title}</td>
            ${note ? `<td align="right" style="font-size:11px;color:${EM.muted};">${note}</td>` : ""}
          </tr>
        </table>
      </td></tr>`;

    const kpiGrid = (items: { label: string; value: string; sub?: string }[]) => {
      const groups: string[] = [];
      for (let k = 0; k < items.length; k += 2) {
        const cells = items.slice(k, k + 2).map((s, ci) => `
          <td width="50%" style="padding:14px 16px;vertical-align:top;${ci === 1 ? `border-left:1px solid ${EM.line};` : ""}${k >= 2 ? `border-top:1px solid ${EM.line};` : ""}">
            <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${EM.muted};">${s.label}</div>
            <div style="font-size:22px;font-weight:800;color:${EM.heading};margin-top:6px;line-height:1.1;">${s.value}</div>
            ${s.sub ? `<div style="font-size:11px;color:${EM.muted};margin-top:4px;">${s.sub}</div>` : ""}
          </td>`).join("");
        groups.push(`<tr>${cells}</tr>`);
      }
      return `<tr><td style="padding:0 28px 6px 28px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;overflow:hidden;">
          ${groups.join("")}
        </table>
      </td></tr>`;
    };

    const kpiItems = tiles.map(t => {
      const value = t.text ?? (t.v ? (t.fmt ?? n)(t.v[0]) : "—");
      let sub: string | undefined;
      if (t.sub) sub = t.sub;
      else if (t.v && t.v[1] > 0) {
        const d = delta(t.v);
        const arrow = d >= 0 ? "▲" : "▼";
        sub = `${arrow} ${Math.abs(d).toFixed(1)}% vs prev`;
      }
      return { label: t.label, value, sub };
    });

    const detailTables = tiles.filter(t => t.exportRows).map(t => {
      const rows = t.exportRows!();
      if (rows.length === 0) return "";
      const [header, ...data] = rows;
      const shown = data.slice(0, 15);
      const headCells = header.map(h => `<th style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${EM.muted};text-align:left;padding:8px 10px;border-bottom:1px solid ${EM.line};">${h}</th>`).join("");
      const rowCells = shown.map((r, i) => {
        const cells = r.map((v, ci) => `<td style="font-size:12px;color:${EM.text};padding:7px 10px;${ci === 0 ? `font-weight:600;color:${EM.heading};` : ""}${i < shown.length - 1 ? `border-bottom:1px solid ${EM.line};` : ""}">${v}</td>`).join("");
        return `<tr>${cells}</tr>`;
      }).join("");
      const more = data.length > shown.length
        ? `<tr><td colspan="${header.length}" style="font-size:11px;color:${EM.faint};padding:8px 10px;text-align:center;border-top:1px solid ${EM.line};">+ ${data.length - shown.length} more rows — full list in the CSV export.</td></tr>`
        : "";
      return `${sectionHeader(t.label, `${data.length} ${data.length === 1 ? "row" : "rows"}`)}
        <tr><td style="padding:0 28px 6px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;overflow:hidden;">
            <thead><tr>${headCells}</tr></thead>
            <tbody>${rowCells}${more}</tbody>
          </table>
        </td></tr>`;
    }).join("");

    const generated = new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Norbielink — ${scopeLabel} — ${curTab} — ${rangeInfo.label}</title>
  <style>
    @page { margin: 10mm; size: letter; }
    html, body { margin:0; padding:0; -webkit-print-color-adjust:exact; print-color-adjust:exact; background:#ffffff; }
  </style>
</head>
<body style="font-family:${EM.font};color:${EM.text};">
  <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="width:720px;max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${EM.line};margin:0 auto;">
    <tr><td style="height:3px;line-height:3px;background:linear-gradient(90deg,${EM.razzDark} 0%,${EM.razz} 100%);">&nbsp;</td></tr>
    <tr><td style="padding:24px 28px 20px 28px;border-bottom:1px solid ${EM.line};">
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="vertical-align:middle;line-height:0;"><img src="${LOGO_URL}" alt="Norbielink" height="28" style="display:block;height:28px;width:auto;" /></td>
          <td align="right" style="vertical-align:middle;white-space:nowrap;line-height:0;">
            <span style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:500;color:${EM.faint};">POWERED BY</span>
            <img src="${BTIS_LOGO_URL}" alt="btis" height="24" style="height:24px;width:auto;vertical-align:middle;margin-left:10px;" />
          </td>
        </tr>
      </table>
    </td></tr>
    <tr><td style="padding:16px 28px 4px 28px;">
      <div style="font-size:18px;font-weight:800;color:${EM.heading};margin-bottom:2px;">${scopeLabel}</div>
      <div style="font-size:12px;color:${EM.muted};margin-bottom:12px;">${curTab} report · ${rangeInfo.label} · Generated ${generated}</div>
    </td></tr>
    ${sectionHeader(curTab, rangeInfo.label)}
    ${kpiGrid(kpiItems)}
    ${detailTables}
    <tr><td style="padding:22px 28px 22px 28px;border-top:1px solid ${EM.line};">
      <div style="font-size:11px;color:${EM.muted};line-height:1.55;">
        Norbielink portal — ${scopeLabel} · ${rangeInfo.label}.<br/>
        Figures update daily; final numbers reconcile at month end.
      </div>
    </td></tr>
  </table>
</body>
</html>`;

    // Hidden iframe for printing — more reliable than window.open (which
    // Chrome's popup blocker often eats), and iframe.print() only prints the
    // iframe's own document, so the portal chrome stays out.
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(iframe);
    const idoc = iframe.contentWindow?.document;
    if (!idoc) { document.body.removeChild(iframe); return; }
    idoc.open();
    idoc.write(html);
    idoc.close();
    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch { /* ignore */ }
      setTimeout(() => iframe.parentNode?.removeChild(iframe), 2000);
    };
    // Wait for images (logos) to load before printing, with a safety timeout.
    const imgs = Array.from(idoc.images);
    if (imgs.length === 0) { setTimeout(triggerPrint, 200); return; }
    let pending = imgs.length;
    const done = () => { if (--pending <= 0) triggerPrint(); };
    imgs.forEach(img => {
      if (img.complete) done();
      else { img.addEventListener("load", done); img.addEventListener("error", done); }
    });
    setTimeout(triggerPrint, 1500); // safety: fire anyway if images stall
  };

  // Helper to open the drill-down drawer for a non-tile card (Attention or
  // breakdown Card). Synthesizes a Tile so TileDetail can render it.
  const openDrilldown = (tile: Tile) => setPicked(tile);

  return (
    <div style={{ fontFamily: FONT, color: c.text }}>
      {/* Report header — matches the other report pages */}
      <div className="flex items-center justify-between flex-shrink-0 mb-6" style={{ height: 71, background: isDark ? "#0F1120" : "#FFFFFF", borderBottom: `0.87px solid ${c.line}`, marginTop: -24, marginLeft: -48, marginRight: -48, paddingLeft: 28, paddingRight: 28 }}>
        <h1 className="text-[22px] font-normal" style={{ color: c.heading }}>Reports</h1>
        <div className="flex items-center gap-2">
          {!externalView && (
            <span className="inline-flex items-center text-[11px] font-semibold uppercase px-2 rounded" style={{ height: 28, letterSpacing: "0.08em", color: c.razz, background: "rgba(166,20,195,0.10)" }}>Sample data</span>
          )}
          <div className="relative">
            <button type="button" onClick={() => setAgencyViewOpen(o => !o)} aria-expanded={agencyViewOpen}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-[13.5px] font-semibold cursor-pointer"
              style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.card }}
              title={externalView ? `Currently viewing as ${externalAgency.name}. Click to switch agency or exit.` : "Preview the report as an external agency would see it"}>
              <Eye className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
              <span className="truncate" style={{ maxWidth: 220 }}>
                {externalView ? `Viewing as ${externalAgency.name}` : "Agency view"}
              </span>
              <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
            </button>
            {agencyViewOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setAgencyViewOpen(false)} />
                <div className="absolute right-0 mt-1.5 z-40 rounded-xl overflow-hidden" style={{ width: 320, background: c.pop, border: `1px solid ${c.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}>
                  <div className="px-3.5 pt-3 pb-2">
                    <div className="text-[12.5px] font-semibold mb-0.5" style={{ color: c.heading }}>Preview as an agency</div>
                    <div className="text-[11.5px]" style={{ color: c.faint }}>See exactly what that agency&apos;s own report looks like — useful during support calls.</div>
                  </div>
                  <div className="px-3 pb-1.5">
                    <div className="flex items-center gap-2 px-2.5 rounded-lg" style={{ border: `1px solid ${c.line}` }}>
                      <Search className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
                      <input value={agencyViewQuery} onChange={e => setAgencyViewQuery(e.target.value)} placeholder="Search by agency or contact" autoFocus
                        className="w-full py-1.5 text-[13px] bg-transparent outline-none" style={{ fontFamily: FONT, color: c.text }} />
                    </div>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto">
                    {agencyViewMatches.length === 0 && (
                      <div className="px-3.5 py-3 text-[13px]" style={{ color: c.faint }}>No agencies match &ldquo;{agencyViewQuery}&rdquo;</div>
                    )}
                    {agencyViewMatches.map(({ a, i }) => {
                      const sel = externalView && externalAgencyIdx === i;
                      return (
                        <button key={a.name} type="button" onClick={() => enterAgencyView(i)}
                          className="w-full flex items-center gap-2 px-3.5 py-2 text-left cursor-pointer"
                          style={{ fontFamily: FONT, background: sel ? c.tabBg : "transparent" }}>
                          <span className="flex-1 min-w-0">
                            <span className="block text-[13.5px] truncate" style={{ color: sel ? c.razz : c.text, fontWeight: sel ? 700 : 500 }}>{a.name}</span>
                            <span className="block text-[11.5px] truncate" style={{ color: c.faint }}>{a.contact} · {a.status}</span>
                          </span>
                          {sel && <Check className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />}
                        </button>
                      );
                    })}
                  </div>
                  {externalView && (
                    <div style={{ borderTop: `1px solid ${c.line}` }}>
                      <button type="button" onClick={exitAgencyView}
                        className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-[12.5px] font-medium cursor-pointer"
                        style={{ fontFamily: FONT, color: c.text, background: "transparent" }}
                        onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <X className="w-3.5 h-3.5" /> Exit agency view
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {externalView && (
        <div className="mb-4 px-4 py-2.5 rounded-lg flex items-center gap-2 text-[12.5px]"
          style={{ background: "rgba(166,20,195,0.06)", border: "1px solid rgba(166,20,195,0.20)", color: c.heading }}>
          <Eye className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />
          <span><strong>Agency view:</strong> this is what <strong>{externalAgency.name}</strong> sees when they open their own report — portfolio-wide data is hidden.</span>
        </div>
      )}

      {/* Title + filters */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-bold" style={{ color: c.heading }}>{scopeLabel} · {rangeInfo.label}</h2>
          <div className="text-[13px] mt-0.5" style={{ color: c.faint }}>
            Change compared with {rangeInfo.prev}{scope.kind !== "agency" && (curTab === "Adoption") ? ". Agency and user totals are a snapshot vs. a month ago" : ""}.
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Dropdown icon={Building2} label={scopeLabel} open={scopeOpen} setOpen={o => { setScopeOpen(o); setRangeOpen(false); }} width={300} c={c}>
            <div className="px-3 pb-1.5 pt-0.5">
              <div className="flex items-center gap-2 px-2.5 rounded-lg" style={{ border: `1px solid ${c.line}` }}>
                <Search className="w-4 h-4 flex-shrink-0" style={{ color: c.faint }} />
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search agencies" autoFocus
                  className="w-full py-2 text-[14px] bg-transparent outline-none" style={{ fontFamily: FONT, color: c.text }} />
              </div>
            </div>
            <div className="max-h-[340px] overflow-y-auto">
              {!q && !externalView && (
                <>
                  <Option label="All agencies" sub="240 tracked" selected={sameScope({ kind: "all" })} onClick={() => pickScope({ kind: "all" })} c={c} />
                  <div className="px-3.5 pt-2.5 pb-1 text-[12px] font-semibold" style={{ color: c.faint }}>By wave</div>
                  {WAVES.map((w, wi) => (
                    <Option key={w.name} label={w.long} sub={`${w.total[0]} agencies`} selected={sameScope({ kind: "wave", w: wi })} onClick={() => pickScope({ kind: "wave", w: wi })} c={c} />
                  ))}
                  <div className="px-3.5 pt-2.5 pb-1 text-[12px] font-semibold" style={{ color: c.faint }}>Agencies</div>
                </>
              )}
              {!q && externalView && (
                <div className="px-3.5 pt-2 pb-1 text-[12px] font-semibold" style={{ color: c.faint }}>View as</div>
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
          <Dropdown icon={Download} label="Export" open={exportOpen} setOpen={o => { setExportOpen(o); setScopeOpen(false); setRangeOpen(false); }} width={260} c={c}>
            <button type="button" onClick={exportCsv} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left cursor-pointer" style={{ fontFamily: FONT, background: "transparent" }}>
              <TableIcon className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px]" style={{ color: c.text, fontWeight: 500 }}>Export as CSV</span>
                <span className="block text-[12px] whitespace-nowrap" style={{ color: c.faint }}>Raw data, universal format</span>
              </span>
            </button>
            <button type="button" onClick={exportExcel} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left cursor-pointer" style={{ fontFamily: FONT, background: "transparent" }}>
              <FileSpreadsheet className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px]" style={{ color: c.text, fontWeight: 500 }}>Export as Excel</span>
                <span className="block text-[12px] whitespace-nowrap" style={{ color: c.faint }}>Styled tables, opens in Excel</span>
              </span>
            </button>
            <button type="button" onClick={exportPdf} className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left cursor-pointer" style={{ fontFamily: FONT, background: "transparent" }}>
              <FileText className="w-4 h-4 flex-shrink-0" style={{ color: c.razz }} />
              <span className="flex-1 min-w-0">
                <span className="block text-[14px]" style={{ color: c.text, fontWeight: 500 }}>Export as PDF</span>
                <span className="block text-[12px] whitespace-nowrap" style={{ color: c.faint }}>Branded, print-ready</span>
              </span>
            </button>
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
        {tilesOverride ?? <Tiles items={tiles} c={c} onPick={setPicked} />}
        {body}
      </div>

      {picked && (
        <TileDetail tile={picked} periodLabel={rangeInfo.label.toLowerCase()} prevLabel={rangeInfo.prev} scopeLabel={scopeLabel} rangeId={range} c={c} onClose={() => setPicked(null)} siblingTiles={tiles} tabName={curTab} />
      )}
    </div>
  );
}
