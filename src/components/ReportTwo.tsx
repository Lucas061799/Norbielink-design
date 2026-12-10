"use client";

import { useEffect, useState } from "react";
import { Download, X, ChevronDown, ChevronRight, Check, ArrowUpRight, ArrowDownRight, UserPlus, RefreshCw, Mail, Copy, Send } from "lucide-react";

interface ReportsProps {
  isDark?: boolean;
  onNavigate?: (page: string) => void;
}

const FONT = "var(--font-montserrat), Montserrat, sans-serif";
const RAZZ = "linear-gradient(90deg,#5C2ED4 0%,#A614C3 100%)";

const AS_OF = "Nov 11, 2026";
const PREV_AS_OF = "Oct 11";

// Adoption snapshots by cohort (current + previous month, sample).
type Cohort = "all" | "w1" | "w2" | "w3";
interface Snap { total: number; loggedin: number; active30: number; active7: number; }
const DATASET: Record<Cohort, { label: string; short: string; cur: Snap; prev: Snap }> = {
  all: { label: "All agencies",      short: "All agencies", cur: { total: 240, loggedin: 158, active30: 97, active7: 46 }, prev: { total: 228, loggedin: 142, active30: 88, active7: 42 } },
  w1:  { label: "Wave 1 · earliest", short: "Wave 1",       cur: { total: 105, loggedin: 89, active30: 61, active7: 30 }, prev: { total: 105, loggedin: 86, active30: 58, active7: 28 } },
  w2:  { label: "Wave 2",            short: "Wave 2",       cur: { total: 82, loggedin: 49, active30: 28, active7: 12 }, prev: { total: 75, loggedin: 41, active30: 24, active7: 11 } },
  w3:  { label: "Wave 3 · newest",   short: "Wave 3",       cur: { total: 53, loggedin: 20, active30: 8, active7: 4 }, prev: { total: 48, loggedin: 15, active30: 6, active7: 3 } },
};
const COHORTS: Cohort[] = ["all", "w1", "w2", "w3"];

// User (agent) snapshots by cohort — the people inside the agencies above.
// invited = all user accounts created; activated = has logged in at least
// once; active30/7 = users active in the window; single = active agencies
// where only one user is active (usually the primary contact). Sample data.
interface UserSnap { invited: number; activated: number; active30: number; active7: number; single: number; }
const USERS: Record<Cohort, { cur: UserSnap; prev: UserSnap }> = {
  all: { cur: { invited: 963, activated: 621, active30: 328, active7: 161, single: 28 }, prev: { invited: 880, activated: 554, active30: 294, active7: 146, single: 31 } },
  w1:  { cur: { invited: 459, activated: 362, active30: 219, active7: 112, single: 12 }, prev: { invited: 445, activated: 348, active30: 208, active7: 106, single: 14 } },
  w2:  { cur: { invited: 330, activated: 183, active30: 86, active7: 39, single: 9 }, prev: { invited: 296, activated: 152, active30: 72, active7: 34, single: 10 } },
  w3:  { cur: { invited: 174, activated: 76, active30: 23, active7: 10, single: 7 }, prev: { invited: 139, activated: 54, active30: 14, active7: 6, single: 7 } },
};

const pct = (n: number, base: number) => base > 0 ? Math.round((n / base) * 100) : 0;

// ── Activity & traffic (range-driven, sample) ─────────────────────────────
type RangeId = "7d" | "30d" | "90d" | "12m" | "ytd";
const RANGES: { id: RangeId; label: string }[] = [
  { id: "7d", label: "Last 7 days" }, { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" }, { id: "12m", label: "Last 12 months" }, { id: "ytd", label: "Year to date" },
];
type Pair = [number, number];
interface RangeData { prevLabel: string; active: Pair; onboarded: Pair; started: Pair; submitted: Pair; bound: Pair; premium: Pair; series: { l: string; c: number }[]; }
const RANGE_DATA: Record<RangeId, RangeData> = {
  "7d":  { prevLabel: "prior 7 days", active: [46, 42], onboarded: [5, 6], started: [1120, 1030], submitted: [740, 690], bound: [250, 236], premium: [3.1, 2.9], series: [{ l: "Mon", c: 3 }, { l: "Tue", c: 2 }, { l: "Wed", c: 4 }, { l: "Thu", c: 4 }, { l: "Fri", c: 3 }, { l: "Sat", c: 1 }, { l: "Sun", c: 2 }] },
  "30d": { prevLabel: "prior 30 days", active: [97, 88], onboarded: [16, 22], started: [4820, 4510], submitted: [3140, 2980], bound: [1090, 1015], premium: [13.4, 12.6], series: [{ l: "Wk 1", c: 15 }, { l: "Wk 2", c: 17 }, { l: "Wk 3", c: 18 }, { l: "Wk 4", c: 13 }] },
  "90d": { prevLabel: "prior 90 days", active: [130, 121], onboarded: [56, 50], started: [14200, 13050], submitted: [9250, 8600], bound: [3180, 2910], premium: [39.6, 36.4], series: [{ l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
  "12m": { prevLabel: "prior 12 months", active: [153, 140], onboarded: [177, 158], started: [57600, 50200], submitted: [37400, 33100], bound: [12900, 11250], premium: [161, 142], series: [{ l: "Dec", c: 44 }, { l: "Jan", c: 49 }, { l: "Feb", c: 55 }, { l: "Mar", c: 58 }, { l: "Apr", c: 61 }, { l: "May", c: 66 }, { l: "Jun", c: 38 }, { l: "Jul", c: 52 }, { l: "Aug", c: 61 }, { l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
  "ytd": { prevLabel: "same period last year", active: [151, 140], onboarded: [166, 148], started: [52800, 47900], submitted: [34300, 31200], bound: [11850, 10700], premium: [148, 131], series: [{ l: "Jan", c: 49 }, { l: "Feb", c: 55 }, { l: "Mar", c: 58 }, { l: "Apr", c: 61 }, { l: "May", c: 66 }, { l: "Jun", c: 38 }, { l: "Jul", c: 52 }, { l: "Aug", c: 61 }, { l: "Sep", c: 74 }, { l: "Oct", c: 88 }, { l: "Nov", c: 63 }] },
};
const TRAFFIC: Record<RangeId, { sessions: Pair; avgDur: Pair; pps: Pair; returning: Pair }> = {
  "7d": { sessions: [1980, 1840], avgDur: [372, 360], pps: [5.2, 5.0], returning: [63, 61] },
  "30d": { sessions: [8450, 7720], avgDur: [388, 375], pps: [5.6, 5.3], returning: [66, 63] },
  "90d": { sessions: [25100, 23200], avgDur: [401, 390], pps: [5.8, 5.6], returning: [69, 66] },
  "12m": { sessions: [102000, 89000], avgDur: [410, 395], pps: [6.0, 5.7], returning: [71, 68] },
  "ytd": { sessions: [93500, 82000], avgDur: [406, 392], pps: [5.9, 5.6], returning: [70, 67] },
};
const LOB_SHARES = [
  { lob: "General Liability", share: 0.31 }, { lob: "Commercial Auto", share: 0.23 }, { lob: "Professional Liability", share: 0.18 },
  { lob: "Cyber", share: 0.13 }, { lob: "Bonds", share: 0.08 }, { lob: "Workers' Comp", share: 0.07 },
];
const TOP_MODULES = [{ name: "Marketplace", share: 34 }, { name: "Quotes", share: 22 }, { name: "Policies", share: 15 }, { name: "Agencies", share: 12 }, { name: "Endorsements", share: 8 }, { name: "Reports", share: 5 }, { name: "Other", share: 4 }];
const SOURCES = [{ name: "Direct", share: 48 }, { name: "Invite email", share: 27 }, { name: "Bookmark", share: 14 }, { name: "Referral", share: 7 }, { name: "Search", share: 4 }];
const DEVICES = [{ name: "Desktop", share: 82 }, { name: "Mobile", share: 14 }, { name: "Tablet", share: 4 }];
const STATES = [{ name: "CA", share: 21 }, { name: "TX", share: 13 }, { name: "FL", share: 11 }, { name: "NY", share: 9 }, { name: "IL", share: 7 }];
const fmtM = (n: number) => (n >= 100 ? `$${Math.round(n)}M` : `$${n.toFixed(1)}M`);
const fmtDur = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`;

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = (iso: string) => { const [y, m, dd] = iso.split("-").map(Number); return `${MONTHS_SHORT[m - 1]} ${dd}, ${y}`; };
const fmtShort = (iso: string) => { const [, m, dd] = iso.split("-").map(Number); return `${MONTHS_SHORT[m - 1]} ${dd}`; };
// Map a custom span (days) onto the nearest sample bucket so the mocked
// metrics still resolve. A real build would query the exact date range.
const bucketFor = (days: number): RangeId => (days <= 10 ? "7d" : days <= 45 ? "30d" : days <= 135 ? "90d" : days <= 280 ? "ytd" : "12m");

// ── User (agent) drill-down lists (sample) ────────────────────────────────
type UserSegKind = "invited" | "activated" | "uactive30" | "uactive7" | "pending";
const USER_POOL = [
  { name: "Dana Pruitt",    title: "Principal",       agency: "Summit Risk Partners",    email: "dana@summitrisk.com" },
  { name: "Kyle Benton",    title: "Producer",        agency: "Summit Risk Partners",    email: "kyle@summitrisk.com" },
  { name: "Marcus Reed",    title: "Principal",       agency: "Harbor & Vale Insurance", email: "marcus@harborvale.com" },
  { name: "Elena Ruiz",     title: "CSR",             agency: "Harbor & Vale Insurance", email: "elena@harborvale.com" },
  { name: "Grace Lin",      title: "Account Manager", agency: "Meridian Coverage Group", email: "grace@meridiancoverage.com" },
  { name: "Sam Okafor",     title: "Producer",        agency: "Meridian Coverage Group", email: "sam@meridiancoverage.com" },
  { name: "Priya Nair",     title: "Principal",       agency: "Cedar Ridge Agency",      email: "priya@cedarridge.com" },
  { name: "Hannah Boyd",    title: "Producer",        agency: "Northgate Assurance",     email: "hannah@northgateassure.com" },
  { name: "Tom Alvarez",    title: "CSR",             agency: "Northgate Assurance",     email: "tom@northgateassure.com" },
  { name: "Nadia Khan",     title: "Principal",       agency: "Ironwood Insurance",      email: "nadia@ironwoodins.com" },
  { name: "Owen Clarke",    title: "Producer",        agency: "Blue Harbor Brokers",     email: "owen@blueharbor.com" },
  { name: "Mia Torres",     title: "Accounting",      agency: "Pine Street Insurance",   email: "mia@pinestreetins.com" },
];
const USER_SEG_INFO: Record<UserSegKind, { title: string; note: string; meta: (i: number) => string }> = {
  invited:   { title: "Users invited",           note: "Every user account created across the agencies.",    meta: (i) => (i % 3 === 2 ? "Invite pending" : "Activated") },
  activated: { title: "Activated users",         note: "Have logged in at least once.",                       meta: (i) => `First login ${["Feb 3", "Mar 18", "Apr 2", "Jun 11", "Aug 27"][i % 5]}` },
  uactive30: { title: "Active users",  note: "Portal activity in the selected period.",                meta: (i) => `Last active ${["today", "yesterday", "3 days ago", "1 week ago", "2 weeks ago"][i % 5]}` },
  uactive7:  { title: "Active users · 7 days",   note: "Portal activity in the last 7 days.",                 meta: (i) => `Last active ${["today", "yesterday", "2 days ago", "4 days ago"][i % 4]}` },
  pending:   { title: "Pending invites",         note: "Invited but haven't logged in yet — resend from Admin › Users.", meta: (i) => `Invited ${["Nov 4", "Oct 22", "Oct 9", "Sep 30", "Sep 12"][i % 5]}` },
};

// ── ProSuite (sample) ─────────────────────────────────────────────────────
// Who's on ProSuite and which of its tools they actually use. Tool list
// mirrors the ProSuite plan on the Pricing page.
const PRO_STATS = { members: [58, 48], newMembers: [9, 6], renewals60: 7, avgTools: [3.4, 3.0] };
const PRO_TOOLS: { name: string; does: string; using: Pair; users: number; active30: number }[] = [
  { name: "Outmarket",          does: "AI quote comparison across carriers", using: [48, 39], users: 190, active30: 37 },
  { name: "NowCerts",           does: "Self-service certificates, 24/7",     using: [42, 36], users: 165, active30: 32 },
  { name: "Commercial Leads",   does: "Real-time commercial leads",          using: [29, 21], users: 88, active30: 19 },
  { name: "Compliance Library", does: "Legal & compliance documents",        using: [25, 23], users: 67, active30: 9 },
  { name: "CE Tracking",        does: "CE discounts + compliance tracking",  using: [20, 17], users: 104, active30: 7 },
  { name: "Growth Support",     does: "1:1 agency growth & strategy",        using: [11, 10], users: 23, active30: 4 },
];

// ProSuite subscription economics (sample). MRR in $, cancellations split
// voluntary (user-initiated) vs involuntary (payment failure). Cancellation
// reasons come from the exit survey collected at cancel time.
const PRO_SUBS = {
  mrr:          [11600, 9800],   // monthly recurring revenue, USD
  arr:          [139200, 117600],
  newSubs:      [9, 6],           // new paid subscriptions this period
  cancelsVol:   [2, 3],           // voluntary cancellations
  cancelsInv:   [1, 1],           // involuntary (card failure, etc.)
  trialToPaid:  [62, 54],         // trial → paid conversion, %
};
const PRO_CANCEL_REASONS = [
  { reason: "Didn't use enough",   count: 4, share: 36 },
  { reason: "Price too high",       count: 3, share: 27 },
  { reason: "Switched platform",    count: 2, share: 18 },
  { reason: "Agency closed / M&A",  count: 1, share: 9 },
  { reason: "Other / no response",  count: 1, share: 9 },
];

// Full funnel across the product. Marketplace browse → Appetite check (AI) →
// Submit → Quote returned → Bind. Each step references real features on the
// sidenav so internal users can see which step is leaking.
const QUOTE_FUNNEL: Record<RangeId, { step: string; sub: string; value: number; prev: number }[]> = {
  "7d":  [
    { step: "Marketplace views",    sub: "Product/carrier browse",       value: 3240,  prev: 3080 },
    { step: "Appetite Assistant",   sub: "AI appetite checks run",       value: 1180,  prev: 1050 },
    { step: "Submissions",          sub: "Submit started",               value: 1120,  prev: 1030 },
    { step: "Quotes returned",      sub: "Carrier quote delivered",      value: 740,   prev: 690 },
    { step: "Bound",                sub: "Policy bound",                 value: 250,   prev: 236 },
  ],
  "30d": [
    { step: "Marketplace views",    sub: "Product/carrier browse",       value: 13900, prev: 12800 },
    { step: "Appetite Assistant",   sub: "AI appetite checks run",       value: 5120,  prev: 4610 },
    { step: "Submissions",          sub: "Submit started",               value: 4820,  prev: 4510 },
    { step: "Quotes returned",      sub: "Carrier quote delivered",      value: 3140,  prev: 2980 },
    { step: "Bound",                sub: "Policy bound",                 value: 1090,  prev: 1015 },
  ],
  "90d": [
    { step: "Marketplace views",    sub: "Product/carrier browse",       value: 41200, prev: 37900 },
    { step: "Appetite Assistant",   sub: "AI appetite checks run",       value: 15100, prev: 13400 },
    { step: "Submissions",          sub: "Submit started",               value: 14200, prev: 13050 },
    { step: "Quotes returned",      sub: "Carrier quote delivered",      value: 9250,  prev: 8600 },
    { step: "Bound",                sub: "Policy bound",                 value: 3180,  prev: 2910 },
  ],
  "12m": [
    { step: "Marketplace views",    sub: "Product/carrier browse",       value: 168000,prev: 146000 },
    { step: "Appetite Assistant",   sub: "AI appetite checks run",       value: 61400, prev: 52800 },
    { step: "Submissions",          sub: "Submit started",               value: 57600, prev: 50200 },
    { step: "Quotes returned",      sub: "Carrier quote delivered",      value: 37400, prev: 33100 },
    { step: "Bound",                sub: "Policy bound",                 value: 12900, prev: 11250 },
  ],
  "ytd": [
    { step: "Marketplace views",    sub: "Product/carrier browse",       value: 153000,prev: 139000 },
    { step: "Appetite Assistant",   sub: "AI appetite checks run",       value: 56300, prev: 50200 },
    { step: "Submissions",          sub: "Submit started",               value: 52800, prev: 47900 },
    { step: "Quotes returned",      sub: "Carrier quote delivered",      value: 34300, prev: 31200 },
    { step: "Bound",                sub: "Policy bound",                 value: 11850, prev: 10700 },
  ],
};

// Feature adoption — one row per sidenav feature. agencies = unique agencies
// that touched it in-period; users = unique users; of = universe for the %
// share (either logged-in agencies or activated users). Freq is median
// sessions per active agency, per month.
const FEATURE_ADOPTION: { feature: string; agencies: Pair; users: number; freq: string; of: "agency" | "user" }[] = [
  { feature: "Marketplace",          agencies: [149, 141], users: 512, freq: "18 / mo", of: "agency" },
  { feature: "Appetite Assistant",   agencies: [78,  52],  users: 184, freq: "6 / mo",  of: "agency" },
  { feature: "Quotes",               agencies: [142, 133], users: 487, freq: "22 / mo", of: "agency" },
  { feature: "Policies",             agencies: [128, 122], users: 398, freq: "14 / mo", of: "agency" },
  { feature: "Clients",              agencies: [96,  88],  users: 241, freq: "9 / mo",  of: "agency" },
  { feature: "ProSuite",             agencies: [58,  48],  users: 190, freq: "11 / mo", of: "agency" },
  { feature: "Make a Payment",       agencies: [104, 98],  users: 262, freq: "4 / mo",  of: "agency" },
  { feature: "Accounting",           agencies: [71,  64],  users: 118, freq: "3 / mo",  of: "agency" },
  { feature: "Endorsements",         agencies: [89,  81],  users: 203, freq: "7 / mo",  of: "agency" },
  { feature: "Tools & Resources",    agencies: [112, 103], users: 364, freq: "5 / mo",  of: "agency" },
  { feature: "Support",              agencies: [63,  71],  users: 152, freq: "2 / mo",  of: "agency" },
  { feature: "Chat with Norbie",     agencies: [41,  28],  users: 97,  freq: "3 / mo",  of: "agency" },
];

const PRO_MEMBERS: { agency: string; contact: string; state: string; since: string; users: number; tools: string[]; lastActive: string }[] = [
  { agency: "Summit Risk Partners",    contact: "Dana Pruitt",  state: "CA", since: "Feb 2026", users: 14, tools: ["Outmarket", "NowCerts", "Commercial Leads", "CE Tracking"], lastActive: "Today" },
  { agency: "Harbor & Vale Insurance", contact: "Marcus Reed",  state: "WA", since: "Mar 2026", users: 9,  tools: ["Outmarket", "NowCerts", "Compliance Library"],              lastActive: "Yesterday" },
  { agency: "Meridian Coverage Group", contact: "Grace Lin",    state: "NY", since: "Jan 2026", users: 22, tools: ["Outmarket", "NowCerts", "Commercial Leads", "Growth Support", "CE Tracking"], lastActive: "Today" },
  { agency: "Cedar Ridge Agency",      contact: "Priya Nair",   state: "OR", since: "Jun 2026", users: 5,  tools: ["NowCerts"],                                                 lastActive: "3 days ago" },
  { agency: "Northgate Assurance",     contact: "Hannah Boyd",  state: "IL", since: "Apr 2026", users: 11, tools: ["Outmarket", "Commercial Leads"],                            lastActive: "Today" },
  { agency: "Ironwood Insurance",      contact: "Nadia Khan",   state: "AZ", since: "Sep 2026", users: 7,  tools: ["Outmarket", "NowCerts", "Compliance Library"],              lastActive: "1 week ago" },
  { agency: "Blue Harbor Brokers",     contact: "Owen Clarke",  state: "CA", since: "Oct 2026", users: 4,  tools: ["Outmarket"],                                                lastActive: "2 days ago" },
];

// ── Single-agency view (sample) ───────────────────────────────────────────
// Built from the sample agency pool so every agency in a list can be opened.
type AgencyStatus = "Active" | "Lapsed" | "Never logged in";
const AGENCY_STATUS: AgencyStatus[] = ["Active", "Active", "Active", "Active", "Active", "Lapsed", "Active", "Lapsed", "Active", "Never logged in", "Never logged in", "Active"];
const AGENCY_SINCE = ["Jan 2025", "Mar 2025", "Jun 2025", "Aug 2025", "Feb 2025", "Nov 2024", "Jan 2025", "Apr 2025", "Sep 2025", "Oct 2026", "Oct 2026", "May 2025"];
const AGENCY_LAST_LOGIN = ["Today", "Yesterday", "3 days ago", "2 days ago", "Today", "6 weeks ago", "Today", "9 weeks ago", "1 week ago", "Never", "Never", "4 days ago"];
const FILLER_PEOPLE = [
  { name: "Jordan Lee", title: "Producer" }, { name: "Ava Patel", title: "CSR" }, { name: "Chris Moreno", title: "Account Manager" },
  { name: "Taylor Brooks", title: "Producer" }, { name: "Riley Chen", title: "CSR" }, { name: "Morgan Diaz", title: "Accounting" },
  { name: "Jamie Fox", title: "Producer" }, { name: "Casey Nguyen", title: "CSR" }, { name: "Drew Patel", title: "Producer" },
  { name: "Alex Romero", title: "Account Manager" }, { name: "Sydney Park", title: "CSR" }, { name: "Blake Turner", title: "Producer" },
  { name: "Quinn Harper", title: "CSR" }, { name: "Reese Walker", title: "Producer" }, { name: "Avery Scott", title: "Accounting" },
  { name: "Parker Lane", title: "Producer" }, { name: "Rowan Ellis", title: "CSR" }, { name: "Emerson Hale", title: "Producer" },
  { name: "Finley Ross", title: "Account Manager" }, { name: "Hayden Cole", title: "CSR" }, { name: "Kendall Ray", title: "Producer" },
];
// Last-active cycle for sample people; the last entry is outside 30 days.
const PERSON_LAST = ["Today", "Yesterday", "3 days ago", "1 week ago", "2 weeks ago", "5 weeks ago"];
type PersonStatus = "active" | "inactive" | "pending";

// ── Drill-down segments ───────────────────────────────────────────────────
const AGENCY_POOL = [
  { name: "Summit Risk Partners",    contact: "Dana Pruitt",   email: "dana@summitrisk.com",       phone: "(415) 555-0132" },
  { name: "Harbor & Vale Insurance", contact: "Marcus Reed",   email: "marcus@harborvale.com",     phone: "(206) 555-0177" },
  { name: "Cedar Ridge Agency",      contact: "Priya Nair",    email: "priya@cedarridge.com",      phone: "(503) 555-0190" },
  { name: "Blue Harbor Brokers",     contact: "Owen Clarke",   email: "owen@blueharbor.com",       phone: "(619) 555-0144" },
  { name: "Northgate Assurance",     contact: "Hannah Boyd",   email: "hannah@northgateassure.com",phone: "(312) 555-0168" },
  { name: "Pine Street Insurance",   contact: "Luis Ortega",   email: "luis@pinestreetins.com",    phone: "(602) 555-0121" },
  { name: "Meridian Coverage Group", contact: "Grace Lin",     email: "grace@meridiancoverage.com",phone: "(646) 555-0109" },
  { name: "Lakeside Underwriters",   contact: "Trevor Shaw",   email: "trevor@lakesideuw.com",     phone: "(414) 555-0155" },
  { name: "Ironwood Insurance",      contact: "Nadia Khan",    email: "nadia@ironwoodins.com",     phone: "(480) 555-0188" },
  { name: "Crestline Risk",          contact: "Brian Foley",   email: "brian@crestlinerisk.com",   phone: "(714) 555-0133" },
  { name: "Vanguard Agency",         contact: "Sofia Mendes",  email: "sofia@vanguardagency.com",  phone: "(305) 555-0176" },
  { name: "Oakfield Brokers",        contact: "Derek Yoon",    email: "derek@oakfieldbrokers.com", phone: "(972) 555-0112" },
];
type SegKind = "all" | "loggedin" | "active" | "weekly" | "nologin" | "dormant" | "single";
const SEG_INFO: Record<SegKind, { title: string; note: string; meta: (i: number) => string }> = {
  all:      { title: "All tracked agencies",            note: "Every agency in the reporting universe.",               meta: () => "Tracked" },
  loggedin: { title: "Agencies that have logged in",    note: "Signed in at least once — adopted.",                    meta: (i) => `Last login ${["2 days", "5 days", "1 week", "3 weeks", "1 month"][i % 5]} ago` },
  active:   { title: "Active agencies",  note: "Recorded portal activity in the selected period.",         meta: () => "Active this month" },
  weekly:   { title: "Active agencies · last 7 days",   note: "Recorded portal activity in the last 7 days.",          meta: () => "Active this week" },
  nologin:  { title: "Agencies with no recorded login", note: "Invited but never signed in — onboarding opportunity.", meta: (i) => `Invited ${["Oct 2", "Sep 18", "Aug 30", "Jul 12"][i % 4]} · never signed in` },
  single:   { title: "Single-user agencies",            note: "Active, but only one person logs in — usually the primary contact.", meta: (i) => `Only ${["the principal", "the primary contact", "one CSR", "one producer"][i % 4]} is active` },
  dormant:  { title: "Lapsed agencies",                 note: "Logged in before, not active this period — re-engage.",      meta: (i) => `Last active ${["5", "7", "9", "12", "16"][i % 5]} weeks ago` },
};
// Users per sample agency; never-logged-in / lapsed agencies have no
// recently active users by definition.
const POOL_USERS = [14, 9, 6, 11, 22, 5, 17, 8, 7, 12, 4, 10];
// Active (30-day) users for an active agency — same rule the single-agency
// view uses: activated users whose sample last-active is within 30 days.
const poolActive = (i: number) => {
  const users = POOL_USERS[i % POOL_USERS.length], activated = Math.max(1, users - (i % 4));
  return Array.from({ length: activated }, (_, pi) => pi).filter(pi => !["5 weeks ago"].includes(["Today", "Yesterday", "3 days ago", "1 week ago", "2 weeks ago", "5 weeks ago"][pi % 6])).length;
};
const buildSegment = (kind: SegKind, count: number) => ({ kind, count, title: SEG_INFO[kind].title, note: SEG_INFO[kind].note, rows: AGENCY_POOL.map((a, i) => ({ ...a, meta: SEG_INFO[kind].meta(i), users: POOL_USERS[i % POOL_USERS.length], activeUsers: kind === "nologin" || kind === "dormant" ? 0 : kind === "single" ? 1 : poolActive(i) })) });
const downloadCsv = (filename: string, rows: (string | number)[][]) => {
  const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
  try {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  } catch { /* download blocked */ }
};

function SampleTag() {
  return <span className="text-[9.5px] font-semibold uppercase px-1.5 py-0.5 rounded flex-shrink-0" style={{ fontFamily: FONT, letterSpacing: "0.08em", color: "#A614C3", background: "rgba(166,20,195,0.10)" }}>Sample data</span>;
}

function Delta({ cur, prev, unit = "", inverse = false, label, isDark }: { cur: number; prev: number; unit?: string; inverse?: boolean; label?: string; isDark: boolean }) {
  const diff = cur - prev;
  const good = diff === 0 ? null : inverse ? diff < 0 : diff > 0;
  const color = good === null ? (isDark ? "#C4C8D0" : "#4B5563") : good ? (isDark ? "#34D399" : "#059669") : (isDark ? "#F87171" : "#DC2626");
  const Icon = diff >= 0 ? ArrowUpRight : ArrowDownRight;
  const mag = Number.isInteger(diff) ? Math.abs(diff).toString() : Math.abs(diff).toFixed(1);
  return (
    <span className="inline-flex items-center gap-1 text-[11px]" style={{ fontFamily: FONT }}>
      <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color }}><Icon className="w-3 h-3" strokeWidth={2.5} />{mag}{unit}</span>
      <span style={{ color: isDark ? "#C4C8D0" : "#4B5563" }}>vs {label ?? PREV_AS_OF}</span>
    </span>
  );
}

// Compact inline change indicator for grids and tables. Transparent
// background + colored arrow + colored value — same subtle language used by
// the Delta component in Activity & traffic. The mint/pink pills in the
// original Reports felt too loud once they stacked across a dozen rows.
function DeltaPill({ cur, prev, unit = "", inverse = false, isDark }: { cur: number; prev: number; unit?: string; inverse?: boolean; isDark: boolean }) {
  const diff = cur - prev;
  const good = diff === 0 ? null : inverse ? diff < 0 : diff > 0;
  const color = good === null ? (isDark ? "#C4C8D0" : "#6B7280") : good ? (isDark ? "#34D399" : "#059669") : (isDark ? "#F87171" : "#DC2626");
  const Icon = diff === 0 ? null : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const mag = Number.isInteger(diff) ? Math.abs(diff).toLocaleString() : Math.abs(diff).toFixed(1);
  const rel = prev && !unit ? ` (${((Math.abs(diff) / prev) * 100).toFixed(1)}%)` : "";
  return (
    <span className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap" style={{ fontFamily: FONT, color }}>
      {Icon && <Icon className="w-3 h-3" strokeWidth={2.5} />}
      {diff >= 0 ? "+" : "−"}{mag}{unit}{rel}
    </span>
  );
}

const PALETTE = ["#5C2ED4", "#A614C3", "#C13FD6", "#D873E6", "#0EA5A5", "#2DD4BF", "#9AA0AD"];

// Interactive donut + legend: hover a slice (or legend row) to highlight it,
// dim the rest, and show its name / value / share in the center.
function Composition({ items, size = 116, legendCols = 1, colors }: {
  items: { name: string; value: number; display: string; color: string }[];
  size?: number; legendCols?: number;
  colors: { heading: string; text: string; faint: string; track: string };
}) {
  const [hover, setHover] = useState<number | null>(null);
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  const stroke = Math.round(size * 0.15);
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const active = hover != null ? items[hover] : null;
  const activeShare = active ? Math.round((active.value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {items.map((it, idx) => {
              const before = items.slice(0, idx).reduce((a, x) => a + x.value, 0);
              const off = (before / total) * circ;
              const len = (it.value / total) * circ;
              const dim = hover != null && hover !== idx;
              return <circle key={it.name} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={it.color} strokeWidth={hover === idx ? stroke + 3 : stroke} strokeDasharray={`${len.toFixed(2)} ${(circ - len).toFixed(2)}`} strokeDashoffset={(-off).toFixed(2)} style={{ opacity: dim ? 0.3 : 1, cursor: "pointer", transition: "opacity 120ms, stroke-width 120ms" }} onMouseEnter={() => setHover(idx)} onMouseLeave={() => setHover(null)} />;
            })}
          </g>
        </svg>
        {active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2 text-center">
            <span className="text-[14px] font-bold leading-none" style={{ color: colors.heading }}>{active.display}</span>
            <span className="text-[9px] font-medium uppercase mt-1 leading-tight" style={{ letterSpacing: "0.04em", color: colors.faint }}>{active.name}</span>
            <span className="text-[9.5px]" style={{ color: colors.faint }}>{activeShare}% share</span>
          </div>
        )}
      </div>
      <div className="flex-1" style={{ display: "grid", gridTemplateColumns: `repeat(${legendCols},minmax(0,1fr))`, gap: "8px 24px", minWidth: 180 }}>
        {items.map((it, idx) => (
          <div key={it.name} className="flex items-center gap-2.5" onMouseEnter={() => setHover(idx)} onMouseLeave={() => setHover(null)} style={{ opacity: hover != null && hover !== idx ? 0.45 : 1, transition: "opacity 120ms" }}>
            <span style={{ width: 9, height: 9, borderRadius: 2, background: it.color, flexShrink: 0 }} />
            <span className="text-[12.5px] flex-1 truncate" style={{ color: colors.text }}>{it.name}</span>
            <span className="text-[12.5px] font-semibold flex-shrink-0" style={{ color: colors.heading }}>{it.display}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportTwo({ isDark = false, onNavigate }: ReportsProps) {
  const [drill, setDrill] = useState<SegKind | null>(null);
  const [userDrill, setUserDrill] = useState<UserSegKind | null>(null);
  const [cohort, setCohort] = useState<Cohort>("all");
  const [cohortOpen, setCohortOpen] = useState(false);
  // Single-agency view: agency name + optional status forced by the list it
  // was opened from (e.g. opened from "Lapsed agencies" → shows as Lapsed).
  const [agencySel, setAgencySel] = useState<{ name: string; status?: AgencyStatus } | null>(null);
  const [agencyQuery, setAgencyQuery] = useState("");
  // Users table in the agency view: search, status filter, show all.
  const [userQuery, setUserQuery] = useState("");
  const [userFilter, setUserFilter] = useState<"all" | PersonStatus>("all");
  const [showAllUsers, setShowAllUsers] = useState(false);
  // Jump to the top when switching between all agencies and one agency.
  useEffect(() => { document.querySelector("main")?.scrollTo({ top: 0 }); }, [agencySel]);
  // Switch agency (or back to all with null) and reset the users table.
  const openAgency = (sel: { name: string; status?: AgencyStatus } | null) => {
    setAgencySel(sel); setUserQuery(""); setUserFilter("all"); setShowAllUsers(false);
  };
  // Feature adoption drill-down: which agencies actually use the feature,
  // when they last used it, how heavy they are. Opens a modal with a list.
  const [featureDrill, setFeatureDrill] = useState<string | null>(null);
  // Email report preview — opens a modal with an email-formatted version
  // of the current view (portal-wide when no agency is selected, per-agency
  // otherwise). Internal users can copy/download the HTML or send it.
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailToast, setEmailToast] = useState<string | null>(null);
  useEffect(() => {
    if (!emailToast) return;
    const t = setTimeout(() => setEmailToast(null), 2400);
    return () => clearTimeout(t);
  }, [emailToast]);
  const [rangeId, setRangeId] = useState<RangeId>("30d");
  const [periodOpen, setPeriodOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [cStart, setCStart] = useState("2026-10-12");
  const [cEnd, setCEnd] = useState("2026-11-11");
  const [compare, setCompare] = useState(true);
  const viewAgencies = () => onNavigate?.("Agencies");

  const c = {
    heading: isDark ? "#F9FAFB" : "#1C2030",
    text:    isDark ? "#E5E7EB" : "#1F2937",
    muted:   isDark ? "#D1D5DB" : "#374151",
    faint:   isDark ? "#C4C8D0" : "#4B5563",
    line:    isDark ? "rgba(255,255,255,0.10)" : "#EBECF0",
    panel:   isDark ? "#14182E" : "#FFFFFF",
    panelAlt:isDark ? "#191D34" : "#FFFFFF",
    // Boxes are white on the grey Reports page background (set in DashboardShell).
    box:     isDark ? "#191D34" : "#FFFFFF",
    track:   isDark ? "rgba(255,255,255,0.08)" : "#EEEFF3",
  };

  // Adoption (cohort-scoped)
  const ds = DATASET[cohort];
  const TOTAL = ds.cur.total, LOGGED_IN = ds.cur.loggedin, ACTIVE_30 = ds.cur.active30, ACTIVE_7 = ds.cur.active7;
  const NO_LOGIN = TOTAL - LOGGED_IN, LAPSED = LOGGED_IN - ACTIVE_30;
  const pr = ds.prev;
  const pNO = pr.total - pr.loggedin;
  const adoptNow = pct(LOGGED_IN, TOTAL);
  const segCount: Record<Exclude<SegKind, "single">, number> = { all: TOTAL, loggedin: LOGGED_IN, active: ACTIVE_30, weekly: ACTIVE_7, nologin: NO_LOGIN, dormant: LAPSED };

  // Activity (range-scoped)
  const d = RANGE_DATA[rangeId];
  const tr = TRAFFIC[rangeId];
  const rangeLabel = RANGES.find(r => r.id === rangeId)!.label;
  const asOfLabel = customMode ? fmtDate(cEnd) : AS_OF;
  const periodLabel = customMode ? `${fmtShort(cStart)} – ${fmtShort(cEnd)}` : rangeLabel;
  const adoptPrevLabel = customMode ? "prior period" : PREV_AS_OF;
  const actPrevLabel = customMode ? "prior period" : d.prevLabel;
  const bindRate = Math.round((d.bound[0] / d.started[0]) * 100);
  const bindRatePrev = Math.round((d.bound[1] / d.started[1]) * 100);
  const seriesMax = Math.max(...d.series.map(s => s.c));
  const lob = LOB_SHARES.map(l => ({ lob: l.lob, premium: d.premium[0] * l.share }));

  // Overview grid: counts on top (click → drill-down list); each rate sits
  // directly under the count it's derived from (Never logged in under Tracked).
  type Metric = { label: string; value: string; rate?: string; cur: number; prev: number; unit?: string; inverse?: boolean; info: string; kind?: SegKind; userKind?: UserSegKind };
  // One row: each count carries its rate in the same box. "Active" follows
  // the selected report range, so no 30/7-day split.
  const overview: Metric[] = [
    { label: "Agencies tracked", value: TOTAL.toLocaleString(), cur: TOTAL, prev: pr.total, info: "Unique agencies in the reporting universe", kind: "all" },
    { label: "Have logged in", value: LOGGED_IN.toLocaleString(), rate: `${adoptNow}%`, cur: LOGGED_IN, prev: pr.loggedin, info: "Agencies with at least one sign-in · % of tracked agencies", kind: "loggedin" },
    { label: "Active", value: ACTIVE_30.toLocaleString(), rate: `${pct(ACTIVE_30, LOGGED_IN)}%`, cur: ACTIVE_30, prev: pr.active30, info: "Agencies with portal activity in the selected period · % of agencies that have logged in", kind: "active" },
    { label: "Never logged in", value: NO_LOGIN.toLocaleString(), rate: `${pct(NO_LOGIN, TOTAL)}%`, cur: NO_LOGIN, prev: pNO, inverse: true, info: "Invited agencies with no recorded sign-in · % of tracked agencies", kind: "nologin" },
  ];
  // Users (agents) inside those agencies — same 4×2 layout, each rate under
  // the count it comes from.
  const us = USERS[cohort].cur, up = USERS[cohort].prev;
  const PENDING = us.invited - us.activated, pPENDING = up.invited - up.activated;
  const userMetrics: Metric[] = [
    { label: "Users invited", value: us.invited.toLocaleString(), cur: us.invited, prev: up.invited, info: "All user accounts created across the agencies", userKind: "invited" },
    { label: "Activated", value: us.activated.toLocaleString(), rate: `${pct(us.activated, us.invited)}%`, cur: us.activated, prev: up.activated, info: "Users who have logged in at least once · % of invited", userKind: "activated" },
    { label: "Active", value: us.active30.toLocaleString(), rate: `${pct(us.active30, us.activated)}%`, cur: us.active30, prev: up.active30, info: "Users with portal activity in the selected period · % of activated", userKind: "uactive30" },
    { label: "Pending invites", value: PENDING.toLocaleString(), rate: `${pct(PENDING, us.invited)}%`, cur: PENDING, prev: pPENDING, inverse: true, info: "Invited users who haven't logged in yet · % of invited", userKind: "pending" },
  ];
  const winStats = [
    { label: "Active agencies", value: d.active[0].toLocaleString(), cur: d.active[0], prev: d.active[1] },
    { label: "New agencies", value: d.onboarded[0].toLocaleString(), cur: d.onboarded[0], prev: d.onboarded[1] },
    { label: "Quotes bound", value: d.bound[0].toLocaleString(), cur: d.bound[0], prev: d.bound[1] },
    { label: "Written premium", value: fmtM(d.premium[0]), cur: d.premium[0], prev: d.premium[1] },
  ];
  const trafficStats = [
    { label: "Sessions", value: tr.sessions[0].toLocaleString(), cur: tr.sessions[0], prev: tr.sessions[1] },
    { label: "Avg. session", value: fmtDur(tr.avgDur[0]), cur: tr.avgDur[0], prev: tr.avgDur[1] },
    { label: "Pages / session", value: tr.pps[0].toFixed(1), cur: tr.pps[0], prev: tr.pps[1] },
    { label: "Returning", value: `${tr.returning[0]}%`, cur: tr.returning[0], prev: tr.returning[1] },
  ];

  const panel: React.CSSProperties = { background: c.panelAlt, border: `1px solid ${c.line}`, borderRadius: 18 };

  const composition = (items: { name: string; value: number; display: string }[], donutSize = 116, legendCols = 1) => {
    const colored = items.map((it, i) => ({ ...it, color: PALETTE[i % PALETTE.length] }));
    return <Composition items={colored} size={donutSize} legendCols={legendCols} colors={{ heading: c.heading, text: c.text, faint: c.faint, track: c.track }} />;
  };
  // Hover for clickable boxes/rows: subtle background tint only — the same
  // pattern used by Learning Center / FAQs row hovers across the app. No
  // outline, no glow — the cursor and tint are enough to say "clickable".
  const hoverOn = (el: HTMLElement) => {
    el.style.background = isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB";
  };
  const hoverOff = (el: HTMLElement) => {
    el.style.background = "";
  };

  // Bold date/period text inside section subtitles.
  const b = (text: React.ReactNode) => <strong className="font-semibold" style={{ color: c.heading }}>{text}</strong>;

  // 4×2 metric panel used by the Agency and User overviews.
  const metricGrid = (title: string, subtitle: React.ReactNode, items: Metric[], mb = "mb-6") => (
    <div className={`rounded-xl overflow-hidden ${mb}`} style={{ background: c.box, border: `1px solid ${c.line}` }}>
      <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-2" style={{ borderBottom: `1px solid ${c.line}` }}>
        <div className="flex items-center gap-2">
          <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
          <h2 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>{title}</h2>
        </div>
        <span className="text-[12px]" style={{ color: c.muted }}>{subtitle}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((m, idx) => {
          const clickable = !!m.kind || !!m.userKind;
          const open = () => { if (m.kind) setDrill(m.kind); else if (m.userKind) setUserDrill(m.userKind); };
          return (
            <div key={m.label}
              role={clickable ? "button" : undefined} tabIndex={clickable ? 0 : undefined}
              onClick={open}
              onKeyDown={(e) => { if (clickable && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); } }}
              title={m.info}
              className={`px-6 py-5 transition-colors${clickable ? " cursor-pointer" : ""}`}
              style={{ borderTop: idx >= 4 ? `1px solid ${c.line}` : undefined, borderLeft: idx % 4 ? `1px solid ${c.line}` : undefined }}
              onMouseEnter={e => { if (clickable) hoverOn(e.currentTarget); }}
              onMouseLeave={e => hoverOff(e.currentTarget)}>
              {/* Clickable boxes show it on hover (tint) — no extra link text. */}
              <div className="text-[13px] font-semibold whitespace-nowrap" style={{ color: c.text }}>{m.label}</div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[30px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{m.value}</span>
                {m.rate && <span className="text-[16px] font-bold" style={{ color: c.muted }}>{m.rate}</span>}
              </div>
              <div className="mt-2.5"><DeltaPill cur={m.cur} prev={m.prev} unit={m.unit} inverse={m.inverse} isDark={isDark} /></div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Two-up "next steps" strip under each overview: icon, title, one line,
  // action link; the whole half opens its list.
  const nextSteps = (items: { key: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; title: string; action: string; text: React.ReactNode; open: () => void }[], mb = "mb-6") => (
    <div className={`rounded-xl overflow-hidden ${mb} grid grid-cols-1 lg:grid-cols-2`} style={{ background: c.box, border: `1px solid ${c.line}` }}>
      {items.map((o, i) => (
        <div key={o.key} role="button" tabIndex={0}
          onClick={o.open}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); o.open(); } }}
          className="flex items-start gap-3.5 px-6 py-5 cursor-pointer transition-colors"
          style={{ borderLeft: i ? `1px solid ${c.line}` : undefined }}
          onMouseEnter={e => hoverOn(e.currentTarget)}
          onMouseLeave={e => hoverOff(e.currentTarget)}>
          <div className="flex items-center justify-center rounded-lg flex-shrink-0" style={{ width: 36, height: 36, background: isDark ? "rgba(166,20,195,0.16)" : "rgba(166,20,195,0.08)" }}>
            <o.icon className="w-4 h-4" style={{ color: "#A614C3" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold" style={{ color: c.heading }}>{o.title}</span>
              <span className="text-[12px] font-semibold whitespace-nowrap" style={{ color: "#A614C3" }}>{o.action} →</span>
            </div>
            <p className="text-[12.5px] leading-relaxed mt-1" style={{ color: c.muted }}>{o.text}</p>
          </div>
        </div>
      ))}
    </div>
  );

  // Same boxed look as the Agency Adoption Overview: label, big value,
  // change pill (shown when Compare is on).
  const statRow = (items: { label: string; value: string; cur: number; prev: number }[]) => (
    <div className="rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4" style={{ background: c.box, border: `1px solid ${c.line}` }}>
      {items.map((s, i) => (
        <div key={s.label} className="px-6 py-5"
          style={{ borderLeft: i % 4 ? `1px solid ${c.line}` : undefined }}>
          <div className="text-[13px] font-semibold" style={{ color: c.text }}>{s.label}</div>
          <div className="flex items-center justify-between gap-3 mt-2">
            <span className="text-[30px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{s.value}</span>
            {compare && <DeltaPill cur={s.cur} prev={s.prev} isDark={isDark} />}
          </div>
        </div>
      ))}
    </div>
  );

  // ── Single-agency view ──────────────────────────────────────────────────
  const agencyView = () => {
    if (!agencySel) return null;
    const i = Math.max(0, AGENCY_POOL.findIndex(a => a.name === agencySel.name));
    const a = AGENCY_POOL[i];
    const status: AgencyStatus = agencySel.status ?? AGENCY_STATUS[i];
    const pro = PRO_MEMBERS.find(m => m.agency === a.name);
    const users = POOL_USERS[i];
    const never = status === "Never logged in", lapsed = status === "Lapsed";
    const activated = never ? 0 : Math.max(1, users - (i % 4));
    const pending = users - activated;
    // Activity scales the portal-wide sample by this agency's size; never-
    // logged-in and lapsed agencies have none in the period by definition.
    const k = never || lapsed ? 0 : users / 1200;
    const sc = (n: number) => Math.round(n * k);
    const stats = [
      { label: "Quotes started", value: sc(d.started[0]).toLocaleString(), cur: sc(d.started[0]), prev: sc(d.started[1]) },
      { label: "Submitted", value: sc(d.submitted[0]).toLocaleString(), cur: sc(d.submitted[0]), prev: sc(d.submitted[1]) },
      { label: "Bound", value: sc(d.bound[0]).toLocaleString(), cur: sc(d.bound[0]), prev: sc(d.bound[1]) },
      { label: "Written premium", value: `$${Math.round(d.premium[0] * k * 1000).toLocaleString()}K`, cur: Math.round(d.premium[0] * k * 1000), prev: Math.round(d.premium[1] * k * 1000) },
    ];
    const logins = d.series.map(p => ({ l: p.l, c: never ? 0 : lapsed ? 0 : Math.max(1, Math.round(p.c * users * 0.9)) }));
    const loginMax = Math.max(1, ...logins.map(l => l.c));
    const named = USER_POOL.filter(u => u.agency === a.name).map(u => ({ name: u.name, title: u.title, email: u.email }));
    const domain = a.email.split("@")[1];
    const people = [...named, ...FILLER_PEOPLE.map(f => ({ ...f, email: `${f.name.split(" ")[0].toLowerCase()}@${domain}` }))]
      .slice(0, users)
      .map((u, pi) => {
        const st: PersonStatus = never || pi >= activated ? "pending" : lapsed || PERSON_LAST[pi % PERSON_LAST.length].includes("5 weeks") ? "inactive" : "active";
        const last = st === "pending" ? "Invite pending" : lapsed ? "7+ weeks ago" : PERSON_LAST[pi % PERSON_LAST.length];
        return { ...u, st, last };
      });
    // Box counts come from the same people list as the table/filters.
    const act30 = people.filter(p => p.st === "active").length;
    const counts = { all: people.length, active: people.filter(p => p.st === "active").length, inactive: people.filter(p => p.st === "inactive").length, pending: people.filter(p => p.st === "pending").length };
    const q = userQuery.trim().toLowerCase();
    const matched = people.filter(p => (userFilter === "all" || p.st === userFilter) && (!q || `${p.name} ${p.email} ${p.title}`.toLowerCase().includes(q)));
    const filtering = !!q || userFilter !== "all";
    const shown = showAllUsers || filtering ? matched : matched.slice(0, 6);
    const statusColor = status === "Active"
      ? { fg: isDark ? "#6EE7B7" : "#047857", bg: isDark ? "rgba(16,185,129,0.16)" : "#D1FAE5" }
      : status === "Lapsed"
        ? { fg: isDark ? "#FCD34D" : "#92400E", bg: isDark ? "rgba(245,158,11,0.16)" : "#FEF3C7" }
        : { fg: isDark ? "#C4C8D0" : "#374151", bg: isDark ? "rgba(255,255,255,0.08)" : "#F3F4F6" };
    const box: React.CSSProperties = { background: c.box, border: `1px solid ${c.line}` };

    // Health 0–100: login recency (40) + user activation (30) + 30-day
    // engagement (30). Buckets: ≥80 Healthy · 50–79 Watch · <50 At risk.
    const hLogin = never ? 0 : lapsed ? 12 : 40;
    const hActivation = users ? Math.round((activated / users) * 30) : 0;
    const hActivity = activated ? Math.round((act30 / activated) * 30) : 0;
    const health = hLogin + hActivation + hActivity;
    const healthLabel = health >= 80 ? "Healthy" : health >= 50 ? "Watch" : "At risk";
    const healthColor = health >= 80
      ? { fg: isDark ? "#6EE7B7" : "#047857", bg: isDark ? "rgba(16,185,129,0.14)" : "#D1FAE5" }
      : health >= 50
        ? { fg: isDark ? "#FCD34D" : "#92400E", bg: isDark ? "rgba(245,158,11,0.14)" : "#FEF3C7" }
        : { fg: isDark ? "#FCA5A5" : "#B91C1C", bg: isDark ? "rgba(239,68,68,0.14)" : "#FEE2E2" };
    // Period-over-period health proxy — move 4 points in the direction
    // bound-premium moved, minus a hit if the agency is lapsed this period.
    const healthPrev = Math.max(0, Math.min(100,
      health - Math.sign(stats[3].cur - stats[3].prev) * 4 - (lapsed ? 15 : 0)));

    // Monthly $ value: ProSuite MRR (~$200/member/mo) + 15% commission on
    // bound premium annualised, divided by 12. Scaled to current period.
    const mrr = pro ? 200 : 0;
    const scaledPremiumM = d.premium[0] * k; // in $M for the period
    const commissionMo = Math.round((scaledPremiumM * 1_000_000 * 0.15) / 12);
    const monthlyValue = mrr + commissionMo;
    const arrK = Math.round((monthlyValue * 12) / 1000);
    const fmtDollar = (n: number) =>
      n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : `$${n.toLocaleString()}`;

    // Share of portal-bound premium.
    const portalShare = d.premium[0] > 0 ? (scaledPremiumM / d.premium[0]) * 100 : 0;

    // Tenure from AGENCY_SINCE[i] (e.g. "Jan 2025") to AS_OF ("Nov 11, 2026").
    const [sinceM, sinceY] = AGENCY_SINCE[i].split(" ");
    const [asM, , asY] = AS_OF.split(" ");
    const monthsTenure = Math.max(0,
      (Number(asY) - Number(sinceY)) * 12 + (MONTHS_SHORT.indexOf(asM) - MONTHS_SHORT.indexOf(sinceM)));
    const tenureLabel = monthsTenure >= 12
      ? `${Math.floor(monthsTenure / 12)}y ${monthsTenure % 12}mo`
      : `${monthsTenure}mo`;
    return (
      <>
        <button type="button" onClick={() => openAgency(null)} className="flex items-center gap-1 text-[12.5px] font-semibold mb-4 cursor-pointer" style={{ fontFamily: FONT, color: "#A614C3", background: "transparent", border: "none", padding: 0 }}>
          ← All agencies
        </button>

        {/* Agency header — identity on top, Health & Value KPIs below */}
        <div className="rounded-xl mb-6 overflow-hidden" style={box}>
          <div className="px-6 py-5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-[20px] font-bold" style={{ color: c.heading }}>{a.name}</h2>
              <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full" style={{ color: statusColor.fg, background: statusColor.bg }}>{status}</span>
              {pro && <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full" style={{ color: "#A614C3", background: isDark ? "rgba(166,20,195,0.18)" : "rgba(166,20,195,0.08)", letterSpacing: "0.04em" }}>PROSUITE</span>}
            </div>
            <div className="text-[12.5px] mt-1" style={{ color: c.muted }}>{a.contact} · {a.email} · {a.phone}</div>
          </div>
          {/* Health & Value — one strip of four KPIs. Replaces the old
              "Member since / Last login" cluster so internal users can see
              risk and dollar contribution at a glance. */}
          <div className="grid grid-cols-2 lg:grid-cols-4" style={{ borderTop: `1px solid ${c.line}` }}>
            {/* Health */}
            <div className="px-6 py-4">
              <div className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>Health</div>
              <div className="flex items-baseline gap-2.5 mt-1.5">
                <span className="text-[26px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{health}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ color: healthColor.fg, background: healthColor.bg }}>{healthLabel}</span>
              </div>
              <div className="text-[11.5px] mt-1.5 flex items-center gap-1.5" style={{ color: c.muted }}>
                <DeltaPill cur={health} prev={healthPrev} unit="" isDark={isDark} />
                <span>vs prior</span>
              </div>
            </div>
            {/* Monthly value */}
            <div className="px-6 py-4" style={{ borderLeft: `1px solid ${c.line}` }}>
              <div className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>Monthly value</div>
              <div className="flex items-baseline gap-1.5 mt-1.5">
                <span className="text-[26px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{fmtDollar(monthlyValue)}</span>
                <span className="text-[12px]" style={{ color: c.muted }}>/mo</span>
              </div>
              <div className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>
                ${arrK}K ARR {pro && <span>· incl. ProSuite MRR</span>}
              </div>
            </div>
            {/* Tenure */}
            <div className="px-6 py-4" style={{ borderLeft: `1px solid ${c.line}`, borderTop: `1px solid ${c.line}`, ...({} as React.CSSProperties) }}>
              <div className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>Tenure</div>
              <div className="text-[26px] font-extrabold leading-none tracking-tight mt-1.5" style={{ color: c.heading }}>{tenureLabel}</div>
              <div className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>
                Member since {AGENCY_SINCE[i]} · last login {never ? "never" : lapsed ? (AGENCY_LAST_LOGIN[i].includes("week") ? AGENCY_LAST_LOGIN[i] : "6 weeks ago") : AGENCY_LAST_LOGIN[i]}
              </div>
            </div>
            {/* Portal share */}
            <div className="px-6 py-4" style={{ borderLeft: `1px solid ${c.line}` }}>
              <div className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>Portal share</div>
              <div className="text-[26px] font-extrabold leading-none tracking-tight mt-1.5" style={{ color: c.heading }}>{portalShare.toFixed(1)}%</div>
              <div className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>of bound premium · {periodLabel}</div>
            </div>
          </div>
        </div>

        {/* Users */}
        <div className="rounded-xl overflow-hidden mb-6" style={box}>
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-2" style={{ borderBottom: `1px solid ${c.line}` }}>
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
              <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Users</h3>
            </div>
            <span className="text-[12px]" style={{ color: c.muted }}>Sample data</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Users", value: users },
              { label: "Activated", value: activated, sub: `${pct(activated, users)}% of users` },
              { label: "Active", value: act30, sub: `${pct(act30, activated)}% of activated` },
              { label: "Pending invites", value: pending },
            ].map((m, idx) => (
              <div key={m.label} className="px-6 py-5" style={{ borderLeft: idx % 4 ? `1px solid ${c.line}` : undefined }}>
                <div className="text-[13px] font-semibold" style={{ color: c.text }}>{m.label}</div>
                <div className="text-[30px] font-extrabold leading-none tracking-tight mt-2" style={{ color: c.heading }}>{m.value}</div>
                {m.sub && <div className="text-[11.5px] mt-2" style={{ color: c.muted }}>{m.sub}</div>}
              </div>
            ))}
          </div>
          {/* Search + status filter */}
          <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-3" style={{ borderTop: `1px solid ${c.line}` }}>
            <div className="flex items-center gap-1.5 flex-wrap">
              {([["all", "All"], ["active", "Active"], ["inactive", "Not active"], ["pending", "Invite pending"]] as ["all" | PersonStatus, string][]).map(([k, label]) => {
                const on = userFilter === k;
                return (
                  <button key={k} type="button" onClick={() => setUserFilter(k)}
                    className="px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer"
                    style={{ fontFamily: FONT, color: on ? "#FFFFFF" : c.text, background: on ? RAZZ : "transparent", border: on ? "1px solid transparent" : `1px solid ${c.line}` }}>
                    {label} <span style={{ opacity: on ? 0.85 : 0.7 }}>{counts[k]}</span>
                  </button>
                );
              })}
            </div>
            <input value={userQuery} onChange={e => setUserQuery(e.target.value)} placeholder="Search name, email or title…"
              className="px-3 py-1.5 rounded-lg text-[12.5px] outline-none" style={{ fontFamily: FONT, color: c.text, background: c.panel, border: `1px solid ${c.line}`, width: 240 }} />
          </div>
          <table className="w-full text-left" style={{ borderTop: `1px solid ${c.line}` }}>
            <thead>
              <tr className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA" }}>
                <th className="px-6 py-2.5 font-bold">Name</th>
                <th className="px-3 py-2.5 font-bold">Job title</th>
                <th className="px-3 py-2.5 font-bold">Email</th>
                <th className="px-6 py-2.5 font-bold">Last active</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(u => (
                <tr key={u.email} style={{ borderTop: `1px solid ${c.line}` }}>
                  <td className="px-6 py-3 text-[13px] font-semibold" style={{ color: c.heading }}>{u.name}</td>
                  <td className="px-3 py-3 text-[12.5px]" style={{ color: c.text }}>{u.title}</td>
                  <td className="px-3 py-3 text-[12.5px]" style={{ color: c.text }}>{u.email}</td>
                  <td className="px-6 py-3 text-[12.5px]" style={{ color: u.st === "pending" ? c.muted : c.text, fontStyle: u.st === "pending" ? "italic" : undefined }}>{u.last}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr style={{ borderTop: `1px solid ${c.line}` }}><td colSpan={4} className="px-6 py-6 text-center text-[12.5px]" style={{ color: c.muted }}>No users match.</td></tr>
              )}
            </tbody>
          </table>
          <div className="px-6 py-3 flex items-center justify-between gap-3 text-[12px]" style={{ color: c.muted, borderTop: `1px solid ${c.line}` }}>
            <span>Showing {shown.length} of {filtering ? `${matched.length} matching` : users} users</span>
            <div className="flex items-center gap-3">
              {!filtering && matched.length > 6 && (
                <button type="button" onClick={() => setShowAllUsers(v => !v)} className="font-semibold cursor-pointer" style={{ fontFamily: FONT, color: "#A614C3", background: "transparent", border: "none", padding: 0 }}>
                  {showAllUsers ? "Show fewer" : `Show all ${users} users`}
                </button>
              )}
              <button type="button" onClick={() => downloadCsv(`norbielink-${a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-users.csv`, [["Name", "Job title", "Email", "Last active"], ...matched.map(u => [u.name, u.title, u.email, u.last])])}
                className="flex items-center gap-1 font-semibold cursor-pointer" style={{ fontFamily: FONT, color: c.text, background: "transparent", border: "none", padding: 0 }}>
                <Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export
              </button>
            </div>
          </div>
        </div>

        {/* Activity */}
        <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
            <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Activity</h3>
            <SampleTag />
          </div>
          <span className="text-[12px]" style={{ color: c.muted }}>{b(periodLabel)}{compare && <> · vs {b(actPrevLabel)}</>}</span>
        </div>
        {statRow(stats)}
        <div className="p-5 mt-6 mb-6" style={panel}>
          <div className="text-[13px] font-semibold mb-5" style={{ color: c.heading }}>Logins <span style={{ color: c.faint }}>· {periodLabel}</span></div>
          {never || lapsed ? (
            <div className="text-[12.5px] py-6 text-center" style={{ color: c.muted }}>{never ? "No one at this agency has logged in yet." : "No logins in this period."}</div>
          ) : (
            <div className="flex items-end gap-3" style={{ minHeight: 120 }}>
              {logins.map(m => (
                <div key={m.l} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: c.heading }}>{m.c}</span>
                  <div className="w-full rounded-t" style={{ height: 4 + (m.c / loginMax) * 96, background: RAZZ }} />
                  <span className="text-[10.5px]" style={{ color: c.faint }}>{m.l}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quote funnel — this agency's own Marketplace → Bind pipeline, with
            overall bind rate compared against the portal average so internal
            users can tell at a glance whether the agency needs help. */}
        {(() => {
          const funnel = QUOTE_FUNNEL[rangeId].map(step => ({
            ...step,
            value: sc(step.value),
            prev: sc(step.prev),
          }));
          const top = funnel[0].value || 1;
          const agencyBind = funnel[0].value > 0 ? (funnel[4].value / funnel[0].value) * 100 : 0;
          const portalBind = QUOTE_FUNNEL[rangeId][0].value > 0
            ? (QUOTE_FUNNEL[rangeId][4].value / QUOTE_FUNNEL[rangeId][0].value) * 100
            : 0;
          const vsPortal = agencyBind - portalBind;
          return (
            <>
              <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
                  <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Quote funnel</h3>
                  <SampleTag />
                </div>
                <span className="text-[12px]" style={{ color: c.muted }}>{b(periodLabel)} · bind rate <strong style={{ color: c.heading }}>{agencyBind.toFixed(1)}%</strong> vs portal avg <strong style={{ color: c.heading }}>{portalBind.toFixed(1)}%</strong> <span style={{ color: vsPortal >= 0 ? (isDark ? "#34D399" : "#059669") : (isDark ? "#F87171" : "#DC2626") }}>({vsPortal >= 0 ? "+" : ""}{vsPortal.toFixed(1)}pp)</span></span>
              </div>
              <div className="p-5 mb-10" style={panel}>
                {never || lapsed ? (
                  <div className="text-[12.5px] py-6 text-center" style={{ color: c.muted }}>{never ? "No funnel activity — the agency hasn't logged in." : "No funnel activity in this period."}</div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {funnel.map((f, idx) => {
                      const share = Math.round((f.value / top) * 100);
                      const stepConv = idx === 0 ? null : funnel[idx - 1].value > 0 ? Math.round((f.value / funnel[idx - 1].value) * 100) : 0;
                      return (
                        <div key={f.step} className="grid items-center gap-4" style={{ gridTemplateColumns: "minmax(160px,1fr) 2.4fr 140px" }}>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{f.step}</div>
                            <div className="text-[11.5px] truncate" style={{ color: c.muted }}>{f.sub}</div>
                          </div>
                          <div className="h-[20px] rounded relative" style={{ background: c.track }}>
                            <div className="h-full rounded flex items-center justify-end pr-2" style={{ width: `${Math.max(share, 6)}%`, background: RAZZ }}>
                              <span className="text-[10.5px] font-bold text-white">{share}%</span>
                            </div>
                          </div>
                          <div className="text-right text-[12.5px] whitespace-nowrap" style={{ color: c.text }}>
                            <span className="font-semibold" style={{ color: c.heading }}>{f.value.toLocaleString()}</span>
                            {stepConv !== null && <div className="text-[11px]" style={{ color: c.muted }}>{stepConv}% from prior step</div>}
                            {stepConv === null && <div className="text-[11px]" style={{ color: c.muted }}>Entry point</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          );
        })()}

        {/* Feature footprint — which Norbielink features this agency actually
            touches, and which they don't (the "not used" column is the
            upsell / onboarding shortlist). */}
        {(() => {
          // Deterministic per-agency pick. Popular features (higher share of
          // logged-in agencies) are more likely to be in this agency's
          // footprint; never-logged-in agencies have none; lapsed have a few.
          const footprint = FEATURE_ADOPTION.map((f, fi) => {
            let used: boolean;
            if (never) used = false;
            else if (lapsed) used = fi < 3;
            else if (f.feature === "ProSuite") used = !!pro;
            else {
              const popularity = Math.round((f.agencies[0] / LOGGED_IN) * 10);
              used = ((fi + i) * 7 % 10) < popularity;
            }
            const sessions = used ? Math.max(1, Math.round((users * 0.6) * ((5 - (fi % 5)) / 5))) : 0;
            const lastUsed = used ? ["Today", "Yesterday", "3 days ago", "1 week ago", "2 weeks ago", "4 days ago"][(fi + i) % 6] : null;
            return { ...f, used, sessions, lastUsed };
          });
          const inUse = footprint.filter(f => f.used);
          const notUsed = footprint.filter(f => !f.used);
          return (
            <>
              <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
                  <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Feature footprint</h3>
                  <SampleTag />
                </div>
                <span className="text-[12px]" style={{ color: c.muted }}><strong style={{ color: c.heading }}>{inUse.length} of {FEATURE_ADOPTION.length}</strong> features in use · <strong style={{ color: c.heading }}>{notUsed.length}</strong> onboarding {notUsed.length === 1 ? "opportunity" : "opportunities"}</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
                {/* In use */}
                <div className="rounded-xl overflow-hidden" style={box}>
                  <div className="px-5 py-3 text-[11px] font-bold uppercase flex items-center justify-between" style={{ letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA", borderBottom: `1px solid ${c.line}` }}>
                    <span>In use ({inUse.length})</span>
                    <span>Sessions / Last used</span>
                  </div>
                  {inUse.length === 0 ? (
                    <div className="px-5 py-6 text-[12.5px] text-center" style={{ color: c.muted }}>No features in use.</div>
                  ) : inUse.map((f, idx) => (
                    <div key={f.feature} role="button" tabIndex={0}
                      onClick={() => setFeatureDrill(f.feature)}
                      onKeyDown={(e) => { if (e.key === "Enter") setFeatureDrill(f.feature); }}
                      onMouseEnter={e => hoverOn(e.currentTarget)}
                      onMouseLeave={e => hoverOff(e.currentTarget)}
                      className="flex items-center justify-between gap-3 px-5 py-2.5 cursor-pointer transition-colors"
                      style={{ borderTop: idx ? `1px solid ${c.line}` : undefined }}>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold truncate" style={{ color: c.heading }}>{f.feature}</div>
                      </div>
                      <div className="text-right text-[11.5px] whitespace-nowrap" style={{ color: c.muted }}>
                        <span className="font-semibold" style={{ color: c.heading }}>{f.sessions}</span>/mo · {f.lastUsed}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Not used */}
                <div className="rounded-xl overflow-hidden" style={box}>
                  <div className="px-5 py-3 text-[11px] font-bold uppercase flex items-center justify-between" style={{ letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA", borderBottom: `1px solid ${c.line}` }}>
                    <span>Not used ({notUsed.length})</span>
                    <span>Onboarding opportunity</span>
                  </div>
                  {notUsed.length === 0 ? (
                    <div className="px-5 py-6 text-[12.5px] text-center" style={{ color: c.muted }}>Agency uses every feature.</div>
                  ) : notUsed.map((f, idx) => {
                    const portalShareOf = pct(f.agencies[0], LOGGED_IN);
                    return (
                      <div key={f.feature} role="button" tabIndex={0}
                        onClick={() => setFeatureDrill(f.feature)}
                        onKeyDown={(e) => { if (e.key === "Enter") setFeatureDrill(f.feature); }}
                        onMouseEnter={e => hoverOn(e.currentTarget)}
                        onMouseLeave={e => hoverOff(e.currentTarget)}
                        className="flex items-center justify-between gap-3 px-5 py-2.5 cursor-pointer transition-colors"
                        style={{ borderTop: idx ? `1px solid ${c.line}` : undefined }}>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold truncate" style={{ color: c.heading }}>{f.feature}</div>
                          <div className="text-[11px]" style={{ color: c.faint }}>{portalShareOf}% of agencies use this</div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.faint }} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          );
        })()}

        {/* ProSuite */}
        <div className="rounded-xl px-6 py-5 mb-10" style={box}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
              <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>ProSuite</h3>
            </div>
            {pro && <span className="text-[12px]" style={{ color: c.muted }}>Member since {b(pro.since)}</span>}
          </div>
          {pro ? (
            <div className="flex flex-col">
              {pro.tools.map((t, ti) => {
                const tool = PRO_TOOLS.find(x => x.name === t);
                const n = Math.max(1, Math.round(users * [0.7, 0.55, 0.4, 0.3, 0.25][ti % 5]));
                return (
                  <div key={t} className="flex items-center justify-between gap-3 py-2.5" style={{ borderTop: ti ? `1px solid ${c.line}` : undefined }}>
                    <div>
                      <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{t}</div>
                      {tool && <div className="text-[11.5px]" style={{ color: c.muted }}>{tool.does}</div>}
                    </div>
                    <span className="text-[12.5px]" style={{ color: c.text }}>{b(n)} of {users} users</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-[12.5px]" style={{ color: c.muted }}>Not a ProSuite member.</div>
          )}
        </div>
      </>
    );
  };

  return (
    <div style={{ fontFamily: FONT, color: c.text }}>
      {/* Report header */}
      <div className="flex items-center justify-between flex-shrink-0 mb-10" style={{ height: 71, background: isDark ? "#0F1120" : "#FFFFFF", borderBottom: `0.87px solid ${c.line}`, marginTop: -24, marginLeft: -48, marginRight: -48, paddingLeft: 28, paddingRight: 28 }}>
        <h1 className="text-[22px] font-normal" style={{ color: c.heading }}>Reports</h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button type="button" onClick={() => setCohortOpen(o => !o)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}>
              <span className="truncate" style={{ maxWidth: 200 }}>{agencySel ? agencySel.name : ds.short}</span><ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.faint }} />
            </button>
            {cohortOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setCohortOpen(false)} />
                <div className="absolute right-0 top-full mt-1 rounded-lg overflow-hidden z-20" style={{ background: c.panel, border: `1px solid ${c.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", width: 260 }}>
                  {COHORTS.map(k => (
                    <button key={k} type="button" onClick={() => { setCohort(k); openAgency(null); setCohortOpen(false); }} className="w-full text-left px-3.5 py-2 text-[12.5px] flex items-center justify-between" style={{ fontFamily: FONT, color: c.text, background: !agencySel && k === cohort ? c.track : "transparent", cursor: "pointer" }}>
                      {DATASET[k].label}{!agencySel && k === cohort && <Check className="w-3.5 h-3.5" style={{ color: "#A614C3" }} strokeWidth={2.5} />}
                    </button>
                  ))}
                  {/* Single agency — search the agency list */}
                  <div className="px-3 pt-2.5 pb-1.5" style={{ borderTop: `1px solid ${c.line}` }}>
                    <div className="text-[10.5px] font-bold uppercase mb-1.5" style={{ letterSpacing: "0.08em", color: c.muted }}>Single agency</div>
                    <input autoFocus value={agencyQuery} onChange={e => setAgencyQuery(e.target.value)} placeholder="Search agencies…"
                      className="w-full px-2.5 py-1.5 rounded-md text-[12.5px] outline-none"
                      style={{ fontFamily: FONT, color: c.text, background: c.panel, border: `1px solid ${c.line}` }} />
                  </div>
                  <div className="overflow-y-auto pb-1" style={{ maxHeight: 220 }}>
                    {AGENCY_POOL.filter(a => a.name.toLowerCase().includes(agencyQuery.trim().toLowerCase())).map(a => (
                      <button key={a.name} type="button" onClick={() => { openAgency({ name: a.name }); setCohortOpen(false); setAgencyQuery(""); }}
                        className="w-full text-left px-3.5 py-1.5 text-[12.5px] flex items-center justify-between" style={{ fontFamily: FONT, color: c.text, background: agencySel?.name === a.name ? c.track : "transparent", cursor: "pointer" }}>
                        <span className="truncate">{a.name}</span>{agencySel?.name === a.name && <Check className="w-3.5 h-3.5 flex-shrink-0" style={{ color: "#A614C3" }} strokeWidth={2.5} />}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          {/* Reporting period: presets + custom date range */}
          <div className="relative">
            <button type="button" onClick={() => setPeriodOpen(o => !o)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}>
              {periodLabel}<ChevronDown className="w-3.5 h-3.5" style={{ color: c.faint }} />
            </button>
            {periodOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setPeriodOpen(false)} />
                <div className="absolute right-0 top-full mt-1 rounded-lg overflow-hidden z-20" style={{ background: c.panel, border: `1px solid ${c.line}`, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", minWidth: 236 }}>
                  {RANGES.map(r => (
                    <button key={r.id} type="button" onClick={() => { setRangeId(r.id); setCustomMode(false); setPeriodOpen(false); }} className="w-full text-left px-3.5 py-2 text-[12.5px] flex items-center justify-between" style={{ fontFamily: FONT, color: c.text, background: (!customMode && r.id === rangeId) ? c.track : "transparent", cursor: "pointer" }}>
                      {r.label}{!customMode && r.id === rangeId && <Check className="w-3.5 h-3.5" style={{ color: "#A614C3" }} strokeWidth={2.5} />}
                    </button>
                  ))}
                  <div className="p-3" style={{ borderTop: `1px solid ${c.line}` }}>
                    <div className="text-[11px] font-bold uppercase mb-2" style={{ letterSpacing: "0.08em", color: c.faint }}>Custom range</div>
                    <div className="flex items-center gap-2 mb-2">
                      <input type="date" value={cStart} onChange={e => setCStart(e.target.value)} className="flex-1 min-w-0 px-2 py-1.5 rounded text-[12px]" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.panel }} />
                      <span className="text-[12px]" style={{ color: c.faint }}>–</span>
                      <input type="date" value={cEnd} onChange={e => setCEnd(e.target.value)} className="flex-1 min-w-0 px-2 py-1.5 rounded text-[12px]" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.panel }} />
                    </div>
                    <button type="button" onClick={() => { const days = (Date.parse(cEnd) - Date.parse(cStart)) / 86400000; setRangeId(bucketFor(days)); setCustomMode(true); setPeriodOpen(false); }} className="w-full px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white cursor-pointer" style={{ fontFamily: FONT, background: RAZZ, border: "none" }}>Apply range</button>
                  </div>
                </div>
              </>
            )}
          </div>
          <button type="button" onClick={() => downloadCsv(`norbielink-adoption-${cohort}.csv`, [["Metric", "Value", `vs ${adoptPrevLabel}`], ["Cohort", ds.label, ""], ["Period", periodLabel, ""], ["Agencies tracked", TOTAL, TOTAL - pr.total], ["Have logged in", LOGGED_IN, LOGGED_IN - pr.loggedin], ["Active", ACTIVE_30, ACTIVE_30 - pr.active30], ["No recorded login", NO_LOGIN, NO_LOGIN - pNO]])}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}>
            <Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export CSV
          </button>
          <button type="button" onClick={() => setEmailOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold text-white cursor-pointer"
            style={{ fontFamily: FONT, background: RAZZ, border: "none" }}>
            <Mail className="w-3.5 h-3.5" /> Email report
          </button>
        </div>
      </div>

      {agencySel ? agencyView() : (<>
      {/* Overview — agencies (the account) then users (the people in them) */}
      {metricGrid("Agency Adoption Overview", <>{ds.label} · snapshot {b(asOfLabel)} · change vs {b(adoptPrevLabel)}{cohort !== "all" && " · wave figures are sample data"}</>, overview)}

      {/* Agency next steps — never logged in / lapsed */}
      {nextSteps([
        { key: "nologin", icon: UserPlus, title: "Ready to onboard", action: "Onboard", open: () => setDrill("nologin"),
          text: <><strong style={{ color: c.heading }}>{NO_LOGIN} agencies</strong> haven&apos;t logged in yet.</> },
        { key: "dormant", icon: RefreshCw, title: "Ready to re-engage", action: "Re-engage", open: () => setDrill("dormant"),
          text: <><strong style={{ color: c.heading }}>{LAPSED} agencies</strong> have used NorbieLink before but not in this period.</> },
      ])}

      {metricGrid("User Activity", <>Agents inside these agencies · change vs {b(adoptPrevLabel)} · sample data</>, userMetrics, "mb-10")}


      {/* ── Activity & traffic ──────────────────────────────────────────── */}
      <div className="pt-8" style={{ borderTop: `1px solid ${c.line}` }}>
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
            <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Activity &amp; traffic</h3>
            <SampleTag />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px]" style={{ color: c.muted }}>{b(periodLabel)}{compare && <> · vs {b(actPrevLabel)}</>}</span>
            <button type="button" onClick={() => setCompare(v => !v)} className="flex items-center gap-2 text-[12.5px] font-medium cursor-pointer" style={{ fontFamily: FONT, color: c.muted }}>
              <span className="flex items-center justify-center" style={{ width: 15, height: 15, borderRadius: 4, border: `1.5px solid ${compare ? "#A614C3" : c.line}`, background: compare ? RAZZ : "transparent" }}>{compare && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}</span>
              Compare
            </button>
          </div>
        </div>

        {statRow(winStats)}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <div className="p-5" style={panel}>
            <div className="text-[13px] font-semibold mb-5" style={{ color: c.heading }}>New agencies onboarded <span style={{ color: c.faint }}>· {periodLabel}</span></div>
            <div className="flex items-end gap-3" style={{ minHeight: 120 }}>
              {d.series.map(m => (
                <div key={m.l} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: c.heading }}>{m.c}</span>
                  <div className="w-full rounded-t" style={{ height: 8 + (m.c / seriesMax) * 92, background: RAZZ }} />
                  <span className="text-[10.5px]" style={{ color: c.faint }}>{m.l}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-5" style={panel}>
            <div className="flex items-baseline justify-between mb-5">
              <span className="text-[13px] font-semibold" style={{ color: c.heading }}>Quote-to-bind</span>
              <span className="text-[12px] flex items-center gap-2" style={{ color: c.muted }}>{bindRate}% bind rate {compare && <Delta cur={bindRate} prev={bindRatePrev} label={actPrevLabel} isDark={isDark} />}</span>
            </div>
            <div className="flex flex-col gap-3">
              {[{ l: "Started", v: d.started[0] }, { l: "Submitted", v: d.submitted[0] }, { l: "Bound", v: d.bound[0] }].map(f => {
                const p = Math.round((f.v / d.started[0]) * 100);
                return (
                  <div key={f.l} className="flex items-center gap-3">
                    <div className="text-[12px] flex-shrink-0 text-right" style={{ color: c.text, width: 72 }}>{f.l}</div>
                    <div className="flex-1 h-[18px] rounded" style={{ background: c.track }}><div className="h-full rounded" style={{ width: `${Math.max(p, 2)}%`, background: RAZZ }} /></div>
                    <div className="text-[12px] font-semibold flex-shrink-0 text-right" style={{ color: c.heading, width: 86 }}>{f.v.toLocaleString()} · {p}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-5 mt-6 mb-10" style={panel}>
          <div className="flex items-baseline justify-between mb-5">
            <span className="text-[13px] font-semibold" style={{ color: c.heading }}>Written premium by line of business</span>
            <span className="text-[12px]" style={{ color: c.muted }}>{fmtM(d.premium[0])} · {periodLabel}</span>
          </div>
          {composition(lob.map(l => ({ name: l.lob, value: l.premium, display: fmtM(l.premium) })), 128, 2)}
        </div>

        {/* Traffic */}
        <div className="flex items-center gap-2 mb-6"><div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} /><h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Web traffic</h3><SampleTag /></div>
        {statRow(trafficStats)}

        <div className="p-5 mt-8 mb-6" style={panel}>
          <div className="text-[13px] font-semibold mb-5" style={{ color: c.heading }}>Most-visited modules <span style={{ color: c.faint }}>· share of page views</span></div>
          {composition(TOP_MODULES.map(m => ({ name: m.name, value: m.share, display: `${m.share}%` })), 128, 2)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
          {[{ t: "Traffic sources", items: SOURCES, w: 96 }, { t: "Devices", items: DEVICES, w: 72 }, { t: "Top states", items: STATES, w: 44 }].map(col => (
            <div key={col.t} className="p-5" style={panel}>
              <div className="text-[13px] font-semibold mb-5" style={{ color: c.heading }}>{col.t}</div>
              {composition(col.items.map(i => ({ name: i.name, value: i.share, display: `${i.share}%` })), 96, 1)}
            </div>
          ))}
        </div>
      </div>

      {/* ── Product funnel: Marketplace → Appetite → Submit → Quote → Bind */}
      <div className="pt-8 mb-10" style={{ borderTop: `1px solid ${c.line}` }}>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
          <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Quote funnel</h3>
          <SampleTag />
        </div>
        <p className="text-[12px] mb-6" style={{ color: c.muted }}>Marketplace browse through policy bind · {b(periodLabel)} · vs {b(actPrevLabel)}</p>

        {(() => {
          const funnel = QUOTE_FUNNEL[rangeId];
          const top = funnel[0].value;
          return (
            <div className="p-5" style={panel}>
              <div className="flex flex-col gap-4">
                {funnel.map((f, i) => {
                  const share = Math.round((f.value / top) * 100);
                  const stepConv = i === 0 ? null : Math.round((f.value / funnel[i - 1].value) * 100);
                  const prevShare = Math.round((funnel[i].prev / funnel[0].prev) * 100);
                  return (
                    <div key={f.step} className="grid items-center gap-4" style={{ gridTemplateColumns: "minmax(170px,1fr) 2.4fr 170px 120px" }}>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{f.step}</div>
                        <div className="text-[11.5px] truncate" style={{ color: c.muted }}>{f.sub}</div>
                      </div>
                      <div className="h-[22px] rounded relative" style={{ background: c.track }}>
                        <div className="h-full rounded flex items-center justify-end pr-2" style={{ width: `${Math.max(share, 6)}%`, background: RAZZ }}>
                          <span className="text-[10.5px] font-bold text-white">{share}%</span>
                        </div>
                      </div>
                      <div className="text-[12.5px] text-right whitespace-nowrap" style={{ color: c.text }}>
                        <span className="font-semibold" style={{ color: c.heading }}>{f.value.toLocaleString()}</span>
                        {stepConv !== null && <div className="text-[11px]" style={{ color: c.muted }}>{stepConv}% from prior step</div>}
                        {stepConv === null && <div className="text-[11px]" style={{ color: c.muted }}>Entry point</div>}
                      </div>
                      <div className="justify-self-end">
                        <DeltaPill cur={share} prev={prevShare} unit="pp" isDark={isDark} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 pt-4 grid grid-cols-2 lg:grid-cols-4 gap-4" style={{ borderTop: `1px solid ${c.line}` }}>
                {[
                  { l: "Browse → Submit", v: `${Math.round((funnel[2].value / funnel[0].value) * 100)}%`, s: "Marketplace to submission" },
                  { l: "Submit → Quote",  v: `${Math.round((funnel[3].value / funnel[2].value) * 100)}%`, s: "Carrier returned a quote" },
                  { l: "Quote → Bind",    v: `${Math.round((funnel[4].value / funnel[3].value) * 100)}%`, s: "Converted to policy" },
                  { l: "Overall bind rate", v: `${Math.round((funnel[4].value / funnel[0].value) * 100 * 10) / 10}%`, s: "Marketplace view to bind" },
                ].map(k => (
                  <div key={k.l}>
                    <div className="text-[11px] font-semibold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>{k.l}</div>
                    <div className="text-[22px] font-extrabold leading-tight mt-1" style={{ color: c.heading }}>{k.v}</div>
                    <div className="text-[11px]" style={{ color: c.faint }}>{k.s}</div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── ProSuite: who's on it and which tools they use ─────────────── */}
      <div className="pt-8 mb-10" style={{ borderTop: `1px solid ${c.line}` }}>
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
            <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>ProSuite</h3>
            <SampleTag />
          </div>
          <button type="button"
            onClick={() => downloadCsv("norbielink-prosuite-members.csv", [["Agency", "Contact", "State", "Member since", "Users", "Tools used", "Last active"], ...PRO_MEMBERS.map(m => [m.agency, m.contact, m.state, m.since, m.users, m.tools.join("; "), m.lastActive])])}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer"
            style={{ fontFamily: FONT, color: c.text, background: c.panel, border: `1px solid ${c.line}` }}>
            <Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export members
          </button>
        </div>

        {/* Summary */}
        <div className="rounded-xl overflow-hidden mb-6 grid grid-cols-2 lg:grid-cols-4" style={{ background: c.box, border: `1px solid ${c.line}` }}>
          {[
            { label: "ProSuite members", value: PRO_STATS.members[0].toLocaleString(), sub: `${pct(PRO_STATS.members[0], LOGGED_IN)}% of logged-in agencies`, cur: PRO_STATS.members[0], prev: PRO_STATS.members[1] },
            { label: "New this period", value: PRO_STATS.newMembers[0].toLocaleString(), sub: periodLabel, cur: PRO_STATS.newMembers[0], prev: PRO_STATS.newMembers[1] },
            { label: "Avg. tools per agency", value: PRO_STATS.avgTools[0].toFixed(1), sub: `of ${PRO_TOOLS.length} ProSuite tools`, cur: PRO_STATS.avgTools[0], prev: PRO_STATS.avgTools[1] },
            { label: "Renewals due · 60 days", value: PRO_STATS.renewals60.toLocaleString(), sub: "Annual plan renewals coming up", cur: null as number | null, prev: null as number | null },
          ].map((m, i) => (
            <div key={m.label} className="px-6 py-5" style={{ borderLeft: i % 2 ? `1px solid ${c.line}` : undefined, borderTop: i >= 2 ? `1px solid ${c.line}` : undefined }}>
              <div className="text-[13px] font-semibold" style={{ color: c.text }}>{m.label}</div>
              <div className="flex items-center justify-between gap-3 mt-2">
                <span className="text-[30px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{m.value}</span>
                {m.cur !== null && m.prev !== null && <DeltaPill cur={m.cur} prev={m.prev} isDark={isDark} />}
              </div>
              <div className="text-[11.5px] mt-2" style={{ color: c.muted }}>{m.sub}</div>
            </div>
          ))}
        </div>

        {/* ── Subscription economics ─────────────────────────────────── */}
        {(() => {
          const netSubs  = PRO_SUBS.newSubs[0] - PRO_SUBS.cancelsVol[0] - PRO_SUBS.cancelsInv[0];
          const netPrev  = PRO_SUBS.newSubs[1] - PRO_SUBS.cancelsVol[1] - PRO_SUBS.cancelsInv[1];
          const totalCancels = PRO_SUBS.cancelsVol[0] + PRO_SUBS.cancelsInv[0];
          const churnRate = Math.round((totalCancels / PRO_STATS.members[0]) * 1000) / 10;
          const churnPrev = Math.round(((PRO_SUBS.cancelsVol[1] + PRO_SUBS.cancelsInv[1]) / PRO_STATS.members[1]) * 1000) / 10;
          const fmtMoney = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toLocaleString()}`;
          return (
            <div className="mb-6">
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
                <span className="text-[13px] font-semibold" style={{ color: c.heading }}>Subscription · new, cancelled, net</span>
                <span className="text-[12px]" style={{ color: c.muted }}>{b(periodLabel)} · vs {b(actPrevLabel)}</span>
              </div>
              <div className="rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4" style={{ background: c.box, border: `1px solid ${c.line}` }}>
                {[
                  { label: "MRR",               value: fmtMoney(PRO_SUBS.mrr[0]), sub: "Monthly recurring revenue", cur: PRO_SUBS.mrr[0],      prev: PRO_SUBS.mrr[1] },
                  { label: "New subscriptions", value: PRO_SUBS.newSubs[0].toString(), sub: "Paid signups this period", cur: PRO_SUBS.newSubs[0], prev: PRO_SUBS.newSubs[1] },
                  { label: "Cancellations",     value: totalCancels.toString(), sub: `${PRO_SUBS.cancelsVol[0]} voluntary · ${PRO_SUBS.cancelsInv[0]} payment failed`, cur: totalCancels, prev: PRO_SUBS.cancelsVol[1] + PRO_SUBS.cancelsInv[1], inverse: true },
                  { label: "Net new",           value: (netSubs >= 0 ? "+" : "") + netSubs.toString(), sub: "New minus cancelled",       cur: netSubs,               prev: netPrev },
                ].map((m, i) => (
                  <div key={m.label} className="px-6 py-5" style={{ borderLeft: i % 2 ? `1px solid ${c.line}` : undefined, borderTop: i >= 2 ? `1px solid ${c.line}` : undefined }}>
                    <div className="text-[13px] font-semibold" style={{ color: c.text }}>{m.label}</div>
                    <div className="flex items-center justify-between gap-3 mt-2">
                      <span className="text-[30px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{m.value}</span>
                      <DeltaPill cur={m.cur} prev={m.prev} isDark={isDark} inverse={m.inverse} />
                    </div>
                    <div className="text-[11.5px] mt-2" style={{ color: c.muted }}>{m.sub}</div>
                  </div>
                ))}
              </div>

              {/* Churn + Reasons row */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-6">
                <div className="p-5 lg:col-span-2" style={panel}>
                  <div className="text-[13px] font-semibold mb-1" style={{ color: c.heading }}>Churn rate</div>
                  <div className="text-[11.5px] mb-4" style={{ color: c.muted }}>Cancellations ÷ members</div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-[44px] font-extrabold leading-none tracking-tight" style={{ color: c.heading }}>{churnRate}%</span>
                    <DeltaPill cur={churnRate} prev={churnPrev} unit="pp" isDark={isDark} inverse />
                  </div>
                  <div className="mt-5 pt-4 grid grid-cols-2 gap-3" style={{ borderTop: `1px solid ${c.line}` }}>
                    <div>
                      <div className="text-[11px] font-semibold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>Trial → Paid</div>
                      <div className="text-[18px] font-bold mt-1" style={{ color: c.heading }}>{PRO_SUBS.trialToPaid[0]}%</div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>ARR</div>
                      <div className="text-[18px] font-bold mt-1" style={{ color: c.heading }}>${(PRO_SUBS.arr[0] / 1000).toFixed(0)}k</div>
                    </div>
                  </div>
                </div>
                <div className="p-5 lg:col-span-3" style={panel}>
                  <div className="flex items-baseline justify-between mb-4">
                    <span className="text-[13px] font-semibold" style={{ color: c.heading }}>Cancellation reasons</span>
                    <span className="text-[12px]" style={{ color: c.muted }}>From exit survey · last 90 days · n={PRO_CANCEL_REASONS.reduce((s, r) => s + r.count, 0)}</span>
                  </div>
                  <div className="flex flex-col">
                    {PRO_CANCEL_REASONS.map((r, i) => (
                      <div key={r.reason} className="grid items-center gap-3 py-2.5" style={{ gridTemplateColumns: "minmax(150px,1fr) 2fr 80px", borderTop: i ? `1px solid ${c.line}` : undefined }}>
                        <div className="text-[12.5px]" style={{ color: c.text }}>{r.reason}</div>
                        <div className="h-[10px] rounded-full" style={{ background: c.track }}>
                          <div className="h-full rounded-full" style={{ width: `${Math.max(r.share, 2)}%`, background: RAZZ }} />
                        </div>
                        <div className="text-[12px] text-right" style={{ color: c.text }}>
                          <span className="font-semibold" style={{ color: c.heading }}>{r.share}%</span> · {r.count}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tool usage */}
        <div className="p-5 mb-6" style={panel}>
          <div className="flex items-baseline justify-between gap-3 flex-wrap mb-4">
            <span className="text-[13px] font-semibold" style={{ color: c.heading }}>Tools in use</span>
            <span className="text-[12px]" style={{ color: c.muted }}>Agencies and users on each tool · share of {PRO_STATS.members[0]} member agencies</span>
          </div>
          <div className="flex flex-col">
            {PRO_TOOLS.map((t, i) => {
              const share = pct(t.using[0], PRO_STATS.members[0]);
              return (
                <div key={t.name} className="grid items-center gap-4 py-3" style={{ gridTemplateColumns: "minmax(170px,1.1fr) 2fr 190px 104px", borderTop: i ? `1px solid ${c.line}` : undefined }}>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{t.name}</div>
                    <div className="text-[11.5px] truncate" style={{ color: c.muted }}>{t.does}</div>
                  </div>
                  <div className="h-[10px] rounded-full" style={{ background: c.track }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.max(share, 2)}%`, background: RAZZ }} />
                  </div>
                  <div className="text-[12.5px] text-right whitespace-nowrap" style={{ color: c.text }}>
                    <span className="font-semibold" style={{ color: c.heading }}>{t.using[0]}</span> agencies · {share}%
                    <div className="text-[11px]" style={{ color: c.muted }}>{t.users} users · {t.active30} agencies active</div>
                  </div>
                  <div className="justify-self-end"><DeltaPill cur={t.using[0]} prev={t.using[1]} isDark={isDark} /></div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Members */}
        <div className="rounded-xl overflow-hidden" style={{ background: c.box, border: `1px solid ${c.line}` }}>
          <div className="px-5 py-4 flex items-baseline justify-between gap-3" style={{ borderBottom: `1px solid ${c.line}` }}>
            <span className="text-[13px] font-semibold" style={{ color: c.heading }}>ProSuite members</span>
            <span className="text-[12px]" style={{ color: c.muted }}>Showing {PRO_MEMBERS.length} of {PRO_STATS.members[0]} · most recently active</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left" style={{ minWidth: 760 }}>
              <thead>
                <tr className="text-[11px] font-bold uppercase" style={{ letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA" }}>
                  <th className="px-5 py-2.5 font-bold">Agency</th>
                  <th className="px-3 py-2.5 font-bold">Member since</th>
                  <th className="px-3 py-2.5 font-bold text-right">Users</th>
                  <th className="px-3 py-2.5 font-bold">Tools used</th>
                  <th className="px-5 py-2.5 font-bold">Last active</th>
                </tr>
              </thead>
              <tbody>
                {PRO_MEMBERS.map(m => (
                  <tr key={m.agency} onClick={() => openAgency({ name: m.agency, status: "Active" })} className="cursor-pointer transition-colors"
                    onMouseEnter={e => hoverOn(e.currentTarget)}
                    onMouseLeave={e => hoverOff(e.currentTarget)}
                    style={{ borderTop: `1px solid ${c.line}` }}>
                    <td className="px-5 py-3">
                      <div className="text-[13px] font-semibold" style={{ color: c.heading }}>{m.agency}</div>
                      <div className="text-[11.5px]" style={{ color: c.muted }}>{m.contact} · {m.state}</div>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] whitespace-nowrap" style={{ color: c.text }}>{m.since}</td>
                    <td className="px-3 py-3 text-[12.5px] text-right" style={{ color: c.text }}>{m.users}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {m.tools.map(tool => (
                          <span key={tool} className="text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ color: isDark ? "#E9B8F2" : "#7E0F95", background: isDark ? "rgba(166,20,195,0.18)" : "rgba(166,20,195,0.08)" }}>{tool}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[12.5px] whitespace-nowrap" style={{ color: c.text }}>{m.lastActive}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Feature adoption: are we using the thing we built? ─────────── */}
      <div className="pt-8 mb-10" style={{ borderTop: `1px solid ${c.line}` }}>
        <div className="flex items-start justify-between gap-4 flex-wrap mb-2">
          <div className="flex items-center gap-2">
            <div className="w-1 h-4 rounded-full flex-shrink-0" style={{ background: RAZZ }} />
            <h3 className="text-[13px] font-bold uppercase" style={{ letterSpacing: "0.06em", color: c.heading }}>Feature adoption</h3>
            <SampleTag />
          </div>
          <button type="button"
            onClick={() => downloadCsv("norbielink-feature-adoption.csv", [["Feature", "Agencies", "Share of logged-in", "vs prior", "Users", "Median freq"], ...FEATURE_ADOPTION.map(f => [f.feature, f.agencies[0], `${pct(f.agencies[0], LOGGED_IN)}%`, f.agencies[0] - f.agencies[1], f.users, f.freq])])}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer"
            style={{ fontFamily: FONT, color: c.text, background: c.panel, border: `1px solid ${c.line}` }}>
            <Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export
          </button>
        </div>
        <p className="text-[12px] mb-6" style={{ color: c.muted }}>Agencies that touched each feature in the period · share of {b(`${LOGGED_IN} logged-in agencies`)} · vs {b(actPrevLabel)}</p>

        <div className="rounded-xl overflow-hidden" style={{ background: c.box, border: `1px solid ${c.line}` }}>
          <div className="grid gap-4 px-5 py-2.5 text-[11px] font-bold uppercase whitespace-nowrap" style={{ gridTemplateColumns: "minmax(160px,1.4fr) 2fr 160px 90px 110px 20px", letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA" }}>
            <div>Feature</div>
            <div>Share of logged-in agencies</div>
            <div className="text-right">Agencies</div>
            <div className="text-right">Users</div>
            <div className="text-right">Freq / mo</div>
            <div />
          </div>
          {FEATURE_ADOPTION.map((f, i) => {
            const share = pct(f.agencies[0], LOGGED_IN);
            const sharePrev = pct(f.agencies[1], LOGGED_IN);
            return (
              <div key={f.feature} role="button" tabIndex={0}
                onClick={() => setFeatureDrill(f.feature)}
                onKeyDown={(e) => { if (e.key === "Enter") setFeatureDrill(f.feature); }}
                onMouseEnter={e => hoverOn(e.currentTarget)}
                onMouseLeave={e => hoverOff(e.currentTarget)}
                className="grid items-center gap-4 px-5 py-3 cursor-pointer transition-colors"
                style={{ gridTemplateColumns: "minmax(160px,1.4fr) 2fr 160px 90px 110px 20px", borderTop: `1px solid ${c.line}` }}>
                <div className="text-[13px] font-semibold truncate" style={{ color: c.heading }}>{f.feature}</div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-[12px] rounded-full" style={{ background: c.track }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.max(share, 2)}%`, background: RAZZ }} />
                  </div>
                  <span className="text-[12px] font-semibold tabular-nums" style={{ color: c.heading, width: 36, textAlign: "right" }}>{share}%</span>
                </div>
                <div className="text-right text-[12.5px] whitespace-nowrap flex items-center justify-end gap-2" style={{ color: c.text }}>
                  <span className="font-semibold" style={{ color: c.heading }}>{f.agencies[0]}</span>
                  <DeltaPill cur={share} prev={sharePrev} unit="pp" isDark={isDark} />
                </div>
                <div className="text-right text-[12.5px]" style={{ color: c.text }}>{f.users}</div>
                <div className="text-right text-[12px] whitespace-nowrap" style={{ color: c.muted }}>{f.freq}</div>
                <ChevronRight className="w-3.5 h-3.5 justify-self-end" style={{ color: c.faint }} />
              </div>
            );
          })}
        </div>
        <p className="text-[11px] mt-3" style={{ color: c.faint }}>Click a feature to see which agencies are using it and when they last used it.</p>
      </div>

      </>)}

      {/* Source footer */}
      <div className="flex items-end justify-between gap-6 flex-wrap pb-2">
        <p className="text-[10.5px] leading-relaxed" style={{ color: c.faint, maxWidth: 820 }}>Source: NorbieLink login and activity data, snapshot as of {asOfLabel}, reporting period {periodLabel}, compared with the {adoptPrevLabel}. Cohort: {ds.label}. Activity, traffic and premium figures are sample data; custom ranges map to the nearest sample window.</p>
        <span className="text-[10.5px] font-semibold uppercase" style={{ letterSpacing: "0.1em", color: c.faint }}>Powered by BTIS</span>
      </div>

      {/* Drill-down modal */}
      {drill && (() => {
        const seg = buildSegment(drill, drill === "single" ? USERS[cohort].cur.single : segCount[drill]);
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)" }} onClick={() => setDrill(null)}>
            <div className="rounded-2xl w-[640px] max-w-[94vw] max-h-[84vh] flex flex-col" style={{ background: c.panel, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", fontFamily: FONT }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4" style={{ borderBottom: `1px solid ${c.line}` }}>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2"><span className="text-[20px] font-bold" style={{ color: c.heading }}>{seg.count.toLocaleString()}</span><h3 className="text-[14px] font-semibold" style={{ color: c.heading }}>{seg.title}</h3></div>
                  <p className="text-[12px] mt-0.5" style={{ color: c.muted }}>{seg.note} · {ds.label}</p>
                </div>
                <button type="button" onClick={() => setDrill(null)} aria-label="Close" className="p-1.5 rounded-md cursor-pointer flex-shrink-0" style={{ color: c.faint, border: "none", background: "transparent" }}><X className="w-4 h-4" /></button>
              </div>
              <div className="overflow-y-auto px-6 py-2" style={{ minHeight: 120 }}>
                {seg.rows.map((r, i) => (
                  <div key={r.name} role="button" tabIndex={0}
                    onClick={() => { openAgency({ name: r.name, status: seg.kind === "nologin" ? "Never logged in" : seg.kind === "dormant" ? "Lapsed" : seg.kind === "all" ? undefined : "Active" }); setDrill(null); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { openAgency({ name: r.name }); setDrill(null); } }}
                    className="flex items-start justify-between gap-3 py-3 px-2 -mx-2 cursor-pointer transition-colors"
                    onMouseEnter={e => hoverOn(e.currentTarget)}
                    onMouseLeave={e => hoverOff(e.currentTarget)}
                    style={{ borderBottom: i === seg.rows.length - 1 ? "none" : `1px solid ${c.line}` }}>
                    <div className="min-w-0"><div className="text-[13px] font-medium truncate" style={{ color: c.text }}>{r.name}</div><div className="text-[11.5px] mt-0.5 truncate" style={{ color: c.muted }}>{r.contact} · {r.email} · {r.phone}</div></div>
                    <div className="flex-shrink-0 text-right pt-0.5">
                      <div className="text-[12px] font-semibold" style={{ color: c.text }}>{r.users} users · {r.activeUsers} active</div>
                      <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{r.meta}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 px-6 py-4" style={{ borderTop: `1px solid ${c.line}` }}>
                <span className="text-[11.5px]" style={{ color: c.faint }}>Showing {seg.rows.length} of {seg.count.toLocaleString()} · sample data</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => downloadCsv(`norbielink-${seg.kind}-${cohort}.csv`, [["Agency", "Contact", "Email", "Phone", "Users", "Active users", "Status"], ...seg.rows.map(r => [r.name, r.contact, r.email, r.phone, r.users, r.activeUsers, r.meta])])} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}><Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export CSV</button>
                  <button type="button" onClick={() => { setDrill(null); viewAgencies(); }} className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold text-white cursor-pointer" style={{ fontFamily: FONT, background: RAZZ, border: "none" }}>Open in Agencies</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* User drill-down modal — people, not agencies */}
      {userDrill && (() => {
        const info = USER_SEG_INFO[userDrill];
        const count = { invited: us.invited, activated: us.activated, uactive30: us.active30, uactive7: us.active7, pending: PENDING }[userDrill];
        const rows = USER_POOL.map((u, i) => ({ ...u, meta: info.meta(i) }));
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)" }} onClick={() => setUserDrill(null)}>
            <div className="rounded-2xl w-[640px] max-w-[94vw] max-h-[84vh] flex flex-col" style={{ background: c.panel, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", fontFamily: FONT }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4" style={{ borderBottom: `1px solid ${c.line}` }}>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2"><span className="text-[20px] font-bold" style={{ color: c.heading }}>{count.toLocaleString()}</span><h3 className="text-[14px] font-semibold" style={{ color: c.heading }}>{info.title}</h3></div>
                  <p className="text-[12px] mt-0.5" style={{ color: c.muted }}>{info.note} · {ds.label}</p>
                </div>
                <button type="button" onClick={() => setUserDrill(null)} aria-label="Close" className="p-1.5 rounded-md cursor-pointer flex-shrink-0" style={{ color: c.faint, border: "none", background: "transparent" }}><X className="w-4 h-4" /></button>
              </div>
              <div className="overflow-y-auto px-6 py-2" style={{ minHeight: 120 }}>
                {rows.map((r, i) => (
                  <div key={r.email} className="flex items-start justify-between gap-3 py-3" style={{ borderBottom: i === rows.length - 1 ? "none" : `1px solid ${c.line}` }}>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate" style={{ color: c.text }}>{r.name} <span className="font-normal" style={{ color: c.muted }}>· {r.title}</span></div>
                      <div className="text-[11.5px] mt-0.5 truncate" style={{ color: c.muted }}>{r.agency} · {r.email}</div>
                    </div>
                    <span className="text-[11.5px] flex-shrink-0 text-right pt-0.5" style={{ color: c.muted }}>{r.meta}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 px-6 py-4" style={{ borderTop: `1px solid ${c.line}` }}>
                <span className="text-[11.5px]" style={{ color: c.faint }}>Showing {rows.length} of {count.toLocaleString()} · sample data</span>
                <button type="button" onClick={() => downloadCsv(`norbielink-users-${userDrill}-${cohort}.csv`, [["Name", "Job title", "Agency", "Email", "Status"], ...rows.map(r => [r.name, r.title, r.agency, r.email, r.meta])])} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}><Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export CSV</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Feature adoption drill — who's using it, how heavy, last touched */}
      {featureDrill && (() => {
        const f = FEATURE_ADOPTION.find(x => x.feature === featureDrill);
        if (!f) return null;
        const share = pct(f.agencies[0], LOGGED_IN);
        // Build sample per-agency usage. Deterministic from the agency index
        // so the list is stable across renders. Session count scales down by
        // row so the top rows look like the heaviest users.
        const rows = AGENCY_POOL.slice(0, Math.min(f.agencies[0], 12)).map((a, i) => ({
          ...a,
          sessions: Math.max(1, Math.round(30 - i * 2.3 + (f.feature.length % 5))),
          users: POOL_USERS[i % POOL_USERS.length],
          lastUsed: ["Today", "Yesterday", "2 days ago", "3 days ago", "5 days ago", "1 week ago", "2 weeks ago", "3 weeks ago"][i % 8],
        }));
        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: "rgba(0,0,0,0.45)" }} onClick={() => setFeatureDrill(null)}>
            <div className="rounded-2xl w-[720px] max-w-[94vw] max-h-[84vh] flex flex-col" style={{ background: c.panel, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", fontFamily: FONT }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4" style={{ borderBottom: `1px solid ${c.line}` }}>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[20px] font-bold" style={{ color: c.heading }}>{f.feature}</span>
                    <span className="text-[12px] px-2 py-0.5 rounded-full font-semibold" style={{ color: "#A614C3", background: "rgba(166,20,195,0.10)" }}>Feature</span>
                  </div>
                  <p className="text-[12px] mt-0.5" style={{ color: c.muted }}>{f.agencies[0]} agencies · {f.users} users · {f.freq} median · {share}% of logged-in agencies</p>
                </div>
                <button type="button" onClick={() => setFeatureDrill(null)} aria-label="Close" className="p-1.5 rounded-md cursor-pointer flex-shrink-0" style={{ color: c.faint, border: "none", background: "transparent" }}><X className="w-4 h-4" /></button>
              </div>

              {/* Mini stats row */}
              <div className="grid grid-cols-4 gap-0 px-6 py-4" style={{ borderBottom: `1px solid ${c.line}` }}>
                {[
                  { l: "Active agencies", v: f.agencies[0].toString(), s: `${share}% of logged-in` },
                  { l: "Change vs prior", v: `${f.agencies[0] - f.agencies[1] >= 0 ? "+" : ""}${f.agencies[0] - f.agencies[1]}`, s: "agencies" },
                  { l: "Users", v: f.users.toString(), s: "unique" },
                  { l: "Median freq", v: f.freq, s: "per agency" },
                ].map((k, i) => (
                  <div key={k.l} style={{ borderLeft: i ? `1px solid ${c.line}` : undefined, paddingLeft: i ? 16 : 0, paddingRight: 16 }}>
                    <div className="text-[10.5px] font-semibold uppercase" style={{ letterSpacing: "0.06em", color: c.muted }}>{k.l}</div>
                    <div className="text-[18px] font-extrabold mt-1" style={{ color: c.heading }}>{k.v}</div>
                    <div className="text-[10.5px]" style={{ color: c.faint }}>{k.s}</div>
                  </div>
                ))}
              </div>

              <div className="overflow-y-auto" style={{ minHeight: 160 }}>
                <div className="grid gap-3 px-6 py-2 text-[11px] font-bold uppercase whitespace-nowrap" style={{ gridTemplateColumns: "minmax(200px,1.6fr) 90px 110px 100px", letterSpacing: "0.08em", color: c.muted, background: isDark ? "#1E2240" : "#F7F8FA" }}>
                  <div>Agency</div>
                  <div className="text-right">Users</div>
                  <div className="text-right">Sessions / mo</div>
                  <div className="text-right">Last used</div>
                </div>
                {rows.map((r, i) => (
                  <div key={r.name} role="button" tabIndex={0}
                    onClick={() => { setFeatureDrill(null); openAgency({ name: r.name, status: "Active" }); }}
                    onKeyDown={(e) => { if (e.key === "Enter") { setFeatureDrill(null); openAgency({ name: r.name }); } }}
                    onMouseEnter={e => hoverOn(e.currentTarget)}
                    onMouseLeave={e => hoverOff(e.currentTarget)}
                    className="grid items-center gap-3 px-6 py-3 cursor-pointer transition-colors"
                    style={{ gridTemplateColumns: "minmax(200px,1.6fr) 90px 110px 100px", borderTop: i === 0 ? "none" : `1px solid ${c.line}` }}>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate" style={{ color: c.heading }}>{r.name}</div>
                      <div className="text-[11.5px] truncate" style={{ color: c.muted }}>{r.contact}</div>
                    </div>
                    <div className="text-right text-[12.5px]" style={{ color: c.text }}>{r.users}</div>
                    <div className="text-right text-[12.5px] font-semibold" style={{ color: c.heading }}>{r.sessions}</div>
                    <div className="text-right text-[12px] whitespace-nowrap" style={{ color: c.muted }}>{r.lastUsed}</div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 px-6 py-4" style={{ borderTop: `1px solid ${c.line}` }}>
                <span className="text-[11.5px]" style={{ color: c.faint }}>Showing {rows.length} of {f.agencies[0]} · sample data</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => downloadCsv(`norbielink-feature-${f.feature.replace(/\s+/g, "-").toLowerCase()}.csv`, [["Agency", "Contact", "Users", "Sessions/mo", "Last used"], ...rows.map(r => [r.name, r.contact, r.users, r.sessions, r.lastUsed])])} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text }}><Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Export CSV</button>
                  <button type="button" onClick={() => { setFeatureDrill(null); viewAgencies(); }} className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold text-white cursor-pointer" style={{ fontFamily: FONT, background: RAZZ, border: "none" }}>Open in Agencies</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Email report preview — WYSIWYG of the email that would go out. Uses
          a narrow white card on a muted backdrop to mirror how it would
          land in an inbox. Per-agency when an agency is selected, portal-
          wide otherwise. Actions: copy HTML, download .html, send (mock). */}
      {emailOpen && (() => {
        const perAgency = !!agencySel;
        const a = perAgency ? AGENCY_POOL[Math.max(0, AGENCY_POOL.findIndex(x => x.name === agencySel!.name))] : null;
        const ai = perAgency && a ? AGENCY_POOL.findIndex(x => x.name === a.name) : -1;
        const since = perAgency && ai >= 0 ? AGENCY_SINCE[ai] : "";
        const agencyUsers = perAgency && ai >= 0 ? POOL_USERS[ai] : 0;
        const agencyK = perAgency && ai >= 0 ? agencyUsers / 1200 : 0;
        const agencyStatus: AgencyStatus | null = perAgency && ai >= 0 ? (agencySel!.status ?? AGENCY_STATUS[ai]) : null;
        const aNever = agencyStatus === "Never logged in";
        const aLapsed = agencyStatus === "Lapsed";
        const scA = (n: number) => aNever || aLapsed ? 0 : Math.round(n * agencyK);
        const proA = perAgency && a ? PRO_MEMBERS.find(m => m.agency === a.name) : null;

        // Per-agency user & health counts — mirror agencyView() so the email
        // tells the same story as the single-agency screen.
        const activatedA = perAgency ? (aNever ? 0 : Math.max(1, agencyUsers - (ai % 4))) : 0;
        const act30A = perAgency && !aNever && !aLapsed ? Math.max(1, Math.round(activatedA * 0.85)) : 0;
        const pendingA = perAgency ? agencyUsers - activatedA : 0;
        const hLogin = aNever ? 0 : aLapsed ? 12 : 40;
        const hActivation = agencyUsers ? Math.round((activatedA / agencyUsers) * 30) : 0;
        const hActivity = activatedA ? Math.round((act30A / activatedA) * 30) : 0;
        const healthA = hLogin + hActivation + hActivity;
        const healthLabelA = healthA >= 80 ? "Healthy" : healthA >= 50 ? "Watch" : "At risk";
        const healthFg = healthA >= 80 ? "#047857" : healthA >= 50 ? "#92400E" : "#B91C1C";
        const healthBg = healthA >= 80 ? "#D1FAE5" : healthA >= 50 ? "#FEF3C7" : "#FEE2E2";

        const mrrA = proA ? 200 : 0;
        const scaledPremM = d.premium[0] * agencyK;
        const commissionMoA = Math.round((scaledPremM * 1_000_000 * 0.15) / 12);
        const monthlyValueA = mrrA + commissionMoA;
        const arrKA = Math.round((monthlyValueA * 12) / 1000);
        const portalShareA = d.premium[0] > 0 ? (scaledPremM / d.premium[0]) * 100 : 0;
        const fmtDollarA = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(1)}K` : `$${n.toLocaleString()}`;

        let tenureA = "—";
        if (perAgency && ai >= 0) {
          const [sinceM, sinceY] = since.split(" ");
          const [asM, , asY] = AS_OF.split(" ");
          const months = Math.max(0,
            (Number(asY) - Number(sinceY)) * 12 +
            (MONTHS_SHORT.indexOf(asM) - MONTHS_SHORT.indexOf(sinceM)));
          tenureA = months >= 12 ? `${Math.floor(months / 12)}y ${months % 12}mo` : `${months}mo`;
        }

        // Feature footprint for per-agency — same logic as agencyView.
        const footprintData = perAgency && ai >= 0 ? FEATURE_ADOPTION.map((f, fi) => {
          let used: boolean;
          if (aNever) used = false;
          else if (aLapsed) used = fi < 3;
          else if (f.feature === "ProSuite") used = !!proA;
          else {
            const popularity = Math.round((f.agencies[0] / LOGGED_IN) * 10);
            used = ((fi + ai) * 7 % 10) < popularity;
          }
          return { ...f, used };
        }) : [];
        const inUseA = footprintData.filter(f => f.used);
        const notUsedA = footprintData.filter(f => !f.used)
          .sort((x, y) => y.agencies[0] - x.agencies[0]).slice(0, 4);

        // Portal-wide ProSuite subscription + top features (for portal mode).
        const totalCancelsP = PRO_SUBS.cancelsVol[0] + PRO_SUBS.cancelsInv[0];
        const netSubsP = PRO_SUBS.newSubs[0] - totalCancelsP;
        const churnRateP = PRO_STATS.members[0] > 0 ? ((totalCancelsP / PRO_STATS.members[0]) * 100).toFixed(1) : "0.0";
        const topFeaturesP = FEATURE_ADOPTION.slice().sort((x, y) => y.agencies[0] - x.agencies[0]).slice(0, 6);

        // Portal quote funnel for the current range.
        const funnelA = QUOTE_FUNNEL[rangeId].map(s => ({ ...s, value: perAgency ? scA(s.value) : s.value, prev: perAgency ? scA(s.prev) : s.prev }));
        const bindRateA = funnelA[0].value > 0 ? (funnelA[4].value / funnelA[0].value) * 100 : 0;
        const portalBindRate = QUOTE_FUNNEL[rangeId][0].value > 0 ? (QUOTE_FUNNEL[rangeId][4].value / QUOTE_FUNNEL[rangeId][0].value) * 100 : 0;
        const funnelTop = funnelA[0].value || 1;

        const subject = perAgency
          ? `Your Norbielink activity — ${a!.name}, ${periodLabel}`
          : `Norbielink portal summary — ${periodLabel}`;
        const greeting = perAgency ? `Hi ${a!.contact.split(" ")[0]},` : "Hi team,";
        const intro = perAgency
          ? `Here is a snapshot of ${a!.name}'s activity on Norbielink for ${periodLabel.toLowerCase()} — member since ${since}.`
          : `Here is the portal summary for ${periodLabel.toLowerCase()} across ${TOTAL.toLocaleString()} tracked agencies.`;

        type EStat = { label: string; value: string; sub?: string };
        const atGlance: EStat[] = perAgency ? [
          { label: "Quotes bound", value: scA(d.bound[0]).toLocaleString(), sub: `${scA(d.submitted[0]).toLocaleString()} submitted` },
          { label: "Written premium", value: `$${Math.round(d.premium[0] * agencyK * 1000).toLocaleString()}K` },
          { label: "Active users", value: aNever ? "0" : `${act30A}`, sub: `of ${agencyUsers} seats` },
          { label: "Last login", value: aNever ? "Never" : aLapsed ? "6+ weeks ago" : AGENCY_LAST_LOGIN[ai] },
        ] : [
          { label: "Agencies active", value: d.active[0].toLocaleString(), sub: `of ${TOTAL.toLocaleString()} tracked` },
          { label: "Quotes bound", value: d.bound[0].toLocaleString(), sub: `${d.submitted[0].toLocaleString()} submitted` },
          { label: "Written premium", value: fmtM(d.premium[0]) },
          { label: "New agencies", value: d.onboarded[0].toLocaleString(), sub: periodLabel },
        ];

        const bullets: string[] = perAgency ? [
          `Your bind rate is ${bindRateA.toFixed(1)}% — the portal average is ${portalBindRate.toFixed(1)}%.`,
          `${inUseA.length} of ${FEATURE_ADOPTION.length} features are in use. ${notUsedA.length > 0 ? `${notUsedA[0].feature} is used by ${pct(notUsedA[0].agencies[0], LOGGED_IN)}% of agencies — worth a look.` : ""}`,
          aNever ? "You have not yet logged in — your account is ready whenever you are."
            : aLapsed ? "No activity recorded this period. Reach out if you'd like a quick refresher."
            : proA ? `You are on ProSuite with ${proA.tools.length} tool${proA.tools.length === 1 ? "" : "s"} in use.`
            : `Your Marketplace browse volume was ${funnelA[0].value.toLocaleString()} — a healthy top of funnel.`,
        ] : [
          `${d.onboarded[0].toLocaleString()} agencies onboarded this period (prior: ${d.onboarded[1].toLocaleString()}).`,
          `Overall bind rate is ${bindRateA.toFixed(1)}% across ${funnelA[2].value.toLocaleString()} submissions.`,
          `ProSuite: ${PRO_SUBS.newSubs[0]} new · ${totalCancelsP} cancelled · ${netSubsP >= 0 ? "+" : ""}${netSubsP} net · ${churnRateP}% churn.`,
        ];

        // Palette for the email — Norbielink stroke style: white cards, thin
        // #EBECF0 borders, razz accent for section bars and CTA only.
        const EM = {
          razz: "#A614C3",
          razzDark: "#5C2ED4",
          text: "#1F2937",
          heading: "#1C2030",
          muted: "#6B7280",
          faint: "#9CA3AF",
          line: "#EBECF0",
          track: "#F3F4F6",
          bg: "#F3F4F6",
          font: "Montserrat,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif",
        };
        // PNG (420x66, tight crop) instead of the SVG (612x237, lots of
        // whitespace padding inside the viewBox that made the header feel
        // bloated).
        const LOGO_URL = "https://portal.norbielink.com/norbielink-logo.png";
        const BTIS_LOGO_URL = "https://portal.norbielink.com/btis-logo.png";

        // Generate the exportable email HTML (inline styles so it works in any
        // client — Gmail, Outlook, Apple Mail).
        const buildEmailHtml = () => {
          // --- helpers ---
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
          const kpiGrid = (items: EStat[]) => {
            const rows: string[] = [];
            for (let k = 0; k < items.length; k += 2) {
              const cells = items.slice(k, k + 2).map((s, ci) => `
                <td width="50%" style="padding:14px 16px;vertical-align:top;${ci === 1 ? `border-left:1px solid ${EM.line};` : ""}${k >= 2 ? `border-top:1px solid ${EM.line};` : ""}">
                  <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${EM.muted};">${s.label}</div>
                  <div style="font-size:22px;font-weight:800;color:${EM.heading};margin-top:6px;line-height:1.1;">${s.value}</div>
                  ${s.sub ? `<div style="font-size:11px;color:${EM.muted};margin-top:4px;">${s.sub}</div>` : ""}
                </td>`).join("");
              rows.push(`<tr>${cells}</tr>`);
            }
            return `<tr><td style="padding:0 28px 6px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;overflow:hidden;">
                ${rows.join("")}
              </table>
            </td></tr>`;
          };
          const funnelBlock = (title: string, rightNote: string, rows: { step: string; sub: string; value: number }[]) => {
            const top = rows[0].value || 1;
            const body = rows.map((r, idx) => {
              const share = Math.round((r.value / top) * 100);
              const stepConv = idx === 0 ? "Entry point" : `${Math.round((r.value / (rows[idx - 1].value || 1)) * 100)}% from prior`;
              return `<tr>
                <td style="padding:8px 0;vertical-align:top;width:40%;">
                  <div style="font-size:13px;font-weight:600;color:${EM.heading};">${r.step}</div>
                  <div style="font-size:11px;color:${EM.muted};">${r.sub}</div>
                </td>
                <td style="padding:8px 10px;vertical-align:middle;">
                  <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:${EM.track};border-radius:4px;height:18px;">
                    <tr><td style="width:${Math.max(share, 6)}%;background:linear-gradient(90deg,${EM.razzDark} 0%,${EM.razz} 100%);border-radius:4px;color:#fff;font-size:10px;font-weight:700;text-align:right;padding-right:6px;line-height:18px;">${share}%</td><td></td></tr>
                  </table>
                </td>
                <td align="right" style="padding:8px 0;vertical-align:top;white-space:nowrap;">
                  <div style="font-size:13px;font-weight:700;color:${EM.heading};">${r.value.toLocaleString()}</div>
                  <div style="font-size:11px;color:${EM.muted};">${stepConv}</div>
                </td>
              </tr>`;
            }).join("");
            return `${sectionHeader(title, rightNote)}
              <tr><td style="padding:0 28px 6px 28px;">
                <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;padding:6px 14px;">
                  ${body}
                </table>
              </td></tr>`;
          };
          const bulletHtml = bullets.map(l => `
            <tr><td style="padding:6px 0;vertical-align:top;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td width="12" style="vertical-align:top;padding-top:7px;"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:${EM.razz};"></span></td>
                  <td style="font-size:14px;line-height:1.55;color:${EM.text};padding-left:8px;">${l}</td>
                </tr>
              </table>
            </td></tr>`).join("");

          // --- per-agency sections ---
          const agencyBadges = perAgency ? `
            <tr><td style="padding:4px 28px 0 28px;">
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${healthBg};color:${healthFg};font-size:11px;font-weight:700;margin-right:6px;">${agencyStatus}</span>
              ${proA ? `<span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#F5E1F9;color:${EM.razz};font-size:10px;font-weight:700;letter-spacing:0.08em;">PROSUITE</span>` : ""}
            </td></tr>` : "";

          const healthValueGrid = perAgency ? kpiGrid([
            { label: "Health", value: `${healthA} · ${healthLabelA}`, sub: aNever ? "Never logged in" : aLapsed ? "No activity this period" : "Login, activation and engagement" },
            { label: "Monthly value", value: fmtDollarA(monthlyValueA), sub: `$${arrKA}K ARR${proA ? " · incl. ProSuite MRR" : ""}` },
            { label: "Tenure", value: tenureA, sub: `Member since ${since}` },
            { label: "Portal share", value: `${portalShareA.toFixed(1)}%`, sub: "of bound premium" },
          ]) : "";

          const featureFootprintHtml = perAgency ? `
            ${sectionHeader("Feature footprint", `${inUseA.length} of ${FEATURE_ADOPTION.length} in use`)}
            <tr><td style="padding:0 28px 6px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;overflow:hidden;">
                <tr>
                  <td width="50%" style="vertical-align:top;padding:12px 14px;border-right:1px solid ${EM.line};">
                    <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${EM.muted};margin-bottom:6px;">In use (${inUseA.length})</div>
                    ${inUseA.length === 0 ? `<div style="font-size:12px;color:${EM.muted};">None yet.</div>`
                      : inUseA.map(f => `<div style="font-size:13px;color:${EM.text};padding:3px 0;">${f.feature}</div>`).join("")}
                  </td>
                  <td width="50%" style="vertical-align:top;padding:12px 14px;">
                    <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${EM.muted};margin-bottom:6px;">Top opportunities</div>
                    ${notUsedA.length === 0 ? `<div style="font-size:12px;color:${EM.muted};">Agency uses every feature.</div>`
                      : notUsedA.map(f => `<div style="font-size:13px;color:${EM.text};padding:3px 0;">${f.feature} <span style="color:${EM.faint};font-size:11px;">· ${pct(f.agencies[0], LOGGED_IN)}% of agencies use this</span></div>`).join("")}
                  </td>
                </tr>
              </table>
            </td></tr>` : "";

          const proSuiteBlockHtml = perAgency && proA ? `
            ${sectionHeader("ProSuite", `Member since ${proA.since}`)}
            <tr><td style="padding:0 28px 6px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;padding:4px 14px;">
                ${proA.tools.map((t, ti) => {
                  const n = Math.max(1, Math.round(agencyUsers * [0.7, 0.55, 0.4, 0.3, 0.25][ti % 5]));
                  return `<tr><td style="padding:7px 0;${ti ? `border-top:1px solid ${EM.line};` : ""}">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
                      <tr>
                        <td style="font-size:13px;font-weight:600;color:${EM.heading};">${t}</td>
                        <td align="right" style="font-size:12px;color:${EM.text};white-space:nowrap;"><strong style="color:${EM.heading};">${n}</strong> of ${agencyUsers} users</td>
                      </tr>
                    </table>
                  </td></tr>`;
                }).join("")}
              </table>
            </td></tr>` : "";

          // --- portal sections ---
          const adoptionStrip: EStat[] = [
            { label: "Tracked", value: TOTAL.toLocaleString() },
            { label: "Logged in", value: LOGGED_IN.toLocaleString(), sub: `${adoptNow}%` },
            { label: "Active", value: ACTIVE_30.toLocaleString(), sub: `${pct(ACTIVE_30, LOGGED_IN)}% of logged-in` },
            { label: "Never logged in", value: NO_LOGIN.toLocaleString(), sub: `${pct(NO_LOGIN, TOTAL)}%` },
          ];
          const userActivityStrip: EStat[] = [
            { label: "Invited", value: us.invited.toLocaleString() },
            { label: "Activated", value: us.activated.toLocaleString(), sub: `${pct(us.activated, us.invited)}%` },
            { label: "Active", value: us.active30.toLocaleString(), sub: `${pct(us.active30, us.activated)}%` },
            { label: "Pending", value: PENDING.toLocaleString() },
          ];

          const topFeaturesTable = !perAgency ? `
            ${sectionHeader("Top features adopted", `Share of ${LOGGED_IN} logged-in`)}
            <tr><td style="padding:0 28px 6px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${EM.line};border-radius:8px;padding:4px 14px;">
                ${topFeaturesP.map((f, fi) => {
                  const share = pct(f.agencies[0], LOGGED_IN);
                  return `<tr><td style="padding:7px 0;${fi ? `border-top:1px solid ${EM.line};` : ""}">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
                      <tr>
                        <td width="38%" style="font-size:13px;font-weight:600;color:${EM.heading};">${f.feature}</td>
                        <td style="padding:0 10px;"><table cellpadding="0" cellspacing="0" style="width:100%;background:${EM.track};border-radius:3px;height:10px;"><tr><td style="width:${Math.max(share, 2)}%;background:linear-gradient(90deg,${EM.razzDark} 0%,${EM.razz} 100%);border-radius:3px;"></td><td></td></tr></table></td>
                        <td align="right" style="font-size:12px;font-weight:700;color:${EM.heading};white-space:nowrap;width:48px;">${share}%</td>
                      </tr>
                    </table>
                  </td></tr>`;
                }).join("")}
              </table>
            </td></tr>` : "";

          const proSuiteSubsStrip: EStat[] = [
            { label: "New subs", value: PRO_SUBS.newSubs[0].toString() },
            { label: "Cancelled", value: totalCancelsP.toString(), sub: `${PRO_SUBS.cancelsVol[0]} voluntary · ${PRO_SUBS.cancelsInv[0]} payment failed` },
            { label: "Net new", value: `${netSubsP >= 0 ? "+" : ""}${netSubsP}` },
            { label: "Churn rate", value: `${churnRateP}%`, sub: `of ${PRO_STATS.members[0]} members` },
          ];

          // --- main body composition ---
          const sections: string[] = perAgency ? [
            agencyBadges,
            sectionHeader("Health & value"),
            healthValueGrid,
            sectionHeader("At a glance", periodLabel),
            kpiGrid(atGlance),
            funnelBlock("Quote funnel", `Bind rate ${bindRateA.toFixed(1)}% vs portal ${portalBindRate.toFixed(1)}%`, funnelA),
            featureFootprintHtml,
            proSuiteBlockHtml,
          ] : [
            sectionHeader("At a glance", periodLabel),
            kpiGrid(atGlance),
            sectionHeader("Agency adoption"),
            kpiGrid(adoptionStrip),
            sectionHeader("User activity"),
            kpiGrid(userActivityStrip),
            funnelBlock("Quote funnel", `Overall bind rate ${bindRateA.toFixed(1)}%`, funnelA),
            topFeaturesTable,
            sectionHeader("ProSuite subscription"),
            kpiGrid(proSuiteSubsStrip),
          ];

          return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px 0;background:${EM.bg};font-family:${EM.font};color:${EM.text};">
  <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="width:620px;max-width:94%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${EM.line};">
    <!-- Razz accent strip -->
    <tr><td style="height:3px;line-height:3px;background:linear-gradient(90deg,${EM.razzDark} 0%,${EM.razz} 100%);">&nbsp;</td></tr>
    <!-- Logo + powered by -->
    <tr><td style="padding:24px 28px 20px 28px;border-bottom:1px solid ${EM.line};">
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="vertical-align:middle;line-height:0;"><img src="${LOGO_URL}" alt="Norbielink" height="28" style="display:block;height:28px;width:auto;" /></td>
          <td align="right" style="vertical-align:middle;white-space:nowrap;line-height:0;">
            <span style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:500;color:${EM.faint};vertical-align:middle;line-height:1;">POWERED BY</span>
            <img src="${BTIS_LOGO_URL}" alt="btis" height="24" style="height:24px;width:auto;vertical-align:middle;margin-left:10px;" />
          </td>
        </tr>
      </table>
    </td></tr>
    <!-- Greeting -->
    <tr><td style="padding:12px 28px 4px 28px;">
      ${perAgency ? `<div style="font-size:18px;font-weight:800;color:${EM.heading};margin-bottom:2px;">${a!.name}</div><div style="font-size:12px;color:${EM.muted};margin-bottom:12px;">${a!.contact} · ${a!.email}</div>` : ""}
      <div style="font-size:14px;color:${EM.text};">${greeting}</div>
      <div style="font-size:14px;line-height:1.55;color:${EM.text};margin-top:8px;">${intro}</div>
    </td></tr>
    ${sections.join("")}
    ${sectionHeader("Highlights")}
    <tr><td style="padding:0 28px 6px 28px;">
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
        ${bulletHtml}
      </table>
    </td></tr>
    <!-- CTA -->
    <tr><td align="center" style="padding:32px 28px 32px 28px;">
      <a href="https://portal.norbielink.com" style="display:inline-block;padding:13px 26px;background:linear-gradient(90deg,${EM.razzDark} 0%,${EM.razz} 100%);color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;border-radius:8px;letter-spacing:0.02em;">${perAgency ? "Open your dashboard" : "Open Norbielink"}</a>
    </td></tr>
    <!-- Footer -->
    <tr><td style="padding:22px 28px 22px 28px;border-top:1px solid ${EM.line};">
      <div style="font-size:11px;color:${EM.muted};line-height:1.55;">
        ${perAgency ? `Sent to ${a!.contact} at ${a!.email}.<br/>` : "Sent to the BTIS internal distribution list.<br/>"}
        Period ${periodLabel}. Figures update daily; final numbers reconcile at month end.
      </div>
    </td></tr>
  </table>
</body>
</html>`;
        };

        const html = buildEmailHtml();

        const copyHtml = async () => {
          try {
            await navigator.clipboard.writeText(html);
            setEmailToast("Email HTML copied to clipboard.");
          } catch {
            setEmailToast("Copy blocked — use Download instead.");
          }
        };
        const downloadHtml = () => {
          try {
            const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = `norbielink-${perAgency ? a!.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "portal"}-${rangeId}.html`;
            document.body.appendChild(link); link.click(); link.remove();
            URL.revokeObjectURL(url);
            setEmailToast("Downloaded the HTML email.");
          } catch { /* no-op */ }
        };
        const mockSend = () => setEmailToast(perAgency ? `Queued to send to ${a!.contact} · ${a!.email}` : "Queued to send to the BTIS internal list");

        return (
          <div className="fixed inset-0 z-[90] flex items-center justify-center" style={{ background: "rgba(0,0,0,0.55)" }} onClick={() => setEmailOpen(false)}>
            <div className="rounded-2xl w-[860px] max-w-[96vw] max-h-[92vh] flex flex-col" style={{ background: c.panel, boxShadow: "0 20px 60px rgba(0,0,0,0.28)", fontFamily: FONT }} onClick={e => e.stopPropagation()}>
              {/* Modal header */}
              <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4" style={{ borderBottom: `1px solid ${c.line}` }}>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[18px] font-bold" style={{ color: c.heading }}>Email report</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ color: "#A614C3", background: "rgba(166,20,195,0.10)" }}>Preview</span>
                  </div>
                  <div className="text-[12px] mt-1" style={{ color: c.muted }}>
                    <span className="font-semibold" style={{ color: c.heading }}>To:</span> {perAgency ? `${a!.contact} <${a!.email}>` : "BTIS internal team"}
                    <span className="mx-2" style={{ color: c.line }}>·</span>
                    <span className="font-semibold" style={{ color: c.heading }}>Subject:</span> {subject}
                  </div>
                </div>
                <button type="button" onClick={() => setEmailOpen(false)} aria-label="Close" className="p-1.5 rounded-md cursor-pointer flex-shrink-0" style={{ color: c.faint, border: "none", background: "transparent" }}><X className="w-4 h-4" /></button>
              </div>

              {/* Preview — inbox-style white card on grey. Renders the same
                  structure buildEmailHtml() produces so what you see is
                  what the recipient gets. */}
              {(() => {
                const SectionHeader = ({ title, note }: { title: string; note?: string }) => (
                  <div style={{ padding: "22px 28px 10px 28px", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 4, height: 14, borderRadius: 2, background: RAZZ, flexShrink: 0 }} />
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: EM.heading, flex: 1 }}>{title}</div>
                    {note && <div style={{ fontSize: 11, color: EM.muted }}>{note}</div>}
                  </div>
                );
                const KpiGrid = ({ items }: { items: EStat[] }) => (
                  <div style={{ padding: "0 28px 6px 28px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${EM.line}`, borderRadius: 8, overflow: "hidden" }}>
                      {items.map((s, idx) => (
                        <div key={s.label + idx} style={{ padding: "14px 16px", borderLeft: idx % 2 ? `1px solid ${EM.line}` : undefined, borderTop: idx >= 2 ? `1px solid ${EM.line}` : undefined }}>
                          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: EM.muted }}>{s.label}</div>
                          <div style={{ fontSize: 22, fontWeight: 800, color: EM.heading, marginTop: 6, lineHeight: 1.1 }}>{s.value}</div>
                          {s.sub && <div style={{ fontSize: 11, color: EM.muted, marginTop: 4 }}>{s.sub}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
                const FunnelBlock = ({ rows }: { rows: { step: string; sub: string; value: number }[] }) => {
                  const top = rows[0].value || 1;
                  return (
                    <div style={{ padding: "0 28px 6px 28px" }}>
                      <div style={{ border: `1px solid ${EM.line}`, borderRadius: 8, padding: "6px 14px" }}>
                        {rows.map((r, idx) => {
                          const share = Math.round((r.value / top) * 100);
                          const stepConv = idx === 0 ? "Entry point" : `${Math.round((r.value / (rows[idx - 1].value || 1)) * 100)}% from prior`;
                          return (
                            <div key={r.step} style={{ display: "grid", gridTemplateColumns: "40% 1fr 120px", alignItems: "center", padding: "8px 0", gap: 10 }}>
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: EM.heading }}>{r.step}</div>
                                <div style={{ fontSize: 11, color: EM.muted }}>{r.sub}</div>
                              </div>
                              <div style={{ height: 18, background: EM.track, borderRadius: 4, position: "relative" }}>
                                <div style={{ width: `${Math.max(share, 6)}%`, height: "100%", background: RAZZ, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 6, color: "#fff", fontSize: 10, fontWeight: 700 }}>{share}%</div>
                              </div>
                              <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: EM.heading }}>{r.value.toLocaleString()}</div>
                                <div style={{ fontSize: 11, color: EM.muted }}>{stepConv}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                };

                return (
                  <div className="overflow-y-auto" style={{ background: isDark ? "#0F1120" : "#F3F4F6", padding: "28px 0" }}>
                    <div style={{ width: 620, maxWidth: "94%", margin: "0 auto", background: "#FFFFFF", borderRadius: 12, overflow: "hidden", border: `1px solid ${EM.line}`, color: EM.text, fontFamily: FONT }}>
                      {/* Razz accent */}
                      <div style={{ height: 3, background: RAZZ }} />
                      {/* Logo + period */}
                      <div style={{ padding: "24px 28px 20px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${EM.line}` }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/norbielink-logo.png" alt="Norbielink" style={{ display: "block", height: 28, width: "auto" }} />
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 12, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 500, color: EM.faint, lineHeight: 1 }}>POWERED BY</span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="/btis-logo.png" alt="btis" style={{ display: "block", height: 24, width: "auto" }} />
                        </div>
                      </div>
                      {/* Greeting */}
                      <div style={{ padding: "12px 28px 4px 28px" }}>
                        {perAgency && (
                          <>
                            <div style={{ fontSize: 18, fontWeight: 800, color: EM.heading }}>{a!.name}</div>
                            <div style={{ fontSize: 12, color: EM.muted, marginBottom: 12 }}>{a!.contact} · {a!.email}</div>
                          </>
                        )}
                        <div style={{ fontSize: 14, color: EM.text }}>{greeting}</div>
                        <div style={{ fontSize: 14, lineHeight: 1.55, color: EM.text, marginTop: 8 }}>{intro}</div>
                      </div>

                      {perAgency ? (
                        <>
                          {/* Badges */}
                          <div style={{ padding: "4px 28px 0 28px" }}>
                            <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 999, background: healthBg, color: healthFg, fontSize: 11, fontWeight: 700, marginRight: 6 }}>{agencyStatus}</span>
                            {proA && <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 999, background: "#F5E1F9", color: EM.razz, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em" }}>PROSUITE</span>}
                          </div>
                          <SectionHeader title="Health & value" />
                          <KpiGrid items={[
                            { label: "Health", value: `${healthA} · ${healthLabelA}`, sub: aNever ? "Never logged in" : aLapsed ? "No activity this period" : "Login, activation and engagement" },
                            { label: "Monthly value", value: fmtDollarA(monthlyValueA), sub: `$${arrKA}K ARR${proA ? " · incl. ProSuite MRR" : ""}` },
                            { label: "Tenure", value: tenureA, sub: `Member since ${since}` },
                            { label: "Portal share", value: `${portalShareA.toFixed(1)}%`, sub: "of bound premium" },
                          ]} />
                          <SectionHeader title="At a glance" note={periodLabel} />
                          <KpiGrid items={atGlance} />
                          <SectionHeader title="Quote funnel" note={`Bind rate ${bindRateA.toFixed(1)}% vs portal ${portalBindRate.toFixed(1)}%`} />
                          <FunnelBlock rows={funnelA} />
                          <SectionHeader title="Feature footprint" note={`${inUseA.length} of ${FEATURE_ADOPTION.length} in use`} />
                          <div style={{ padding: "0 28px 6px 28px" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: `1px solid ${EM.line}`, borderRadius: 8, overflow: "hidden" }}>
                              <div style={{ padding: "12px 14px", borderRight: `1px solid ${EM.line}` }}>
                                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: EM.muted, marginBottom: 6 }}>In use ({inUseA.length})</div>
                                {inUseA.length === 0
                                  ? <div style={{ fontSize: 12, color: EM.muted }}>None yet.</div>
                                  : inUseA.map(f => <div key={f.feature} style={{ fontSize: 13, color: EM.text, padding: "3px 0" }}>{f.feature}</div>)}
                              </div>
                              <div style={{ padding: "12px 14px" }}>
                                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: EM.muted, marginBottom: 6 }}>Top opportunities</div>
                                {notUsedA.length === 0
                                  ? <div style={{ fontSize: 12, color: EM.muted }}>Agency uses every feature.</div>
                                  : notUsedA.map(f => <div key={f.feature} style={{ fontSize: 13, color: EM.text, padding: "3px 0" }}>{f.feature} <span style={{ color: EM.faint, fontSize: 11 }}>· {pct(f.agencies[0], LOGGED_IN)}% of agencies use this</span></div>)}
                              </div>
                            </div>
                          </div>
                          {proA && (
                            <>
                              <SectionHeader title="ProSuite" note={`Member since ${proA.since}`} />
                              <div style={{ padding: "0 28px 6px 28px" }}>
                                <div style={{ border: `1px solid ${EM.line}`, borderRadius: 8, padding: "4px 14px" }}>
                                  {proA.tools.map((t, ti) => {
                                    const n = Math.max(1, Math.round(agencyUsers * [0.7, 0.55, 0.4, 0.3, 0.25][ti % 5]));
                                    return (
                                      <div key={t} style={{ padding: "7px 0", borderTop: ti ? `1px solid ${EM.line}` : undefined, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: EM.heading }}>{t}</div>
                                        <div style={{ fontSize: 12, color: EM.text, whiteSpace: "nowrap" }}><strong style={{ color: EM.heading }}>{n}</strong> of {agencyUsers} users</div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <SectionHeader title="At a glance" note={periodLabel} />
                          <KpiGrid items={atGlance} />
                          <SectionHeader title="Agency adoption" />
                          <KpiGrid items={[
                            { label: "Tracked", value: TOTAL.toLocaleString() },
                            { label: "Logged in", value: LOGGED_IN.toLocaleString(), sub: `${adoptNow}%` },
                            { label: "Active", value: ACTIVE_30.toLocaleString(), sub: `${pct(ACTIVE_30, LOGGED_IN)}% of logged-in` },
                            { label: "Never logged in", value: NO_LOGIN.toLocaleString(), sub: `${pct(NO_LOGIN, TOTAL)}%` },
                          ]} />
                          <SectionHeader title="User activity" />
                          <KpiGrid items={[
                            { label: "Invited", value: us.invited.toLocaleString() },
                            { label: "Activated", value: us.activated.toLocaleString(), sub: `${pct(us.activated, us.invited)}%` },
                            { label: "Active", value: us.active30.toLocaleString(), sub: `${pct(us.active30, us.activated)}%` },
                            { label: "Pending", value: PENDING.toLocaleString() },
                          ]} />
                          <SectionHeader title="Quote funnel" note={`Overall bind rate ${bindRateA.toFixed(1)}%`} />
                          <FunnelBlock rows={funnelA} />
                          <SectionHeader title="Top features adopted" note={`Share of ${LOGGED_IN} logged-in`} />
                          <div style={{ padding: "0 28px 6px 28px" }}>
                            <div style={{ border: `1px solid ${EM.line}`, borderRadius: 8, padding: "4px 14px" }}>
                              {topFeaturesP.map((f, fi) => {
                                const share = pct(f.agencies[0], LOGGED_IN);
                                return (
                                  <div key={f.feature} style={{ padding: "7px 0", borderTop: fi ? `1px solid ${EM.line}` : undefined, display: "grid", gridTemplateColumns: "38% 1fr 48px", alignItems: "center", gap: 10 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, color: EM.heading }}>{f.feature}</div>
                                    <div style={{ height: 10, background: EM.track, borderRadius: 3 }}>
                                      <div style={{ width: `${Math.max(share, 2)}%`, height: "100%", background: RAZZ, borderRadius: 3 }} />
                                    </div>
                                    <div style={{ textAlign: "right", fontSize: 12, fontWeight: 700, color: EM.heading }}>{share}%</div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          <SectionHeader title="ProSuite subscription" />
                          <KpiGrid items={[
                            { label: "New subs", value: PRO_SUBS.newSubs[0].toString() },
                            { label: "Cancelled", value: totalCancelsP.toString(), sub: `${PRO_SUBS.cancelsVol[0]} vol · ${PRO_SUBS.cancelsInv[0]} payment` },
                            { label: "Net new", value: `${netSubsP >= 0 ? "+" : ""}${netSubsP}` },
                            { label: "Churn rate", value: `${churnRateP}%`, sub: `of ${PRO_STATS.members[0]} members` },
                          ]} />
                        </>
                      )}

                      <SectionHeader title="Highlights" />
                      <div style={{ padding: "0 28px 6px 28px" }}>
                        {bullets.map((l, idx) => (
                          <div key={idx} style={{ display: "flex", gap: 10, padding: "6px 0" }}>
                            <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: EM.razz, marginTop: 8, flexShrink: 0 }} />
                            <span style={{ fontSize: 14, lineHeight: 1.55, color: EM.text }}>{l}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ padding: "32px 28px 32px 28px", textAlign: "center" }}>
                        <span style={{ display: "inline-block", padding: "13px 26px", background: RAZZ, color: "#ffffff", fontWeight: 700, fontSize: 13, borderRadius: 8, letterSpacing: "0.02em" }}>
                          {perAgency ? "Open your dashboard" : "Open Norbielink"}
                        </span>
                      </div>
                      <div style={{ padding: "22px 28px 22px 28px", borderTop: `1px solid ${EM.line}` }}>
                        <div style={{ fontSize: 11, color: EM.muted, lineHeight: 1.55 }}>
                          {perAgency ? <>Sent to {a!.contact} at {a!.email}.<br /></> : <>Sent to the BTIS internal distribution list.<br /></>}
                          Period {periodLabel}. Figures update daily; final numbers reconcile at month end.
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Modal footer actions */}
              <div className="flex items-center justify-between gap-3 px-6 py-4" style={{ borderTop: `1px solid ${c.line}` }}>
                <span className="text-[11.5px]" style={{ color: c.faint }}>
                  {perAgency ? "This report will be addressed to the agency's primary contact." : "This digest will go to the internal BTIS distribution list."}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={copyHtml} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.panel }}>
                    <Copy className="w-3.5 h-3.5" style={{ color: c.faint }} /> Copy HTML
                  </button>
                  <button type="button" onClick={downloadHtml} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer" style={{ fontFamily: FONT, border: `1px solid ${c.line}`, color: c.text, background: c.panel }}>
                    <Download className="w-3.5 h-3.5" style={{ color: c.faint }} /> Download .html
                  </button>
                  <button type="button" onClick={mockSend} className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold text-white cursor-pointer" style={{ fontFamily: FONT, background: RAZZ, border: "none" }}>
                    <Send className="w-3.5 h-3.5" /> {perAgency ? "Send to agency" : "Send to team"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Email toast — matches the app's success toast pattern. */}
      {emailToast && (
        <div className="fixed top-[68px] right-6 z-[100] flex items-center gap-3" style={{
          fontFamily: FONT,
          background: isDark ? "#1E2240" : "#fff",
          border: `1px solid ${c.line}`,
          borderRadius: 12,
          boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
          padding: "12px 14px",
          minWidth: 280, maxWidth: 420,
        }}>
          <span className="flex items-center justify-center flex-shrink-0" style={{
            width: 26, height: 26, borderRadius: 9999,
            background: isDark ? "rgba(168,85,247,0.22)" : "rgba(166,20,195,0.10)",
          }}>
            <Check className="w-3.5 h-3.5" style={{ color: isDark ? "#D946EF" : "#A614C3" }} strokeWidth={2.75} />
          </span>
          <div className="flex-1 text-[12.5px]" style={{ color: isDark ? "#F9FAFB" : "#1F2937" }}>{emailToast}</div>
        </div>
      )}
    </div>
  );
}
