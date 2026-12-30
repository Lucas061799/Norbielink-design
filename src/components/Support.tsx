"use client";

import { useRef, useState } from "react";
import {
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  Send, FileText, HelpCircle, Paperclip, Mail, Inbox, Search,
  CalendarDays, PlayCircle, ListChecks, BarChart3, Repeat,
  FilePen, ShieldAlert, FileSearch, CreditCard, UserCog, Sparkles,
  Check, X, ArrowUpRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { guideSlug } from "@/lib/guideSlug";
import { WALKTHROUGHS } from "@/lib/walkthroughs";

const FONT = "var(--font-montserrat), Montserrat, sans-serif";
const RAZZ = "#A614C3";
const RAZZ_SOFT = "rgba(166,20,195,0.10)";
const RAZZ_GRAD = "linear-gradient(90deg, #5C2ED4 0%, #A614C3 65%)";
// Teal accent used in dark mode for ticket IDs / avatars / links inside
// the tickets modal — reads clearer than razz on the near-black panel.
const TEAL = "#2DD4BF";
const TEAL_SOFT = "rgba(45,212,191,0.14)";

type Department = "Underwriting" | "Billing" | "Claims" | "Policy Services" | "Technical" | "General" | "Other";
type Priority = "Low" | "Medium" | "High" | "Urgent";
// The lifecycle a ticket moves through, mirrors what Lucas described:
//   Awaiting assignment → agent gets routed → In review → they engage
//   → In progress → Resolved (fixed) or Closed (not an issue).
type TicketStatus =
  | "Awaiting assignment"
  | "In review"
  | "In progress"
  | "Resolved"
  | "Closed";

interface Attachment { name: string; size: string; }
interface Submission {
  message: string;
  policyNum?: string;
  clientName?: string;
  attachments: Attachment[];
}
interface Ticket {
  id: string;
  subject: string;
  department: Department;
  openedAt: string;
  updated: string;
  // Days-ago integer used by the Your-tickets modal time filter (All / 7d / 30d / 90d).
  updatedDays: number;
  status: TicketStatus;
  nextStep: string;
  assignee: { name: string; team: string; email: string; initials: string };
  submission: Submission;
}

const DEPARTMENTS: Department[] = ["Underwriting", "Billing", "Claims", "Policy Services", "Technical", "General", "Other"];
const PRIORITY_OPTIONS: Priority[] = ["Low", "Medium", "High", "Urgent"];

const MOCK_TICKETS: Ticket[] = [
  {
    id: "SR-2026-0421",
    subject: "Premium discrepancy on policy renewal",
    department: "Billing",
    openedAt: "Opened Dec 7, 2026",
    updated: "2h ago",
    updatedDays: 0,
    status: "In progress",
    nextStep: "Billing team actively working on it",
    assignee: { name: "Jamie Doherty", team: "Billing", email: "jamie.d@btis.com", initials: "JD" },
    submission: {
      message: "The renewal premium came in 11% higher than last term — no changes to the risk, no loss activity, no coverage adjustments. Can you walk me through the base rate math so I can take it back to the client?",
      policyNum: "PWC998877",
      clientName: "Acme Logistics LLC",
      attachments: [{ name: "renewal-quote-2026.pdf", size: "412 KB" }],
    },
  },
  {
    id: "SR-2026-0418",
    subject: "Cannot generate COI for client",
    department: "Policy Services",
    openedAt: "Opened Dec 5, 2026",
    updated: "Yesterday",
    updatedDays: 1,
    status: "In review",
    nextStep: "Priya is reviewing the error you reported",
    assignee: { name: "Priya Shah", team: "Policy Services", email: "priya.s@btis.com", initials: "PS" },
    submission: {
      message: "Hitting an error when I click Generate COI on the Acme Logistics policy — says 'Insured contact missing' but the insured contact IS set in the client record. Screenshot attached.",
      policyNum: "GL775522",
      clientName: "Acme Logistics LLC",
      attachments: [{ name: "coi-error-screenshot.png", size: "186 KB" }],
    },
  },
  {
    id: "SR-2026-0405",
    subject: "Quote rejected — appetite question",
    department: "Underwriting",
    openedAt: "Opened Dec 1, 2026",
    updated: "3d ago",
    updatedDays: 3,
    status: "Resolved",
    nextStep: "Requoted on alternate program",
    assignee: { name: "Marcus Lee", team: "Underwriting", email: "marcus.l@btis.com", initials: "ML" },
    submission: {
      message: "Flagged for appetite mismatch but the operations seemed in-scope to me — general contractor in CA, ~$2M revenue, no subcontractor exposure stated. Can you take a second look?",
      policyNum: "Q-554433",
      clientName: "Starcrest Construction",
      attachments: [],
    },
  },
  {
    id: "SR-2026-0398",
    subject: "MFA reset for new agency user",
    department: "Technical",
    openedAt: "Opened Nov 25, 2026",
    updated: "1w ago",
    updatedDays: 7,
    status: "Resolved",
    nextStep: "MFA reset completed",
    assignee: { name: "Alex Kim", team: "Technical", email: "alex.k@btis.com", initials: "AK" },
    submission: {
      message: "New hire can't log in — MFA device never got the setup prompt. Can you reset the MFA enrollment so they can register a new device? User email is taylor@acmeinsurance.com.",
      attachments: [],
    },
  },
  {
    id: "SR-2026-0382",
    subject: "Endorsement processing time question",
    department: "Policy Services",
    openedAt: "Opened Nov 18, 2026",
    updated: "2w ago",
    updatedDays: 14,
    status: "Closed",
    nextStep: "Answered — no change needed",
    assignee: { name: "Priya Shah", team: "Policy Services", email: "priya.s@btis.com", initials: "PS" },
    submission: {
      message: "Question on typical turnaround for a vehicle-add endorsement on a commercial auto policy.",
      policyNum: "CA443322",
      clientName: "Dragon Express Logistics",
      attachments: [],
    },
  },
];

const FAQS: { q: string; a: string }[] = [
  // 0-6: original generic FAQs (surfaced on Support home + referenced by topic pages via index)
  { q: "How do I request a Broker of Record change?",
    a: "Norbielink accepts Broker of Record letters exclusively during renewal periods, requiring submission between 5 full calendar days before and no more than 60 days prior to the renewal date. The letter must appear on the insured's letterhead or an Acord form, display the broker's name as it appears on their insurance license, and be signed and dated by someone with authority. We then notify the incumbent broker, who has 5 full calendar days to rescind." },
  { q: "I need to issue a certificate. How is that completed?",
    a: "Brokers can issue Certificates of Insurance using an Acord 25 form, which we provide as a blank template under Tools & Resources › Forms & Applications. The original certificate is also attached to the initial binding email sent upon policy issuance. If that email is unavailable, follow the instructions above to generate a new certificate." },
  { q: "I need to order loss runs. How do I order them?",
    a: "Loss runs can be requested via the online loss run request form under Tools & Resources › Loss Run Request, or by emailing lossruns@btisinc.com with the policy number referenced. Turnaround typically ranges from 7 to 10 days." },
  { q: "What are the premium requirements to register?",
    a: "Registration with Norbielink involves no premium commitments or minimum premium requirements, making the platform accessible to brokers regardless of their size or experience level." },
  { q: "Does my client's business need cyber insurance?",
    a: "Cyber insurance protects businesses from cyber-attack liability and is particularly important for businesses that sell products or services online, use cell phones / computers / POS systems, or store sensitive customer data." },
  { q: "Does Norbielink have markets for home-based businesses?",
    a: "Norbielink offers coverage for home-based businesses including home-based contracting operations, with a complete listing of eligible classes available on our products page." },
  { q: "Once I receive a quote for a bond, how long will it remain valid?",
    a: "Quotes for Contractor License Bonds in California, Oregon, and Washington remain valid for 60 days." },

  // 7-8: Endorsements
  { q: "How long do endorsements take to process?",
    a: "Most endorsements are processed within 1-2 business days. Mid-term changes that require carrier review (added locations, revised sales figures, scheduled equipment over $50K) can take 3-5 business days depending on the carrier." },
  { q: "Can I cancel an endorsement after it's submitted?",
    a: "Yes, as long as the endorsement has not yet been bound. Open the endorsement from the Endorsements page and choose Withdraw. If it is already bound, a new reversing endorsement is required — contact underwriting and we will issue it for you." },

  // 9-10: Claims
  { q: "What information do I need to report a claim?",
    a: "Date of loss, policy number, insured contact info, a short description of what happened, and any supporting documentation (photos, police report, witness statements). You can start a claim with the basics and upload the rest later." },
  { q: "How long until I hear back after filing a claim?",
    a: "The claims team acknowledges every new claim within one business day and assigns an adjuster within two business days. You will see status changes directly on the policy's Claims tab." },

  // 11-12: Payments
  { q: "What payment methods are accepted?",
    a: "ACH, credit card (Visa, Mastercard, Amex), and check. ACH is the fastest option and avoids the 2.9% processing fee applied to card payments. Checks should be mailed to the address printed on the invoice." },
  { q: "When are commissions paid out?",
    a: "Commissions are reconciled monthly and paid by the 15th of the following month via ACH to the account on file. Statements for the prior month are available under Accounting › Statements on the 5th." },

  // 13-14: Users & Admins
  { q: "What's the difference between Admin and Producer roles?",
    a: "Admins can invite teammates, change roles, see account-level billing, and configure agency defaults. Producers can quote, bind, and service policies but cannot modify team settings or billing. Every agency needs at least one Admin." },
  { q: "How do I deactivate a teammate who's leaving?",
    a: "In Admin › Users, open their profile and toggle Active off. Their open quotes and policies transfer to you by default; you can reassign them individually from the user's detail panel before you deactivate." },

  // 15-27: imported / expanded from marketplace.btisinc.com/producer-tools/faq

  // 15-18: Quoting · appetite & product
  { q: "Is there a General Liability market for smaller artisan contractors?",
    a: "Yes — we write GL for over 50 artisan and trade classes, from solo electricians and plumbers to small painting, carpentry, and landscaping outfits. Use the appetite check at the top of a new quote to confirm eligibility before you spend time on a submission." },
  { q: "Does the Workers' Comp program cover businesses outside construction?",
    a: "Yes. Beyond construction, our Workers' Comp markets write retail stores, professional offices, consultants, and other service businesses. Appetite varies by state and class — check the quote flow for confirmation." },
  { q: "Can I write Workers' Comp for an owner-only operation?",
    a: "Yes. Several of our carriers write owner-only policies for businesses with no employees and no reportable payroll — useful for sole proprietors who need a certificate to work on a job site." },
  { q: "Are there markets for nonprofit organizations?",
    a: "Yes, we write a range of nonprofits including arts organizations, community associations, houses of worship, foundations, theater groups, and youth sports leagues. Start a quote under Non-Contractors GL/BOP and pick the matching class." },

  // 19-22: Quoting · BOP / Builders Risk / Commercial Auto / Bonds eligibility
  { q: "How do I know if my client qualifies for a BOP?",
    a: "BOP eligibility depends on business type, square footage, offsite activity, and the limits requested. If you're not sure, start a Non-Contractors GL/BOP quote and the underwriting questions will route the risk to the right product." },
  { q: "Who typically needs Builders Risk insurance?",
    a: "Any party with a financial stake in a construction project: the general contractor, subcontractors, the project owner, and often the lender or developer. Each party can be listed as an additional insured or named insured." },
  { q: "Is materials theft covered under Builders Risk?",
    a: "Usually yes. Most Builders Risk policies cover theft of materials either stored on the job site or in a nearby staging area. Coverage specifics (sub-limits, temporary storage radius) vary by carrier — check the quote declarations." },
  { q: "What commercial auto risks are ineligible?",
    a: "Ineligible classes include long-haul trucking over 500 miles, hazardous material haulers, buses, taxis and rideshare, limousines, heavy-equipment transport, and specialty vehicles like armored cars. The quote flow shows the full ineligibility list." },

  // 23-24: Quoting · Bonds + Excess
  { q: "What makes a bond risk ineligible?",
    a: "A principal in active bankruptcy proceedings (recent Chapter 7 or unresolved Chapter 11) and any applicant with unresolved bond claims or payouts cannot be bonded. Resolved and discharged bankruptcies are reviewed case by case." },
  { q: "Will my Excess policy auto-renew?",
    a: "No. Excess policies do not auto-renew — we send a renewal notice about 60 days before expiration, and you need to submit a renewal application through the online portal. You can request a renewal price indication at any time to check appetite." },

  // 25: Claims · audit dispute
  { q: "How do I submit a Workers' Comp audit dispute?",
    a: "Download the Clear Spring audit dispute form, fill it in with your supporting payroll records and classification detail, and email it to cswcaudits@btisinc.com. The audit team reviews within 10 business days." },

  // 26-27: Payments · commissions + financing
  { q: "What's the commission on contractor license bonds?",
    a: "30% for California and Oregon contractor license bonds, 25% for Washington. Commercial surety bonds (performance, bid, fidelity, etc.) vary by carrier and are shown on the quote before you bind." },
  { q: "Can clients finance Excess liability premiums?",
    a: "Yes, through the premium finance partner of your choice. Most carriers require a minimum premium per $1M of limit before financing is offered — the quote shows the threshold up front." },
];

interface HelpTopic { title: string; blurb: string; Icon: LucideIcon; }
const HELP_TOPICS: HelpTopic[] = [
  // Quoting uses FileText to match the Sidenav's own "Quotes" icon
  // (Sparkles is reserved for Appetite Assistant / Appetite & Markets).
  { title: "Quoting",             blurb: "Start a quote, check appetite, troubleshoot declines.",     Icon: FileText     },
  { title: "Endorsements",        blurb: "Add, remove, or change coverage on an active policy.",      Icon: FilePen      },
  { title: "Claims",              blurb: "File a new loss or follow one already in motion.",          Icon: ShieldAlert  },
  { title: "Payments",            blurb: "Invoices, payment methods, and commission statements.",     Icon: CreditCard   },
  { title: "Loss Runs",           blurb: "Pull a carrier's loss history to support an underwriter.",  Icon: FileSearch   },
  { title: "Users & Admins",      blurb: "Add teammates, change roles, deactivate accounts.",         Icon: UserCog      },
  { title: "Certificates (COIs)", blurb: "Issue, email, and track certificates for a client.",        Icon: FileText     },
  { title: "Renewals",            blurb: "60-day cycle, renewal pricing, auto-renew behavior.",       Icon: Repeat       },
  // Appetite & Markets uses the Sparkles AI mark — matches the Sidenav
  // "Appetite Assistant" entry, since this is the appetite surface in Support.
  { title: "Appetite & Markets",  blurb: "Which classes we write, carrier fit, and ineligibility.",   Icon: Sparkles     },
  { title: "Reports & Commissions", blurb: "Pull the reports your accounting team needs.",            Icon: BarChart3    },
];
const TOPIC_PICKER_OPTIONS = ["General question", ...HELP_TOPICS.map(t => t.title)];
// How many topics to render on the Support home grid. The "View more"
// button only appears when HELP_TOPICS.length exceeds this — right now
// everything fits, so the button stays hidden and we don't open a Topic
// Center that would just mirror what's already on screen.
const HOME_TOPIC_LIMIT = 10;

// Per-topic drill-down: clicking a tile opens a scoped page with just this
// topic's guides, videos, and FAQs — not the full Learning Center.
// faqIndices references FAQS by position. Empty means "no matching FAQ".
interface Guide { title: string; mins: number; href?: string }
interface TopicContent {
  guides: Guide[];
  videos: { title: string; mins: number; slug: string }[];
  faqIndices: number[];
  markets?: {
    title: string;
    faqIndices: number[];
    guides: Guide[];
  }[];
}
const TOPIC_CONTENT: Record<string, TopicContent> = {
  "Quoting": {
    guides: [
      { title: "Start a new quote",                            mins: 3 },
      { title: "Fill out an ACORD application",                mins: 3 },
      { title: "What to do when a carrier declines",           mins: 4 },
      { title: "Compare quotes side by side",                  mins: 3 },
    ],
    videos: [
      { title: "2-minute quote walkthrough",                   mins: 2, slug: "quoting-2-minute-walkthrough" },
      { title: "Side-by-side quote compare",                   mins: 3, slug: "quoting-side-by-side-compare" },
    ],
    // Generic quote-flow questions; product/class appetite lives under
    // Appetite & Markets, carrier fit for home-based / cyber under Quoting.
    faqIndices: [3, 4, 5, 6],
  },
  "Endorsements": {
    guides: [
      { title: "Submit an endorsement in 3 clicks",            mins: 2 },
      { title: "Common endorsement types & timing",            mins: 3 },
      { title: "Review a change after you submit",             mins: 2 },
    ],
    videos: [
      { title: "Endorsement walkthrough",                      mins: 4, slug: "endorsements-walkthrough" },
    ],
    faqIndices: [7, 8],
  },
  "Claims": {
    guides: [
      { title: "Report a new claim",                           mins: 3 },
      { title: "Attach documents to an open claim",            mins: 2 },
      { title: "Follow a claim's status",                      mins: 2 },
    ],
    videos: [
      { title: "Claim intake walkthrough",                     mins: 5, slug: "claims-intake-walkthrough" },
    ],
    faqIndices: [9, 10, 25],
  },
  "Payments": {
    guides: [
      { title: "Make a one-time payment",                      mins: 2 },
      { title: "Change the payment method on file",            mins: 2 },
      { title: "Set up premium financing",                     mins: 3 },
    ],
    videos: [
      { title: "Paying an invoice",                            mins: 2, slug: "payments-invoice" },
    ],
    faqIndices: [11, 0, 27],
  },
  "Loss Runs": {
    guides: [
      { title: "Request loss runs",                            mins: 2 },
      { title: "Read a loss run",                              mins: 3 },
      { title: "Speed-up tips for urgent requests",            mins: 2 },
    ],
    videos: [
      { title: "Loss run request demo",                        mins: 3, slug: "loss-runs-demo" },
    ],
    faqIndices: [2],
  },
  "Users & Admins": {
    guides: [
      { title: "Add a teammate",                               mins: 2 },
      { title: "Change someone's role",                        mins: 2 },
      { title: "Deactivate an account",                        mins: 2 },
      { title: "Admin vs Producer — what each can see",        mins: 3 },
    ],
    videos: [
      // Registry entry has externalHref so this card opens the pre-
      // existing /public/team-setup-walkthrough page instead of the
      // in-app overlay.
      { title: "Team setup walkthrough",                       mins: 4, slug: "team-setup-walkthrough" },
    ],
    faqIndices: [13, 14],
  },
  "Certificates (COIs)": {
    guides: [
      { title: "Issue a certificate from the policy page",     mins: 2 },
      { title: "Use the blank ACORD 25 template",              mins: 2 },
      { title: "Email a COI to a certificate holder",          mins: 2 },
      { title: "Find a previously issued certificate",         mins: 2 },
    ],
    videos: [
      { title: "Issue your first COI in 90 seconds",           mins: 2, slug: "certificates-90s" },
    ],
    faqIndices: [1],
  },
  "Renewals": {
    guides: [
      { title: "When renewal notices go out",                  mins: 2 },
      { title: "Request a renewal price indication",           mins: 3 },
      { title: "What auto-renews and what doesn't",            mins: 3 },
      { title: "Handle a renewal with changed exposure",       mins: 3 },
    ],
    videos: [
      { title: "Renewal cycle overview",                       mins: 4, slug: "renewals-cycle" },
    ],
    faqIndices: [24],
  },
  "Appetite & Markets": {
    guides: [
      { title: "Check appetite before you quote",              mins: 2 },
      { title: "Classes we write on each product",             mins: 4 },
      { title: "When to use Non-Contractors GL/BOP",           mins: 3 },
      { title: "Ineligible risks and how to pivot",            mins: 3 },
    ],
    videos: [
      { title: "Appetite check demo",                          mins: 3, slug: "appetite-check-demo" },
      { title: "Product line overview",                        mins: 5, slug: "appetite-product-overview" },
    ],
    // All class / carrier / product eligibility questions — moved here from
    // Quoting so Quoting stays about the quote flow itself.
    faqIndices: [15, 16, 17, 18, 19, 20, 21, 22, 23],
    // Per-market sub-tabs. "All" is implicit (uses the top-level guides +
    // faqIndices above); each entry swaps both guides and FAQs when active.
    markets: [
      {
        title: "General Liability",
        faqIndices: [15],
        guides: [
          { title: "GL artisan class matrix",                   mins: 3 },
          { title: "GL carrier appetite by state",              mins: 4 },
          { title: "Triggering the Additional Insured endorsement", mins: 2 },
        ],
      },
      {
        title: "Workers' Comp",
        faqIndices: [16, 17],
        guides: [
          { title: "WC eligibility outside construction",       mins: 3 },
          { title: "Owner-only WC policies",                    mins: 2 },
          { title: "WC audit dispute walkthrough",              mins: 4 },
        ],
      },
      {
        title: "BOP & Nonprofits",
        faqIndices: [18, 19],
        guides: [
          { title: "BOP vs standalone GL — when to pick which", mins: 3 },
          { title: "Nonprofit class list",                      mins: 3 },
          { title: "BOP qualification checklist",               mins: 2 },
        ],
      },
      {
        title: "Builders Risk",
        faqIndices: [20, 21],
        guides: [
          { title: "Who to name on a Builders Risk policy",     mins: 2 },
          { title: "Theft & vandalism coverage on BR",          mins: 3 },
          { title: "Project extensions & reporting form",       mins: 3 },
        ],
      },
      {
        title: "Commercial Auto",
        faqIndices: [22],
        guides: [
          { title: "Commercial Auto ineligible classes",        mins: 3 },
          { title: "Driver MVR review process",                 mins: 2 },
        ],
      },
      {
        title: "Bonds",
        faqIndices: [23],
        guides: [
          { title: "Contractor license bond basics",            mins: 3 },
          { title: "Commercial surety overview",                mins: 4 },
          { title: "Bond underwriting — what we need",          mins: 3 },
        ],
      },
    ],
  },
  "Reports & Commissions": {
    guides: [
      { title: "Run a commission report by period",            mins: 3 },
      { title: "Read your monthly commission statement",       mins: 3 },
      { title: "Pull a book-of-business summary",              mins: 4 },
      { title: "Export reports for accounting",                mins: 2 },
    ],
    videos: [
      { title: "Monthly reporting walkthrough",                mins: 5, slug: "reports-monthly" },
    ],
    faqIndices: [12, 26],
  },
};

type DaySlots = { day: string; date: string; times: string[] };
const CALL_WEEKS: DaySlots[][] = [
  [
    { day: "Mon", date: "Dec 14", times: ["10:00 AM", "02:30 PM"] },
    { day: "Tue", date: "Dec 15", times: ["09:30 AM", "01:00 PM", "04:00 PM"] },
    { day: "Wed", date: "Dec 16", times: ["11:00 AM", "03:00 PM"] },
    { day: "Thu", date: "Dec 17", times: ["10:00 AM", "01:30 PM", "04:30 PM"] },
    { day: "Fri", date: "Dec 18", times: ["09:00 AM", "02:00 PM"] },
  ],
  [
    { day: "Mon", date: "Dec 21", times: ["10:00 AM", "02:00 PM"] },
    { day: "Tue", date: "Dec 22", times: ["09:30 AM", "01:00 PM"] },
    { day: "Wed", date: "Dec 23", times: ["10:00 AM"] },
    { day: "Thu", date: "Dec 24", times: ["11:00 AM"] },
    { day: "Fri", date: "Dec 25", times: [] },
  ],
  [
    { day: "Mon", date: "Dec 28", times: ["10:00 AM", "02:30 PM"] },
    { day: "Tue", date: "Dec 29", times: ["09:30 AM", "01:00 PM"] },
    { day: "Wed", date: "Dec 30", times: ["10:00 AM", "03:00 PM"] },
    { day: "Thu", date: "Dec 31", times: ["11:00 AM"] },
    { day: "Fri", date: "Jan 1",  times: [] },
  ],
  [
    { day: "Mon", date: "Jan 4",  times: ["10:00 AM", "02:30 PM"] },
    { day: "Tue", date: "Jan 5",  times: ["09:30 AM", "01:00 PM", "04:00 PM"] },
    { day: "Wed", date: "Jan 6",  times: ["11:00 AM", "03:00 PM"] },
    { day: "Thu", date: "Jan 7",  times: ["10:00 AM", "01:30 PM", "04:30 PM"] },
    { day: "Fri", date: "Jan 8",  times: ["09:00 AM", "02:00 PM"] },
  ],
];

const STATUS_COLORS: Record<TicketStatus, string> = {
  "Awaiting assignment": "#A614C3",  // razz — fresh, with the user still
  "In review":           "#4F7EF0",  // blue — an agent is looking
  "In progress":         "#F59E0B",  // amber — active work
  "Resolved":            "#10B981",  // green — fixed
  "Closed":              "#6B7280",  // gray — dismissed / not an issue
};

/* Per-topic schematic drawn behind the play icon on video cards —
   a tiny "screenshot" of the page the walkthrough covers (sidebar
   with the topic item highlighted + a 2-row body). Values vary by
   topic so brokers can glance at the thumb and know what it is. */
function VideoThumbnail({ topic, isDark }: { topic: string; isDark: boolean }) {
  const V: Record<string, { nav: string; body: "form" | "list" | "cards" | "compare" | "calendar" | "report" }> = {
    "Quoting":              { nav: "New Quote",    body: "form"    },
    "Endorsements":         { nav: "Endorsements", body: "list"    },
    "Claims":               { nav: "Claims",       body: "form"    },
    "Payments":             { nav: "Payments",     body: "list"    },
    "Loss Runs":            { nav: "Loss Runs",    body: "list"    },
    "Users & Admins":       { nav: "Admin",        body: "cards"   },
    "Certificates (COIs)":  { nav: "Certificates", body: "form"    },
    "Renewals":             { nav: "Renewals",     body: "calendar"},
    "Appetite & Markets":   { nav: "Appetite",     body: "cards"   },
    "Reports & Commissions":{ nav: "Reports",      body: "report"  },
  };
  const spec = V[topic] ?? { nav: topic, body: "cards" as const };
  const bg       = isDark ? "#1E2240" : "#FFFFFF";
  const subtleBg = isDark ? "#191C33" : "#FAFAFC";
  const border   = isDark ? "rgba(255,255,255,0.08)" : "#EFEFF4";
  const text     = isDark ? "#E5E7EB" : "#1F2937";
  const muted    = isDark ? "#8B8FA8" : "#9CA3AF";
  const chipFill = isDark ? "rgba(255,255,255,0.06)" : "#F3F4F6";

  const bar = (w: string, h = 6, extra: React.CSSProperties = {}) =>
    <div style={{ width: w, height: h, borderRadius: 3, background: chipFill, ...extra }} />;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {/* Topbar */}
      <div className="flex items-center gap-1.5 px-2.5" style={{ height: 18, borderBottom: `1px solid ${border}`, background: bg }}>
        <div style={{ width: 28, height: 6, borderRadius: 2, background: "linear-gradient(90deg,#5C2ED4,#A614C3)" }} />
        {bar("40px", 4)}
      </div>
      {/* Body with sidebar + main */}
      <div className="flex" style={{ height: "calc(100% - 18px)" }}>
        {/* Sidebar */}
        <div className="flex flex-col gap-1 px-1.5 py-1.5" style={{ width: 54, background: subtleBg, borderRight: `1px solid ${border}` }}>
          {bar("90%", 5)}
          <div className="rounded px-1 py-[3px] text-[7px] font-bold leading-none"
            style={{ background: "linear-gradient(90deg, rgba(92,46,212,0.12), rgba(166,20,195,0.14))", color: "#A614C3" }}>
            {spec.nav}
          </div>
          {bar("90%", 5)}
          {bar("75%", 5)}
          {bar("85%", 5)}
        </div>
        {/* Main area — composition varies by topic. */}
        <div className="flex-1 flex flex-col gap-1.5 px-2.5 py-2" style={{ background: bg }}>
          <div className="text-[9px] font-bold leading-none" style={{ color: text }}>{spec.nav}</div>
          {bar("60%", 3, { background: muted, opacity: 0.3 })}
          {spec.body === "form" && (
            <div className="flex flex-col gap-1 mt-0.5">
              <div className="rounded" style={{ height: 10, background: subtleBg, border: `1px solid ${border}` }} />
              <div className="rounded" style={{ height: 10, background: subtleBg, border: `1.5px solid #A614C3`, boxShadow: "0 0 0 2px rgba(166,20,195,0.15)" }} />
              <div className="flex gap-1">
                <div className="rounded flex-1" style={{ height: 10, background: subtleBg, border: `1px solid ${border}` }} />
                <div className="rounded flex-1" style={{ height: 10, background: subtleBg, border: `1px solid ${border}` }} />
              </div>
            </div>
          )}
          {spec.body === "list" && (
            <div className="flex flex-col gap-0.5 mt-0.5">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-1.5 rounded px-1 py-[3px]"
                  style={{ background: i === 1 ? "rgba(166,20,195,0.08)" : subtleBg, border: `1px solid ${i === 1 ? "#A614C3" : border}` }}>
                  {bar("30%", 4, { background: text, opacity: 0.6 })}
                  <div className="flex-1" />
                  <span className="rounded-full px-1.5" style={{ fontSize: 6, fontWeight: 700, color: "#A614C3", background: "rgba(166,20,195,0.12)", lineHeight: "9px" }}>READY</span>
                </div>
              ))}
            </div>
          )}
          {spec.body === "cards" && (
            <div className="grid grid-cols-2 gap-1 mt-0.5">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="rounded flex flex-col gap-0.5 p-1"
                  style={{ background: subtleBg, border: `1px solid ${i === 0 ? "#A614C3" : border}` }}>
                  {bar("70%", 3, { background: muted, opacity: 0.5 })}
                  {bar("50%", 4, { background: text, opacity: 0.7 })}
                </div>
              ))}
            </div>
          )}
          {spec.body === "compare" && (
            <div className="grid grid-cols-3 gap-1 mt-0.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="rounded flex flex-col gap-0.5 p-1"
                  style={{ background: subtleBg, border: `1px solid ${i === 1 ? "#A614C3" : border}` }}>
                  {bar("80%", 3, { background: muted, opacity: 0.5 })}
                  {bar("60%", 3)}
                  {bar("60%", 3)}
                </div>
              ))}
            </div>
          )}
          {spec.body === "calendar" && (
            <div className="grid grid-cols-5 gap-1 mt-0.5">
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} className="rounded flex flex-col items-center gap-0.5 p-1"
                  style={{ background: i === 2 ? "rgba(166,20,195,0.1)" : subtleBg, border: `1px solid ${i === 2 ? "#A614C3" : border}` }}>
                  <span style={{ fontSize: 6, color: muted, fontWeight: 700 }}>{["MON", "TUE", "WED", "THU", "FRI"][i]}</span>
                  {bar("70%", 4, { background: text, opacity: 0.7 })}
                </div>
              ))}
            </div>
          )}
          {spec.body === "report" && (
            <div className="flex items-end gap-1 mt-0.5" style={{ height: 36 }}>
              {[14, 22, 18, 28, 20, 32].map((h, i) => (
                <div key={i} className="flex-1 rounded-sm"
                  style={{ height: h, background: i === 3 ? "linear-gradient(180deg,#5C2ED4,#A614C3)" : chipFill }} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export default function Support({ isDark = false, onNavigate, onStartWalkthrough }: { isDark?: boolean; onNavigate?: (page: string) => void; onStartWalkthrough?: (walkthroughId: string) => void }) {
  const goToLearningCenter = () => onNavigate?.("Tools & Resources · Learning Center");
  const c = {
    text:        isDark ? "#F9FAFB" : "#1F2937",
    muted:       isDark ? "#8B8FA8" : "#6B7280",
    border:      isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB",
    borderStrong:isDark ? "rgba(255,255,255,0.18)" : "#D1D5DB",
    cardBg:      isDark ? "#1E2240" : "#ffffff",
    hoverBg:     isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB",
    subtleBg:    isDark ? "rgba(255,255,255,0.03)" : "#F9FAFB",
  };

  // Submit a ticket modal
  const [ticketOpen, setTicketOpen] = useState(false);
  const [department, setDepartment] = useState<Department>("Underwriting");
  const [departmentOpen, setDepartmentOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [policyNum, setPolicyNum] = useState("");
  const [clientName, setClientName] = useState("");
  const [firstName, setFirstName] = useState("John");
  const [lastName, setLastName]   = useState("Smith");
  const [email, setEmail]         = useState("john.smith@acmeinsurance.com");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [attachName, setAttachName] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [ticketSubmitted, setTicketSubmitted] = useState<string | null>(null);

  // Expanded ticket row (status detail only — no in-app chat)
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);

  // Your-tickets two-pane modal (list on the left, detail on the right).
  const [ticketsOpen, setTicketsOpen] = useState(false);
  const [ticketsSelectedId, setTicketsSelectedId] = useState<string | null>(null);
  const [ticketsSearch, setTicketsSearch] = useState("");
  // null = all time; otherwise a days threshold (7 / 30 / 90) for the time filter.
  const [ticketsRange, setTicketsRange] = useState<number | null>(null);
  // Demo-only preview toggle for the empty-tickets state. In production the
  // empty state would just live on MOCK_TICKETS.length === 0; this toggle
  // lets Lucas see the design here without touching the mock data.
  const [ticketsPreviewEmpty, setTicketsPreviewEmpty] = useState(false);

  // FAQ + help toast — first question expanded by default.
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [helpToast, setHelpToast] = useState<string | null>(null);

  // Topic drill-down: when set, Support hides the home view and renders the
  // scoped topic page (guides, videos, FAQs for just this topic).
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [topicFaqExpanded, setTopicFaqExpanded] = useState<number | null>(null);
  const [topicGuideExpanded, setTopicGuideExpanded] = useState<string | null>(null);
  const openTopic = (title: string) => {
    setActiveTopic(title);
    setTopicFaqExpanded(null);
    setTopicGuideExpanded(null);
  };
  const closeTopic = () => setActiveTopic(null);

  // Topic Center — full-page directory of every topic. Opened from the
  // "View more" button on the Support home; separate from the Learning
  // Center (articles) so the "more topics" affordance stays in Support.
  const [topicCenterOpen, setTopicCenterOpen] = useState(false);
  const openTopicCenter = () => setTopicCenterOpen(true);
  const closeTopicCenter = () => setTopicCenterOpen(false);

  // Hero search box — powers the typeahead panel under the input.
  // No home FAQ list anymore; results now drill into topic pages.
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Reverse index: FAQ index -> owning topic title, for routing a result click
  // back to the right topic drill-down.
  const faqToTopic: Record<number, string> = {};
  for (const [topicTitle, content] of Object.entries(TOPIC_CONTENT)) {
    for (const i of content.faqIndices) faqToTopic[i] = topicTitle;
  }

  const topicMatches = normalizedQuery
    ? HELP_TOPICS.filter(t =>
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.blurb.toLowerCase().includes(normalizedQuery))
    : [];
  // Full match lists for the results page; dropdown uses the sliced version.
  const allFaqMatches = normalizedQuery
    ? FAQS.map((faq, idx) => ({ faq, idx }))
         .filter(({ faq }) => faq.q.toLowerCase().includes(normalizedQuery) || faq.a.toLowerCase().includes(normalizedQuery))
    : [];
  const allGuideMatches = normalizedQuery
    ? Object.entries(TOPIC_CONTENT).flatMap(([topicTitle, content]) =>
        content.guides
          .filter(g => g.title.toLowerCase().includes(normalizedQuery))
          .map(g => ({ topicTitle, guide: g })))
    : [];
  const faqMatches = allFaqMatches.slice(0, 5);
  const guideMatches = allGuideMatches.slice(0, 5);
  const hasAnyMatch = topicMatches.length > 0 || faqMatches.length > 0 || guideMatches.length > 0;
  const hasAnyPageMatch = topicMatches.length > 0 || allFaqMatches.length > 0 || allGuideMatches.length > 0;
  const showSearchPanel = normalizedQuery.length > 0 && searchFocused;
  const inSearchMode = normalizedQuery.length > 0;

  // FAQ pagination on the results page — 5 per page, resets when query changes.
  const RESULTS_PER_PAGE = 5;
  const [searchPage, setSearchPage] = useState(0);
  const prevQueryRef = useRef(normalizedQuery);
  if (prevQueryRef.current !== normalizedQuery) {
    prevQueryRef.current = normalizedQuery;
    if (searchPage !== 0) setSearchPage(0);
  }
  const faqPageCount = Math.max(1, Math.ceil(allFaqMatches.length / RESULTS_PER_PAGE));
  const clampedPage = Math.min(searchPage, faqPageCount - 1);
  const pagedFaqs = allFaqMatches.slice(clampedPage * RESULTS_PER_PAGE, (clampedPage + 1) * RESULTS_PER_PAGE);
  const [resultsFaqExpanded, setResultsFaqExpanded] = useState<number | null>(null);
  const clearSearch = () => { setSearchQuery(""); setSearchFocused(false); setSearchPage(0); setResultsFaqExpanded(null); };

  const openSearchResult = (topicTitle: string, opts?: { faqIdx?: number; guideTitle?: string }) => {
    setActiveTopic(topicTitle);
    setTopicFaqExpanded(opts?.faqIdx ?? null);
    setTopicGuideExpanded(opts?.guideTitle ?? null);
    setSearchFocused(false);
    setSearchQuery("");
    // Scroll the just-opened FAQ / guide into view once the topic page mounts.
    // rAF chain so the layout settles before scrollIntoView runs.
    if (opts?.faqIdx != null) {
      const targetId = `topic-faq-${opts.faqIdx}`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }));
    } else if (opts?.guideTitle) {
      const targetId = `topic-guide-${guideSlug(opts.guideTitle)}`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }));
    }
  };

  // Schedule a call modal
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleTopic, setScheduleTopic] = useState<string>("General question");
  const [scheduleTopicOpen, setScheduleTopicOpen] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [scheduleSlot, setScheduleSlot] = useState<{ day: string; date: string; time: string } | null>(null);
  const [scheduleBooked, setScheduleBooked] = useState<{ day: string; date: string; time: string; topic: string } | null>(null);

  const triggerHelpAction = (topic: string, action: string) => {
    const copy: Record<string, string> = {
      "Watch the video": `Opening the walkthrough for "${topic}".`,
      "View guide":      `Opening the written guide for "${topic}".`,
    };
    setHelpToast(copy[action] ?? `${action} — ${topic}`);
    setTimeout(() => setHelpToast(null), 3500);
  };

  const openScheduleFor = (topic?: string) => {
    setScheduleTopic(topic ?? "General question");
    setScheduleSlot(null);
    setWeekOffset(0);
    setScheduleBooked(null);
    setScheduleOpen(true);
  };
  const closeSchedule = () => { setScheduleOpen(false); setScheduleTopicOpen(false); };
  const confirmBooking = () => {
    if (!scheduleSlot) return;
    setScheduleBooked({ ...scheduleSlot, topic: scheduleTopic });
  };

  const openTicket = () => { setTicketOpen(true); setTicketSubmitted(null); };
  const closeTicket = () => { setTicketOpen(false); setDepartmentOpen(false); setPriorityOpen(false); };
  const submitTicket = () => {
    if (!subject.trim() || !description.trim() || !consent) return;
    const newId = `SR-2026-${String(421 + Math.floor(Math.random() * 99)).padStart(4, "0")}`;
    setTicketSubmitted(`Ticket ${newId} submitted — routed to the ${department} team. They typically reply within one business day.`);
    setSubject(""); setPolicyNum(""); setClientName(""); setDescription(""); setAttachName(null); setConsent(false);
  };
  const closeAllInPage = () => { setDepartmentOpen(false); setPriorityOpen(false); };

  const labelStyle: React.CSSProperties = { fontFamily: FONT, color: c.muted, fontSize: 12, fontWeight: 500, marginBottom: 6, display: "block" };
  const inputStyle: React.CSSProperties = { fontFamily: FONT, background: c.cardBg, border: `1px solid ${c.border}`, color: c.text, padding: "9px 12px", borderRadius: 8, fontSize: 13, width: "100%", outline: "none" };

  // Market sub-tab state for topics that define `markets` (Appetite & Markets).
  // null = "All", otherwise the market title. Resets whenever the topic changes.
  const [activeMarket, setActiveMarket] = useState<string | null>(null);
  // In-topic search — filters guides, videos, and FAQs on the drill-down page.
  const [topicSearch, setTopicSearch] = useState("");
  const prevTopicRef = useRef<string | null>(activeTopic);
  if (prevTopicRef.current !== activeTopic) {
    prevTopicRef.current = activeTopic;
    if (activeMarket !== null) setActiveMarket(null);
    if (topicSearch !== "") setTopicSearch("");
  }

  // Topic Center — a richer directory than the home grid. Lists every topic
  // with its guide / video / FAQ / market counts and a single-click entry.
  // Rendered when the user clicks "View more" on the Support home.
  if (topicCenterOpen && !activeTopic) {
    return (
      <div className="flex flex-col flex-1 min-h-0" style={{ fontFamily: FONT }}>
        <div className="flex-1 min-h-0 overflow-y-auto pt-7" style={{ paddingBottom: 48 }}>

          <div className="mb-6">
            <button
              type="button"
              onClick={closeTopicCenter}
              className="flex items-center gap-1.5 text-[12.5px] font-semibold mb-5 cursor-pointer outline-none focus:outline-none"
              style={{ color: c.muted, background: "transparent", border: "none", padding: 0 }}>
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
              Back to Support
            </button>
            <div className="flex items-start gap-4">
              <div className="rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ width: 52, height: 52, background: RAZZ_SOFT }}>
                <HelpCircle className="w-6 h-6" style={{ color: RAZZ }} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-[22px] font-bold" style={{ color: c.text }}>Topic Center</h1>
                <p className="text-[13.5px] mt-1" style={{ color: c.muted }}>
                  Every help topic with its guides, videos, and common questions in one place.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {HELP_TOPICS.map(({ title, blurb, Icon }) => {
              const tc = TOPIC_CONTENT[title];
              const guideCount = tc?.guides.length ?? 0;
              const videoCount = tc?.videos.length ?? 0;
              const faqCount = tc?.faqIndices.length ?? 0;
              const markets = tc?.markets ?? [];
              return (
                <button
                  key={title}
                  type="button"
                  onClick={() => { closeTopicCenter(); openTopic(title); }}
                  className="text-left rounded-2xl p-5 flex flex-col gap-3 cursor-pointer transition-colors outline-none focus:outline-none"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = RAZZ; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; }}>
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ width: 40, height: 40, background: RAZZ_SOFT }}>
                      <Icon className="w-5 h-5" style={{ color: RAZZ }} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14.5px] font-semibold leading-tight" style={{ color: c.text }}>{title}</div>
                      <div className="text-[12px] mt-1 leading-snug" style={{ color: c.muted }}>{blurb}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap text-[11.5px]" style={{ color: c.muted }}>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" strokeWidth={2} />
                      <span style={{ color: c.text, fontWeight: 600 }}>{guideCount}</span> guide{guideCount === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <PlayCircle className="w-3.5 h-3.5" strokeWidth={2} />
                      <span style={{ color: c.text, fontWeight: 600 }}>{videoCount}</span> video{videoCount === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" strokeWidth={2} />
                      <span style={{ color: c.text, fontWeight: 600 }}>{faqCount}</span> question{faqCount === 1 ? "" : "s"}
                    </span>
                  </div>

                  {markets.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-2" style={{ borderTop: `1px solid ${c.border}` }}>
                      <span className="text-[10.5px] font-bold uppercase tracking-wider mr-1" style={{ color: c.muted }}>
                        Markets
                      </span>
                      {markets.map(m => (
                        <span key={m.title} className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                          style={{ background: c.subtleBg, color: c.text, border: `1px solid ${c.border}` }}>
                          {m.title}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end mt-auto pt-1">
                    <span className="text-[12px] font-semibold inline-flex items-center gap-1" style={{ color: RAZZ }}>
                      Open topic
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Topic drill-down page — scoped guides, videos, FAQs for the selected topic.
  // Rendered in place of the Support home when activeTopic is set.
  if (activeTopic) {
    const topic = HELP_TOPICS.find(t => t.title === activeTopic);
    const content = TOPIC_CONTENT[activeTopic];
    // Guard: if the topic lookup ever misses, render nothing — the caller
    // can only pick from HELP_TOPICS, so this is defensive only.
    if (!topic || !content) return null;
    // When a market tab is active, swap in that market's guides and FAQs.
    // "All" (null) falls back to the topic's top-level guides + faqIndices.
    const activeMarketObj = activeMarket && content.markets
      ? content.markets.find(m => m.title === activeMarket)
      : undefined;
    const effectiveGuides = activeMarketObj?.guides ?? content.guides;
    const effectiveFaqIndices = activeMarketObj?.faqIndices ?? content.faqIndices;
    const allTopicFaqs = effectiveFaqIndices.map(idx => ({ faq: FAQS[idx], idx })).filter(x => x.faq);
    // In-topic search — case-insensitive substring across guide titles,
    // video titles, and FAQ q/a. Empty query = show everything.
    const topicQ = topicSearch.trim().toLowerCase();
    const filteredGuides = topicQ ? effectiveGuides.filter(g => g.title.toLowerCase().includes(topicQ)) : effectiveGuides;
    const filteredVideos = topicQ ? content.videos.filter(v => v.title.toLowerCase().includes(topicQ)) : content.videos;
    const topicFaqs = topicQ
      ? allTopicFaqs.filter(({ faq }) => faq.q.toLowerCase().includes(topicQ) || faq.a.toLowerCase().includes(topicQ))
      : allTopicFaqs;
    const hasAnyTopicMatch = filteredGuides.length > 0 || filteredVideos.length > 0 || topicFaqs.length > 0;
    return (
      <div className="flex flex-col flex-1 min-h-0" style={{ fontFamily: FONT }}>
        <div className="flex-1 min-h-0 overflow-y-auto pt-7" style={{ paddingBottom: 48 }}>

          {/* Back + hero */}
          <div className="mb-6">
            <button
              type="button"
              onClick={closeTopic}
              className="flex items-center gap-1.5 text-[12.5px] font-semibold mb-5 cursor-pointer outline-none focus:outline-none"
              style={{ color: c.muted, background: "transparent", border: "none", padding: 0 }}>
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
              Back to Support
            </button>
            {/* Topic header — title + blurb only. Tried an icon tile,
                tried a razz accent bar; both felt like decoration.
                Typography carries it. */}
            <div>
              <h1 className="text-[22px] font-bold" style={{ color: c.text }}>{topic.title}</h1>
              <p className="text-[13.5px] mt-1" style={{ color: c.muted }}>{topic.blurb}</p>
            </div>

            {/* In-topic search — same pill style as the home hero search.
                Filters guides + videos + FAQs in real time; cleared on
                topic change so each drill-down opens fresh. */}
            <div className="relative w-full mt-5">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none" style={{ color: c.text }} strokeWidth={2.2} />
              <input
                type="search"
                placeholder={`Search within ${topic.title.toLowerCase()}...`}
                value={topicSearch}
                onChange={e => setTopicSearch(e.target.value)}
                className="w-full outline-none focus:outline-none font-medium"
                style={{
                  fontFamily: FONT,
                  background: c.cardBg,
                  border: `1px solid ${c.border}`,
                  color: c.text,
                  padding: "12px 16px 12px 44px",
                  borderRadius: 999,
                  fontSize: 13.5,
                  boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)",
                }}
              />
            </div>
          </div>

          {/* Global empty state — only when a query is active and nothing
              across guides, videos, or FAQs matched. Offers a ticket as the
              fallback so the user always has a path forward. */}
          {topicQ && !hasAnyTopicMatch && (
            <div className="rounded-2xl px-6 py-10 text-center mb-5"
              style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
              <div className="rounded-full inline-flex items-center justify-center mb-3"
                style={{ width: 44, height: 44, background: RAZZ_SOFT }}>
                <Search className="w-5 h-5" style={{ color: RAZZ }} strokeWidth={2.2} />
              </div>
              <div className="text-[14.5px] font-semibold mb-1" style={{ color: c.text }}>
                Sorry &mdash; we couldn&rsquo;t find anything in {topic.title} for &ldquo;{topicSearch}&rdquo;
              </div>
              <div className="text-[12.5px] mb-4" style={{ color: c.muted }}>
                Try a different word, clear the search to see everything in this topic,
                or send us a ticket and the team will take it from there.
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button type="button" onClick={() => setTopicSearch("")}
                  className="text-[12.5px] font-semibold cursor-pointer outline-none focus:outline-none"
                  style={{ background: "transparent", color: c.text, padding: "8px 14px", borderRadius: 8, border: `1px solid ${c.border}` }}>
                  Clear search
                </button>
                <button type="button" onClick={() => { closeTopic(); openTicket(); }}
                  className="text-[12.5px] font-semibold text-white cursor-pointer outline-none focus:outline-none"
                  style={{ background: RAZZ_GRAD, padding: "8px 14px", borderRadius: 8, border: "none" }}>
                  Submit a ticket
                </button>
              </div>
            </div>
          )}

          {/* Market sub-tabs — only shown on topics that define `markets`
              (currently Appetite & Markets). Clicking filters guides + FAQs
              to that product line; "All" shows the topic's full combined set. */}
          {content.markets && content.markets.length > 0 && (
            <div className="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1"
              style={{ borderBottom: `1px solid ${c.border}` }}>
              {[{ title: "All", isAll: true as const }, ...content.markets.map(m => ({ title: m.title, isAll: false as const }))].map(tab => {
                const active = tab.isAll ? activeMarket === null : activeMarket === tab.title;
                return (
                  <button key={tab.title} type="button"
                    onClick={() => setActiveMarket(tab.isAll ? null : tab.title)}
                    className="text-[12.5px] font-semibold whitespace-nowrap cursor-pointer outline-none focus:outline-none transition-colors"
                    style={{
                      padding: "9px 14px",
                      marginBottom: -1,
                      color: active ? RAZZ : c.muted,
                      background: "transparent",
                      border: "none",
                      borderBottom: `2px solid ${active ? RAZZ : "transparent"}`,
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.color = c.text; }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.color = c.muted; }}>
                    {tab.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Two-column layout: guides + videos on left, FAQs on right.
              Mirrors the Admin › Users detail page the user referenced.
              Hidden when the in-topic search returns zero matches — the
              empty-state banner above stands in. */}
          {(!topicQ || hasAnyTopicMatch) && (
          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">

            {/* Left column — User guides + Videos */}
            <div className="flex flex-col gap-5 min-w-0">

              {/* User guides */}
              <div className="rounded-2xl overflow-hidden"
                style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                <div className="px-5 py-4 flex items-center gap-2"
                  style={{ borderBottom: `1px solid ${c.border}` }}>
                  <FileText className="nl-static-beam w-4 h-4" strokeWidth={2.2} />
                  <h2 className="text-[14px] font-semibold" style={{ color: c.text }}>User guides</h2>
                </div>
                <div>
                  {filteredGuides.length === 0 && (
                    <div className="px-5 py-5 text-[12.5px]" style={{ color: c.muted }}>
                      Sorry &mdash; no guides came up for &ldquo;{topicSearch}&rdquo;. Try a different word, or clear the search to see all of them.
                    </div>
                  )}
                  {filteredGuides.map((g, i) => (
                    <div key={g.title} style={{ borderTop: i === 0 ? "none" : `1px solid ${c.border}` }}>
                      <a
                        href={g.href || `/guides/${guideSlug(g.title)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left cursor-pointer transition-colors outline-none focus:outline-none no-underline"
                        style={{ background: "transparent", color: "inherit" }}
                        onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium" style={{ color: c.text }}>{g.title}</div>
                          <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{g.mins} min read &middot; opens in a new tab</div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {/* Videos */}
              {filteredVideos.length > 0 && (
                <div className="rounded-2xl overflow-hidden"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                  <div className="px-5 py-4 flex items-center gap-2"
                    style={{ borderBottom: `1px solid ${c.border}` }}>
                    <PlayCircle className="nl-static-beam w-4 h-4" strokeWidth={2.2} />
                    <h2 className="text-[14px] font-semibold" style={{ color: c.text }}>Videos</h2>
                  </div>
                  <div className="p-4 grid gap-3 sm:grid-cols-2">
                    {filteredVideos.map(v => {
                      // Team Setup video points at the pre-existing static
                      // walkthrough (registry carries externalHref). Every
                      // other video runs as an in-app overlay that drives
                      // the real demo.
                      const wt = WALKTHROUGHS[v.slug];
                      const externalHref = wt?.externalHref;
                      const subhint = externalHref ? "opens in a new tab" : "guided walkthrough";
                      const commonInner = (
                        <>
                          <div className="relative" style={{ height: 120 }}>
                            <VideoThumbnail topic={topic.title} isDark={isDark} />
                            {/* Dark overlay + centered play icon. */}
                            <div aria-hidden className="absolute inset-0 flex items-center justify-center"
                              style={{ background: "linear-gradient(180deg, rgba(10,8,22,0.1) 0%, rgba(10,8,22,0.35) 100%)" }}>
                              <div className="rounded-full flex items-center justify-center"
                                style={{ width: 46, height: 46, background: "rgba(255,255,255,0.92)", boxShadow: "0 4px 14px rgba(15,23,42,0.18)" }}>
                                <PlayCircle className="w-9 h-9" style={{ color: RAZZ }} strokeWidth={1.6} />
                              </div>
                            </div>
                          </div>
                          <div className="px-3 py-3">
                            <div className="text-[12.5px] font-semibold leading-snug" style={{ color: c.text }}>{v.title}</div>
                            <div className="text-[11px] mt-1" style={{ color: c.muted }}>{v.mins} min &middot; {subhint}</div>
                          </div>
                        </>
                      );
                      const cardStyle = { background: c.subtleBg, border: `1px solid ${c.border}`, textDecoration: "none" } as const;
                      const onEnter = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.borderColor = RAZZ; };
                      const onLeave = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.borderColor = c.border; };
                      if (externalHref) {
                        return (
                          <a
                            key={v.title}
                            href={externalHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-left rounded-xl overflow-hidden cursor-pointer transition-colors outline-none focus:outline-none"
                            style={cardStyle}
                            onMouseEnter={onEnter}
                            onMouseLeave={onLeave}
                          >
                            {commonInner}
                          </a>
                        );
                      }
                      return (
                        <button
                          key={v.title}
                          type="button"
                          onClick={() => onStartWalkthrough?.(v.slug)}
                          className="block text-left rounded-xl overflow-hidden cursor-pointer transition-colors outline-none focus:outline-none w-full"
                          style={cardStyle}
                          onMouseEnter={onEnter}
                          onMouseLeave={onLeave}
                        >
                          {commonInner}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right column — Common questions + still-stuck CTA */}
            <div className="flex flex-col gap-5 min-w-0">
              <div className="rounded-2xl overflow-hidden"
                style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}>
                <div className="px-5 py-4 flex items-center gap-2"
                  style={{ borderBottom: `1px solid ${c.border}` }}>
                  <HelpCircle className="nl-static-beam w-4 h-4" strokeWidth={2.2} />
                  <h2 className="text-[14px] font-semibold" style={{ color: c.text }}>Common questions</h2>
                </div>
                {topicFaqs.length === 0 ? (
                  <div className="px-5 py-6 text-[12.5px]" style={{ color: c.muted }}>
                    {topicQ
                      ? `Sorry — nothing in Common questions matches "${topicSearch}". Try a different word, or send us a ticket and we'll answer directly.`
                      : "We don't have FAQ on this yet. If something's on your mind, send us a ticket and we'll add the answer here."}
                  </div>
                ) : (
                  <div>
                    {topicFaqs.map(({ faq, idx }, pos) => {
                      const expanded = topicFaqExpanded === idx;
                      return (
                        <div key={idx} id={`topic-faq-${idx}`} style={{ borderTop: pos === 0 ? "none" : `1px solid ${c.border}` }}>
                          <button
                            type="button"
                            onClick={() => setTopicFaqExpanded(expanded ? null : idx)}
                            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer outline-none focus:outline-none"
                            style={{ background: "transparent" }}
                            onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                            <span className="text-[13px] font-medium" style={{ color: c.text }}>{faq.q}</span>
                            {expanded
                              ? <ChevronUp className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} />
                              : <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} />}
                          </button>
                          {expanded && (
                            <div className="px-5 pb-4 text-[13px]" style={{ color: c.text, lineHeight: 1.65 }}>
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Still stuck — route to ticket / call */}
              <div className="rounded-2xl p-5"
                style={{ background: c.subtleBg, border: `1px solid ${c.border}` }}>
                <div className="text-[13px] font-semibold mb-1" style={{ color: c.text }}>Still stuck?</div>
                <div className="text-[12px] mb-3" style={{ color: c.muted }}>
                  Submit a ticket for {topic.title.toLowerCase()} or schedule a 15-minute call with the team.
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => { closeTopic(); openTicket(); }}
                    className="text-[12.5px] font-semibold cursor-pointer outline-none focus:outline-none"
                    style={{ background: "transparent", color: RAZZ, padding: "8px 12px", borderRadius: 8, border: `1px solid ${RAZZ}` }}
                    onMouseEnter={e => (e.currentTarget.style.background = RAZZ_SOFT)}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                    Submit a ticket
                  </button>
                  <button
                    type="button"
                    onClick={() => { const t = activeTopic; closeTopic(); openScheduleFor(t ?? undefined); }}
                    className="text-[12.5px] font-semibold text-white cursor-pointer outline-none focus:outline-none"
                    style={{ background: RAZZ_GRAD, padding: "8px 14px", borderRadius: 8, border: "none" }}
                    onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.08)")}
                    onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                    Schedule a call
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col flex-1 min-h-0 ${isDark ? "nl-dark" : "nl-light"}`} style={{ fontFamily: FONT }} onClick={closeAllInPage}>
      {/* Hidden SVG gradient that lucide icons pick up via `stroke: url(#...)`
          when their container has .nl-icon-beam (applied on topic-card hover).
          The SMIL <animate> shifts the gradient range so the razz→magenta
          band flows across the icon's strokes. */}
      {/* Two gradients: `nl-icon-beam-static` is the calm razz→magenta
          band shown by default, and `nl-icon-beam-flow` adds the SMIL
          <animate> so the band sweeps left-right on hover. Both use
          userSpaceOnUse mapped to the lucide 0..24 viewBox so tiny
          strokes (horizontal lines, dots) still get painted. */}
      {/* Two gradients: `nl-icon-beam-static` is the calm razz→magenta
          band shown by default; `nl-icon-beam-flow` adds SMIL <animate>
          so the band sweeps left-right, applied only while hovered.
          The SVG itself needs REAL layout (not width=0) or Chrome
          suspends the SMIL timeline — hide it with opacity + clip-path
          instead, so the animation keeps ticking. */}
      <svg aria-hidden="true"
        style={{ position: "absolute", top: 0, left: 0, width: 1, height: 1, opacity: 0, pointerEvents: "none" }}>
        <defs>
          <linearGradient id="nl-icon-beam-static" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="0">
            <stop offset="0"   stopColor="#5C2ED4" />
            <stop offset="0.5" stopColor="#E63EC8" />
            <stop offset="1"   stopColor="#A614C3" />
          </linearGradient>
          <linearGradient id="nl-icon-beam-flow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="0">
            <stop offset="0"   stopColor="#5C2ED4" />
            <stop offset="0.3" stopColor="#A614C3" />
            <stop offset="0.5" stopColor="#E63EC8" />
            <stop offset="0.7" stopColor="#A614C3" />
            <stop offset="1"   stopColor="#5C2ED4" />
            <animate attributeName="x1" values="-24;24;-24" dur="3.6s" repeatCount="indefinite" />
            <animate attributeName="x2" values="0;48;0"     dur="3.6s" repeatCount="indefinite" />
          </linearGradient>
        </defs>
      </svg>

      <style jsx global>{`
        /* Single-layer rotating razz→pink arc on the 1.5px frame.
           ::before fills the pill with an animated conic whose from-
           angle is driven by --nl-angle (@property registered so it
           interpolates). mask-composite:exclude trims the paint to
           the 1.5px padding frame so the glass input in the middle
           shows the hero bg unobstructed. 4 s rotation lands between
           "noticeable motion" and "calm". */
        @property --nl-angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        .nl-search-beam {
          position: relative;
          border-radius: 14px;
        }
        .nl-search-beam::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: conic-gradient(
            from var(--nl-angle),
            transparent 0deg,
            transparent 160deg,
            rgb(92, 46, 212) 230deg,
            rgb(232, 121, 249) 310deg,
            transparent 356deg
          );
          -webkit-mask:
            linear-gradient(#fff 0 0) content-box,
            linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
                  mask-composite: exclude;
          animation: nl-search-orbit 4s linear infinite;
          pointer-events: none;
          z-index: 2;
        }
        @keyframes nl-search-orbit {
          to { --nl-angle: 360deg; }
        }
        .nl-search-beam:focus-within::before {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .nl-search-beam::before { animation: none; }
        }

        /* Any icon tagged with .nl-static-beam picks up the static
           razz→magenta gradient stroke — used on the topic page's
           header icon and section headers so they match the home grid. */
        .nl-static-beam,
        .nl-static-beam * {
          stroke: url(#nl-icon-beam-static);
        }

        /* Topic-tile icons: default is the static razz→magenta band so
           the grid reads brand-colored at rest; on hover the stroke swaps
           to the SMIL-animated gradient so the band flows across; on
           :active it flattens to solid razz for the pressed state. */
        .nl-topic-icon svg,
        .nl-topic-icon svg * {
          stroke: url(#nl-icon-beam-static);
          transition: filter 150ms ease;
        }
        .nl-topic-card:hover .nl-topic-icon svg,
        .nl-topic-card:hover .nl-topic-icon svg * {
          stroke: url(#nl-icon-beam-flow);
        }
        .nl-topic-card:hover .nl-topic-icon svg {
          filter: drop-shadow(0 0 6px rgba(166, 20, 195, 0.4));
        }
        .nl-topic-card:active .nl-topic-icon svg,
        .nl-topic-card:active .nl-topic-icon svg * {
          stroke: #A614C3;
        }
        @media (prefers-reduced-motion: reduce) {
          .nl-topic-card:hover .nl-topic-icon svg,
          .nl-topic-card:hover .nl-topic-icon svg * {
            stroke: url(#nl-icon-beam-static);
          }
        }

        /* Dark-mode boost. The razz→magenta band gets lost against
           the near-black topic cards; a slight brightness bump plus a
           soft white halo lifts the strokes so the gradient still
           reads as razz but with enough luminance to pop. Applies to
           both the static and hover-flow variants, and to the page's
           other gradient-stroke icons (section headers, topic header). */
        .nl-dark .nl-topic-icon svg,
        .nl-dark .nl-static-beam {
          filter: brightness(1.35) drop-shadow(0 0 2px rgba(255, 255, 255, 0.35));
        }
        .nl-dark .nl-topic-card:hover .nl-topic-icon svg {
          filter: brightness(1.45) drop-shadow(0 0 5px rgba(255, 255, 255, 0.45));
        }
      `}</style>

      <div className="flex-1 min-h-0 overflow-y-auto pt-7" style={{ paddingBottom: 48 }}>

        {/* Hero + action strip, one shared aurora background.
            Action strip sits at the top of the aurora panel (Submit /
            Schedule on the left, Your tickets on the right); the hero
            title + search sit below. Gemini-style radial wash: razz
            denser at the center, fading to the pale aurora at the
            edges. The aurora video stays on top for subtle motion. */}
        <div className="mb-10 rounded-[28px] relative"
          onClick={e => e.stopPropagation()}
          style={{ background: "#faf7fe", border: "none" }}>

          {/* Aurora layer — looping webm, clipped to rounded corners so
              it doesn't swallow the search typeahead below. */}
          <div aria-hidden className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
            <video
              src="/norbielink-aurora.webm"
              autoPlay muted loop playsInline
              className="absolute inset-0 w-full h-full"
              style={{ objectFit: "cover" }}
            />
          </div>

          {/* Action strip — glass pills (iOS-style) over the aurora.
              Light mode: opaque-ish white + dark text (original look).
              Dark mode: low-opacity white + pure white text so the razz
              overlay reads through cleanly. */}
          <div className="relative px-6 pt-5 pb-3 flex items-center gap-2 flex-wrap"
            onClick={e => e.stopPropagation()}>
            <button type="button"
              onClick={e => { e.stopPropagation(); openTicket(); }}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold cursor-pointer outline-none focus:outline-none transition-[box-shadow,border-color,color,background]"
              style={{
                background: "rgba(255,255,255,0.55)",
                backdropFilter: "blur(14px) saturate(140%)",
                WebkitBackdropFilter: "blur(14px) saturate(140%)",
                border: "1px solid rgba(255,255,255,0.65)",
                color: "#1F2937",
                padding: "7px 14px",
                borderRadius: 12,
                boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = RAZZ;
                e.currentTarget.style.color = RAZZ;
                e.currentTarget.style.background = "rgba(255,255,255,0.75)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.65)";
                e.currentTarget.style.color = "#1F2937";
                e.currentTarget.style.background = "rgba(255,255,255,0.55)";
              }}>
              <FileText className="w-3.5 h-3.5" strokeWidth={2.2} />
              Submit a ticket
            </button>
            <button type="button"
              onClick={e => { e.stopPropagation(); openScheduleFor(); }}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white cursor-pointer outline-none focus:outline-none transition-[filter]"
              style={{ background: RAZZ_GRAD, border: "none", padding: "7px 14px", borderRadius: 12, boxShadow: "0 3px 10px rgba(166,20,195,0.22)" }}
              onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.06)")}
              onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
              <CalendarDays className="w-3.5 h-3.5" strokeWidth={2.2} />
              Schedule a call
            </button>
            <div className="ml-auto">
              <button type="button"
                onClick={e => {
                  e.stopPropagation();
                  setTicketsSelectedId(MOCK_TICKETS[0]?.id ?? null);
                  setTicketsOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold cursor-pointer outline-none focus:outline-none transition-[box-shadow,border-color,color,background]"
                style={{
                  background: "rgba(255,255,255,0.55)",
                  backdropFilter: "blur(14px) saturate(140%)",
                  WebkitBackdropFilter: "blur(14px) saturate(140%)",
                  border: "1px solid rgba(255,255,255,0.65)",
                  color: "#1F2937",
                  padding: "7px 12px",
                  borderRadius: 12,
                  boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = RAZZ;
                  e.currentTarget.style.color = RAZZ;
                  e.currentTarget.style.background = "rgba(255,255,255,0.75)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = "rgba(255,255,255,0.65)";
                  e.currentTarget.style.color = "#1F2937";
                  e.currentTarget.style.background = "rgba(255,255,255,0.55)";
                }}>
                <Inbox className="w-3.5 h-3.5" strokeWidth={2.2} />
                Your tickets
                <span className="text-[10.5px] font-bold px-1.5 py-[1px] rounded-full"
                  style={{ background: RAZZ_SOFT, color: RAZZ }}>{MOCK_TICKETS.length}</span>
              </button>
            </div>
          </div>

          <div className="relative text-center px-6 pt-8 pb-14">
          {/* Hero bg is the same pale aurora in both themes, so text
              stays dark across light + dark modes. */}
          <h1 className="text-[26px] sm:text-[30px] font-bold leading-[1.1] tracking-tight"
            style={{ color: "#1F2937" }}>
            How can we help?
          </h1>
          <p className="text-[13.5px] sm:text-[14px] mt-2 mb-5"
            style={{ color: "#4B5563" }}>
            Stuck on something or getting started? Our team is here to help.
          </p>
          <div className="nl-search-beam relative w-full max-w-[520px] mx-auto" onClick={e => e.stopPropagation()}>
              <Search className="w-[18px] h-[18px] absolute left-5 top-1/2 -translate-y-1/2 z-10 pointer-events-none"
                style={{ color: "#6B7280" }} strokeWidth={2.2} />
              <input
                type="search"
                placeholder="Search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                className="nl-search-beam-input w-full outline-none focus:outline-none font-medium relative z-[1]"
                style={{
                  fontFamily: FONT,
                  background: "rgba(255,255,255,0.6)",
                  backdropFilter: "blur(14px) saturate(140%)",
                  WebkitBackdropFilter: "blur(14px) saturate(140%)",
                  border: "none",
                  color: "#1F2937",
                  padding: "14px 20px 14px 48px",
                  borderRadius: 14,
                  fontSize: 14,
                  display: "block",
                  width: "100%",
                }}
              />

              {/* Typeahead panel — topics first, then FAQs, then guides. Empty
                  state falls back to all six topics so the user still has a
                  path forward when nothing matched. */}
              {showSearchPanel && (
                <div
                  className="absolute left-0 right-0 text-left overflow-hidden z-20"
                  style={{
                    top: "calc(100% + 8px)",
                    background: c.cardBg,
                    border: `1px solid ${c.border}`,
                    borderRadius: 16,
                    boxShadow: isDark ? "0 10px 30px rgba(0,0,0,0.4)" : "0 12px 32px rgba(15,23,42,0.12)",
                    maxHeight: 440,
                    overflowY: "auto",
                  }}>

                  {hasAnyMatch ? (
                    <>
                      {topicMatches.length > 0 && (
                        <div>
                          <div className="px-4 pt-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                            style={{ color: c.muted }}>Topics</div>
                          {topicMatches.map(t => {
                            const Icon = t.Icon;
                            return (
                              <button
                                key={t.title}
                                type="button"
                                onMouseDown={e => e.preventDefault()}
                                onClick={() => openSearchResult(t.title)}
                                className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                                style={{ background: "transparent" }}
                                onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                                <div className="rounded-md flex items-center justify-center flex-shrink-0"
                                  style={{ width: 28, height: 28, background: RAZZ_SOFT }}>
                                  <Icon className="w-[14px] h-[14px]" style={{ color: RAZZ }} strokeWidth={2} />
                                </div>
                                <div className="min-w-0 flex-1 text-left">
                                  <div className="text-[13px] font-semibold truncate" style={{ color: c.text }}>{t.title}</div>
                                  <div className="text-[11.5px] truncate" style={{ color: c.muted }}>{t.blurb}</div>
                                </div>
                                <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" style={{ color: c.muted }} strokeWidth={2} />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {faqMatches.length > 0 && (
                        <div style={{ borderTop: topicMatches.length > 0 ? `1px solid ${c.border}` : "none" }}>
                          <div className="px-4 pt-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                            style={{ color: c.muted }}>Questions</div>
                          {faqMatches.map(({ faq, idx }) => {
                            const owner = faqToTopic[idx];
                            return (
                              <button
                                key={idx}
                                type="button"
                                onMouseDown={e => e.preventDefault()}
                                onClick={() => owner && openSearchResult(owner, { faqIdx: idx })}
                                disabled={!owner}
                                className="w-full flex items-start gap-3 px-4 py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                                style={{ background: "transparent", opacity: owner ? 1 : 0.6 }}
                                onMouseEnter={e => owner && (e.currentTarget.style.background = c.hoverBg)}
                                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                                <HelpCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: c.muted }} strokeWidth={2} />
                                <div className="min-w-0 flex-1 text-left">
                                  <div className="text-[13px] font-medium" style={{ color: c.text }}>{faq.q}</div>
                                  {owner && <div className="text-[11px] font-semibold mt-0.5" style={{ color: RAZZ }}>{owner}</div>}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {guideMatches.length > 0 && (
                        <div style={{ borderTop: (topicMatches.length + faqMatches.length) > 0 ? `1px solid ${c.border}` : "none" }}>
                          <div className="px-4 pt-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                            style={{ color: c.muted }}>User guides</div>
                          {guideMatches.map(({ topicTitle, guide }) => (
                            <button
                              key={`${topicTitle}-${guide.title}`}
                              type="button"
                              onMouseDown={e => e.preventDefault()}
                              onClick={() => openSearchResult(topicTitle, { guideTitle: guide.title })}
                              className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                              style={{ background: "transparent" }}
                              onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              <FileText className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} strokeWidth={2} />
                              <div className="min-w-0 flex-1 text-left">
                                <div className="text-[13px] font-medium truncate" style={{ color: c.text }}>{guide.title}</div>
                                <div className="text-[11px] mt-0.5" style={{ color: RAZZ }}>{topicTitle} · {guide.mins} min read</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <div className="px-4 pt-3 pb-2 text-[12.5px]" style={{ color: c.muted }}>
                        No match for <span className="font-semibold" style={{ color: c.text }}>&ldquo;{searchQuery}&rdquo;</span>. Try a topic:
                      </div>
                      {HELP_TOPICS.map(t => {
                        const Icon = t.Icon;
                        return (
                          <button
                            key={t.title}
                            type="button"
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => openSearchResult(t.title)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                            style={{ background: "transparent" }}
                            onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                            <div className="rounded-md flex items-center justify-center flex-shrink-0"
                              style={{ width: 24, height: 24, background: RAZZ_SOFT }}>
                              <Icon className="w-[13px] h-[13px]" style={{ color: RAZZ }} strokeWidth={2} />
                            </div>
                            <span className="text-[13px] font-medium text-left" style={{ color: c.text }}>{t.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Persistent escape hatch — shown whether or not we have
                      matches, so the user always sees a human-support path. */}
                  <button
                    type="button"
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => { setSearchFocused(false); setSearchQuery(""); openTicket(); }}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors outline-none focus:outline-none"
                    style={{ borderTop: `1px solid ${c.border}`, background: c.subtleBg }}
                    onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                    onMouseLeave={e => (e.currentTarget.style.background = c.subtleBg)}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 flex-shrink-0" style={{ color: RAZZ }} strokeWidth={2.2} />
                      <div className="min-w-0 text-left">
                        <div className="text-[12.5px] font-semibold" style={{ color: c.text }}>
                          {hasAnyMatch ? "Didn't find what you needed?" : "Still stuck?"}
                        </div>
                        <div className="text-[11px]" style={{ color: c.muted }}>Submit a ticket and we&rsquo;ll get back within one business day.</div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: RAZZ }} strokeWidth={2} />
                  </button>
                </div>
              )}
            </div>

            {/* Popular chips — centered under search. The hero wash is
                enough signal that this is the help surface, so the chips
                stand on their own without a prefix label. */}
            <div className="mt-5 flex items-center justify-center gap-2 flex-wrap">
              {["Issue a COI", "Request loss runs", "Check appetite", "Change payment method"].map(term => (
                <button key={term} type="button"
                  onClick={() => { setSearchQuery(term); setSearchFocused(false); setSearchPage(0); }}
                  className="text-[11.5px] font-medium px-3 py-1.5 rounded-full cursor-pointer outline-none focus:outline-none transition-[background,border-color,color]"
                  style={{
                    fontFamily: FONT,
                    background: "rgba(255,255,255,0.55)",
                    backdropFilter: "blur(14px) saturate(140%)",
                    WebkitBackdropFilter: "blur(14px) saturate(140%)",
                    border: "1px solid rgba(255,255,255,0.65)",
                    color: "#1F2937",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = RAZZ;
                    e.currentTarget.style.color = RAZZ;
                    e.currentTarget.style.background = "rgba(255,255,255,0.75)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = "rgba(255,255,255,0.65)";
                    e.currentTarget.style.color = "#1F2937";
                    e.currentTarget.style.background = "rgba(255,255,255,0.55)";
                  }}>
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>


        {/* Search-results view — replaces the normal two-column home grid
            while there's a query. Clearing the search returns to the home. */}
        {inSearchMode && (
          <div className="rounded-2xl overflow-hidden mb-5"
            style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: isDark ? "none" : "0 1px 3px rgba(15,23,42,0.04)" }}
            onClick={e => e.stopPropagation()}>

            {/* Header — count + clear */}
            <div className="px-6 py-4 flex items-center justify-between gap-3"
              style={{ borderBottom: `1px solid ${c.border}` }}>
              <div className="flex items-center gap-2 min-w-0">
                <Search className="w-4 h-4 flex-shrink-0" style={{ color: RAZZ }} strokeWidth={2.2} />
                <h2 className="text-[15px] font-semibold truncate" style={{ color: c.text }}>
                  Results for &ldquo;{searchQuery}&rdquo;
                </h2>
                <span className="text-[11.5px] px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ background: RAZZ_SOFT, color: RAZZ, fontWeight: 600 }}>
                  {topicMatches.length + allGuideMatches.length + allFaqMatches.length}
                </span>
              </div>
              <button type="button" onClick={clearSearch}
                className="text-[12px] font-semibold cursor-pointer outline-none focus:outline-none inline-flex items-center gap-1 transition-colors"
                style={{ color: c.text, background: "transparent", border: `1px solid ${c.border}`, padding: "6px 12px", borderRadius: 999 }}
                onMouseEnter={e => { e.currentTarget.style.background = c.hoverBg; e.currentTarget.style.borderColor = isDark ? "rgba(255,255,255,0.22)" : "#D1D5DB"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = c.border; }}>
                <X className="w-3.5 h-3.5" strokeWidth={2.2} />
                Clear
              </button>
            </div>

            {!hasAnyPageMatch && (
              <div className="px-6 py-10 text-center">
                <div className="text-[14px] font-semibold mb-1" style={{ color: c.text }}>
                  No results for &ldquo;{searchQuery}&rdquo;
                </div>
                <div className="text-[12.5px] mb-4" style={{ color: c.muted }}>
                  Try a shorter query, or submit a ticket and we&rsquo;ll answer directly.
                </div>
                <button type="button" onClick={() => { clearSearch(); openTicket(); }}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-white cursor-pointer outline-none focus:outline-none"
                  style={{ background: RAZZ_GRAD, padding: "9px 16px", borderRadius: 10, border: "none" }}>
                  <FileText className="w-4 h-4" strokeWidth={2.2} />
                  Submit a ticket
                </button>
              </div>
            )}

            {/* Topic matches */}
            {topicMatches.length > 0 && (
              <div className="px-6 py-5" style={{ borderBottom: `1px solid ${c.border}` }}>
                <div className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: c.muted }}>
                  Topics · {topicMatches.length}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topicMatches.map(t => {
                    const Icon = t.Icon;
                    return (
                      <button
                        key={t.title}
                        type="button"
                        onClick={() => { clearSearch(); openTopic(t.title); }}
                        className="text-left rounded-xl p-4 flex items-start gap-3 cursor-pointer transition-colors outline-none focus:outline-none"
                        style={{ background: c.cardBg, border: `1px solid ${c.border}` }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = RAZZ; if (isDark) e.currentTarget.style.background = c.hoverBg; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.background = c.cardBg; }}>
                        <div className="rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ width: 36, height: 36, background: RAZZ_SOFT }}>
                          <Icon className="w-[18px] h-[18px]" style={{ color: RAZZ }} strokeWidth={2} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold leading-tight" style={{ color: c.text }}>{t.title}</div>
                          <div className="text-[11.5px] mt-1 leading-snug" style={{ color: c.muted }}>{t.blurb}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Guide matches */}
            {allGuideMatches.length > 0 && (
              <div className="px-6 py-5" style={{ borderBottom: `1px solid ${c.border}` }}>
                <div className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: c.muted }}>
                  User guides · {allGuideMatches.length}
                </div>
                <div className="flex flex-col gap-2">
                  {allGuideMatches.map(({ topicTitle, guide }) => (
                    <a
                      key={`${topicTitle}-${guide.title}`}
                      href={guide.href || `/guides/${guideSlug(guide.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors outline-none focus:outline-none no-underline"
                      style={{ background: "transparent", border: `1px solid ${c.border}`, color: "inherit" }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = RAZZ; e.currentTarget.style.background = c.hoverBg; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.background = "transparent"; }}>
                      <FileText className="w-4 h-4 flex-shrink-0" style={{ color: RAZZ }} strokeWidth={2} />
                      <div className="min-w-0 flex-1 text-left">
                        <div className="text-[13px] font-semibold truncate" style={{ color: c.text }}>{guide.title}</div>
                        <div className="text-[11.5px] mt-0.5" style={{ color: c.muted }}>{topicTitle} &middot; {guide.mins} min read &middot; opens in a new tab</div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} strokeWidth={2} />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* FAQ matches — paginated 5/page */}
            {allFaqMatches.length > 0 && (
              <div className="px-6 py-5">
                <div className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: c.muted }}>
                  Questions · {allFaqMatches.length}
                </div>
                <div className="flex flex-col gap-2">
                  {allFaqMatches.map(({ faq, idx }) => {
                    const expanded = resultsFaqExpanded === idx;
                    const owner = faqToTopic[idx];
                    return (
                      <div key={idx} className="rounded-lg overflow-hidden"
                        style={{ border: `1px solid ${c.border}` }}>
                        <button type="button"
                          onClick={() => setResultsFaqExpanded(expanded ? null : idx)}
                          className="w-full flex items-center justify-between gap-3 p-3 text-left cursor-pointer transition-colors outline-none focus:outline-none"
                          style={{ background: "transparent" }}
                          onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium" style={{ color: c.text }}>{faq.q}</div>
                            {owner && <div className="text-[11px] font-semibold mt-0.5" style={{ color: RAZZ }}>{owner}</div>}
                          </div>
                          {expanded
                            ? <ChevronUp className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} />
                            : <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: c.muted }} />}
                        </button>
                        {expanded && (
                          <div className="px-3 pb-3 text-[13px]" style={{ color: c.text, lineHeight: 1.5 }}>
                            {faq.a}
                            {owner && (
                              <button type="button"
                                onClick={() => { clearSearch(); openSearchResult(owner, { faqIdx: idx }); }}
                                className="mt-3 text-[12px] font-semibold flex items-center gap-1 cursor-pointer outline-none focus:outline-none"
                                style={{ color: RAZZ, background: "transparent", border: "none", padding: 0 }}>
                                Open in {owner} <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>
            )}
          </div>
        )}

        {/* Quickfind answers — full-width 4-col grid of icon tiles, like the
            Untitled UI reference. No wrapping card, just a page section with
            the heading above and tiles beneath. */}
        {!inSearchMode && (
        <>
        <div className="mb-10" onClick={e => e.stopPropagation()}>
          <div className="flex items-end justify-between mb-5 gap-3">
            <div>
              <h2 className="text-[22px] font-bold" style={{ color: c.text }}>Quickfind answers</h2>
              <p className="text-[13px] mt-1" style={{ color: c.muted }}>Pick a topic to see guides, videos, and common questions.</p>
            </div>
            <div className="flex items-center gap-3">
              {helpToast && (
                <span className="text-[12px] font-medium" style={{ color: RAZZ }}>{helpToast}</span>
              )}
              {HELP_TOPICS.length > HOME_TOPIC_LIMIT && (
                <button type="button" onClick={openTopicCenter}
                  className="text-[12.5px] font-semibold cursor-pointer outline-none focus:outline-none whitespace-nowrap"
                  style={{ color: RAZZ, background: "transparent", border: "none" }}>
                  View more &rarr;
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {HELP_TOPICS.slice(0, HOME_TOPIC_LIMIT).map(({ title, blurb, Icon }) => (
              <button
                key={title}
                type="button"
                onClick={() => openTopic(title)}
                className="nl-topic-card text-center rounded-2xl p-5 flex flex-col items-center gap-2.5 cursor-pointer transition-all outline-none focus:outline-none"
                style={{
                  background: c.cardBg,
                  border: `1px solid ${c.border}`,
                  boxShadow: isDark ? "none" : "0 1px 2px rgba(15,23,42,0.03)",
                }}
                onMouseEnter={e => {
                  if (isDark) {
                    // Three-layer background-clip trick:
                    //   Layer 1 (top):    razz wash 8%→1% alpha  (padding-box)
                    //   Layer 2 (middle): solid cardBg           (padding-box) — blocks the
                    //                     opaque border gradient from bleeding into the fill
                    //   Layer 3 (bottom): razz→blue gradient     (border-box) — visible only
                    //                     in the 1.2 px border ring
                    e.currentTarget.style.border = "1.2px solid transparent";
                    e.currentTarget.style.backgroundImage = `linear-gradient(to top, rgba(166,20,195,0.18) 0%, rgba(166,20,195,0.03) 100%), linear-gradient(${c.cardBg}, ${c.cardBg}), linear-gradient(to top, #A614C3 0%, #5C2ED4 100%)`;
                    e.currentTarget.style.backgroundOrigin = "border-box";
                    e.currentTarget.style.backgroundClip = "padding-box, padding-box, border-box";
                    e.currentTarget.style.boxShadow = "0 0 0 1px rgba(166,20,195,0.4), 0 0 34px rgba(166,20,195,0.45)";
                  } else {
                    e.currentTarget.style.borderColor = RAZZ;
                    e.currentTarget.style.boxShadow = "0 6px 20px rgba(166,20,195,0.14)";
                  }
                  e.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={e => {
                  if (isDark) {
                    e.currentTarget.style.border = `1px solid ${c.border}`;
                    e.currentTarget.style.backgroundImage = "none";
                    e.currentTarget.style.backgroundClip = "border-box";
                    e.currentTarget.style.backgroundColor = c.cardBg;
                    e.currentTarget.style.boxShadow = "none";
                  } else {
                    e.currentTarget.style.borderColor = c.border;
                    e.currentTarget.style.boxShadow = "0 1px 2px rgba(15,23,42,0.03)";
                  }
                  e.currentTarget.style.transform = "translateY(0)";
                }}>
                <div className="nl-topic-icon rounded-lg flex items-center justify-center"
                  style={{
                    width: 40,
                    height: 40,
                    background: isDark ? "rgba(255,255,255,0.05)" : "#ffffff",
                    border: `1px solid ${c.border}`,
                    boxShadow: isDark ? "none" : "0 1px 2px rgba(15,23,42,0.04)",
                  }}>
                  <Icon className="w-[18px] h-[18px]" style={{ color: c.text }} strokeWidth={1.8} />
                </div>
                <div className="text-[13.5px] font-semibold" style={{ color: c.text }}>{title}</div>
                <div className="text-[11.5px] leading-snug" style={{ color: c.muted }}>{blurb}</div>
              </button>
            ))}
          </div>
        </div>

        </>
        )}
      </div>

      {/* Your-tickets modal — two-pane. Left: ticket list. Right: selected
          ticket's detail. Default-selects the first ticket on open so the
          right pane is never empty. */}
      {ticketsOpen && (() => {
        // Filter ticket list by search query (id / subject / assignee name)
        // and by the time filter chip; selection falls back to the first
        // visible ticket when the current selection filters out.
        const q = ticketsSearch.trim().toLowerCase();
        const filteredTickets = MOCK_TICKETS.filter(t => {
          if (ticketsRange != null && t.updatedDays > ticketsRange) return false;
          if (!q) return true;
          return (
            t.id.toLowerCase().includes(q) ||
            t.subject.toLowerCase().includes(q) ||
            t.assignee.name.toLowerCase().includes(q)
          );
        });
        const selected =
          filteredTickets.find(t => t.id === ticketsSelectedId) ??
          filteredTickets[0] ??
          MOCK_TICKETS.find(t => t.id === ticketsSelectedId) ??
          MOCK_TICKETS[0];
        // In dark mode a few 'metadata' surfaces in this modal flip to
        // teal so the content reads brighter on the near-black panel:
        // the inbox icon, the ticket id numbers, the count pills, the
        // active time-range chip. Everything brand-leaning (avatar,
        // email link, attachment paperclip) stays razz so the modal
        // still feels like Norbielink. Light mode stays razz across
        // the board.
        const accent = isDark ? TEAL : RAZZ;
        const accentSoft = isDark ? TEAL_SOFT : RAZZ_SOFT;
        const rangeChips: { label: string; days: number | null }[] = [
          { label: "All",  days: null },
          { label: "7d",   days: 7 },
          { label: "30d",  days: 30 },
          { label: "90d",  days: 90 },
        ];
        const isTicketsEmpty = ticketsPreviewEmpty || MOCK_TICKETS.length === 0;
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-6"
            onClick={() => setTicketsOpen(false)}>
            <div className="absolute inset-0" style={{ background: "rgba(10,12,28,0.4)", backdropFilter: "blur(2px)" }} />
            <div className="relative flex overflow-hidden"
              style={{
                width: "min(960px, 100%)",
                height: "min(600px, 100%)",
                background: c.cardBg,
                border: `1px solid ${c.border}`,
                borderRadius: 20,
                boxShadow: "0 24px 60px rgba(10,12,28,0.28)",
              }}
              onClick={e => e.stopPropagation()}>

              {/* Left pane — ticket list. No status pills here (the right
                  pane already shows status), and no 3-px active rail — the
                  bg swap alone marks the active row, cleaner this way. */}
              <div className="flex flex-col flex-shrink-0"
                style={{ width: 300, borderRight: `1px solid ${c.border}`, background: c.hoverBg }}>
                <div className="px-5 pt-4 pb-3 flex items-center gap-2 flex-shrink-0">
                  <Inbox className="w-4 h-4" style={{ color: accent }} />
                  <h3 className="text-[14px] font-semibold" style={{ color: c.text }}>Your tickets</h3>
                  {/* Demo-only toggle so you can preview the empty state in
                      this design mock without blanking MOCK_TICKETS. */}
                  <button type="button"
                    onClick={() => setTicketsPreviewEmpty(v => !v)}
                    className="ml-auto text-[9.5px] font-medium uppercase tracking-wider cursor-pointer outline-none focus:outline-none"
                    style={{ color: c.muted, background: "transparent", border: "none", padding: 0, letterSpacing: "0.08em" }}
                    title="Toggle empty-state preview">
                    {isTicketsEmpty ? "demo · empty" : "demo · full"}
                  </button>
                </div>

                {isTicketsEmpty ? (
                  // Empty state — no search, no range chips, no list. Just a
                  // soft message so the panel doesn't look broken.
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-6"
                    style={{ borderTop: `1px solid ${c.border}` }}>
                    <div className="rounded-full flex items-center justify-center mb-3"
                      style={{ width: 44, height: 44, background: accentSoft, color: accent }}>
                      <Inbox className="w-5 h-5" />
                    </div>
                    <div className="text-[13px] font-semibold mb-1" style={{ color: c.text }}>
                      You haven&rsquo;t submitted any ticket
                    </div>
                    <div className="text-[11.5px]" style={{ color: c.muted, lineHeight: 1.5 }}>
                      New tickets you send will show up here.
                    </div>
                  </div>
                ) : (
                <>
                {/* Search + time range filter — so this stays usable once the
                    agent has more than a handful of tickets. */}
                <div className="px-4 pb-3 flex flex-col gap-2 flex-shrink-0"
                  style={{ borderBottom: `1px solid ${c.border}` }}>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: c.muted }} strokeWidth={2.2} />
                    <input
                      type="search"
                      value={ticketsSearch}
                      onChange={e => setTicketsSearch(e.target.value)}
                      placeholder="Search tickets"
                      className="w-full outline-none focus:outline-none text-[12px]"
                      style={{
                        fontFamily: FONT,
                        background: c.cardBg,
                        border: `1px solid ${c.border}`,
                        color: c.text,
                        padding: "6px 10px 6px 28px",
                        borderRadius: 8,
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {rangeChips.map(chip => {
                      const on = ticketsRange === chip.days;
                      return (
                        <button key={chip.label} type="button"
                          onClick={() => setTicketsRange(chip.days)}
                          className="text-[10.5px] font-medium cursor-pointer outline-none focus:outline-none transition-colors"
                          style={{
                            fontFamily: FONT,
                            background: on ? accentSoft : "transparent",
                            color: on ? accent : c.muted,
                            border: `1px solid ${on ? accent : c.border}`,
                            padding: "3px 10px",
                            borderRadius: 999,
                          }}>
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {filteredTickets.length === 0 && (
                    <div className="px-5 py-8 text-center text-[11.5px]" style={{ color: c.muted }}>
                      No tickets match that filter.
                    </div>
                  )}
                  {filteredTickets.map(t => {
                    const active = selected?.id === t.id;
                    return (
                      <button key={t.id}
                        onClick={() => setTicketsSelectedId(t.id)}
                        className="w-full text-left cursor-pointer transition-colors outline-none focus:outline-none"
                        style={{
                          borderTop: `1px solid ${c.border}`,
                          background: active ? c.cardBg : "transparent",
                          padding: "12px 16px",
                        }}
                        onMouseEnter={e => { if (!active) e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.03)" : "#F3F4F6"; }}
                        onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}>
                        <div className="mb-1">
                          <span className="text-[11px] font-semibold" style={{ color: accent }}>{t.id}</span>
                        </div>
                        <div className="text-[12.5px] font-medium leading-snug" style={{ color: c.text }}>{t.subject}</div>
                        <div className="text-[10.5px] mt-1" style={{ color: c.muted }}>{t.assignee.name} · {t.updated}</div>
                      </button>
                    );
                  })}
                </div>
                </>
                )}
              </div>

              {/* Right pane — empty-state CTA or selected ticket detail. */}
              <div className="flex-1 flex flex-col min-w-0">
                {isTicketsEmpty ? (
                  <>
                    <div className="px-6 pt-5 pb-4 flex items-start justify-end flex-shrink-0">
                      <button type="button" onClick={() => setTicketsOpen(false)} aria-label="Close"
                        className="p-1 rounded-md cursor-pointer outline-none focus:outline-none flex-shrink-0"
                        style={{ background: "transparent", border: "none", color: c.muted }}>
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-10 pb-10">
                      {/* No duplicate icon here — the left pane already
                          carries the inbox; this side is just copy + CTAs. */}
                      <div className="text-[18px] font-bold mb-2" style={{ color: c.text }}>
                        Can&rsquo;t find what you&rsquo;re looking for?
                      </div>
                      <div className="text-[13px] mb-6 max-w-[340px]" style={{ color: c.muted, lineHeight: 1.6 }}>
                        Submit a ticket or schedule a call — our team will take it from here.
                      </div>
                      <div className="flex items-center gap-2 flex-wrap justify-center">
                        <button type="button"
                          onClick={() => { setTicketsOpen(false); openTicket(); }}
                          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white cursor-pointer outline-none focus:outline-none transition-[filter]"
                          style={{ background: RAZZ_GRAD, border: "none", padding: "9px 18px", borderRadius: 999, boxShadow: "0 3px 10px rgba(166,20,195,0.25)" }}
                          onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.06)")}
                          onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                          <FileText className="w-3.5 h-3.5" strokeWidth={2.2} />
                          Submit a ticket
                        </button>
                        <button type="button"
                          onClick={() => { setTicketsOpen(false); openScheduleFor(); }}
                          className="inline-flex items-center gap-1.5 text-[13px] font-semibold cursor-pointer outline-none focus:outline-none transition-colors"
                          style={{ background: c.cardBg, border: `1px solid ${c.border}`, color: c.text, padding: "9px 18px", borderRadius: 999 }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = RAZZ; e.currentTarget.style.color = RAZZ; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = c.border; e.currentTarget.style.color = c.text; }}>
                          <CalendarDays className="w-3.5 h-3.5" strokeWidth={2.2} />
                          Schedule a call
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                <>
                <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3 flex-shrink-0"
                  style={{ borderBottom: `1px solid ${c.border}` }}>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold mb-1" style={{ color: accent }}>{selected?.id}</div>
                    <h3 className="text-[15px] font-semibold leading-tight" style={{ color: c.text }}>{selected?.subject}</h3>
                    <div className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>
                      {selected?.openedAt} · {selected?.department}
                    </div>
                  </div>
                  <button type="button" onClick={() => setTicketsOpen(false)} aria-label="Close"
                    className="p-1 rounded-md cursor-pointer outline-none focus:outline-none flex-shrink-0"
                    style={{ background: "transparent", border: "none", color: c.muted }}>
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="px-6 py-5 flex-1 overflow-y-auto">
                  {selected && (
                    <>
                      {/* nextStep pill removed — the assignee card below now
                          carries the status chip, so we don't duplicate it. */}

                      <div className="rounded-lg p-3 mb-4 flex items-center gap-3"
                        style={{ background: c.subtleBg, border: `1px solid ${c.border}` }}>
                        {/* Avatar + email link keep the razz brand accent in both
                            themes; teal is reserved for the modal's 'metadata'
                            affordances (ticket id, inbox icon, time-range chip). */}
                        <div className="rounded-full flex items-center justify-center flex-shrink-0 text-[12px] font-bold"
                          style={{ width: 36, height: 36, background: RAZZ_SOFT, color: RAZZ }}>
                          {selected.assignee.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold" style={{ color: c.text }}>{selected.assignee.name}</div>
                          <div className="text-[11.5px]" style={{ color: c.muted }}>
                            {selected.assignee.team} ·{" "}
                            <a href={`mailto:${selected.assignee.email}`} className="font-medium" style={{ color: RAZZ }}>
                              {selected.assignee.email}
                            </a>
                          </div>
                        </div>
                        {/* Status pill lives on the assignee card so the viewer
                            sees "who" and "what state" together. */}
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium px-2 py-[3px] rounded-md whitespace-nowrap flex-shrink-0"
                          style={{ fontFamily: FONT, background: c.cardBg, color: c.text, border: `1px solid ${c.border}` }}>
                          <span className="w-1.5 h-1.5 rounded-full"
                            style={{ background: STATUS_COLORS[selected.status] }} />
                          {selected.status}
                        </span>
                      </div>

                      <div className="mb-4">
                        <div className="text-[10.5px] font-semibold uppercase mb-2" style={{ color: c.muted, letterSpacing: "0.04em" }}>What you submitted</div>
                        <div className="rounded-lg p-3" style={{ background: c.subtleBg, border: `1px solid ${c.border}` }}>
                          {(selected.submission.policyNum || selected.submission.clientName) && (
                            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mb-3">
                              {selected.submission.policyNum && (
                                <div>
                                  <div className="text-[10px] font-semibold uppercase mb-0.5" style={{ color: c.muted, letterSpacing: "0.04em" }}>Policy / Quote #</div>
                                  <div className="text-[12px]" style={{ color: c.text }}>{selected.submission.policyNum}</div>
                                </div>
                              )}
                              {selected.submission.clientName && (
                                <div>
                                  <div className="text-[10px] font-semibold uppercase mb-0.5" style={{ color: c.muted, letterSpacing: "0.04em" }}>Client</div>
                                  <div className="text-[12px]" style={{ color: c.text }}>{selected.submission.clientName}</div>
                                </div>
                              )}
                            </div>
                          )}
                          <div>
                            <div className="text-[10px] font-semibold uppercase mb-1" style={{ color: c.muted, letterSpacing: "0.04em" }}>Message</div>
                            <div className="text-[12.5px]" style={{ color: c.text, lineHeight: 1.6 }}>{selected.submission.message}</div>
                          </div>
                          {selected.submission.attachments.length > 0 && (
                            <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${c.border}` }}>
                              <div className="text-[10px] font-semibold uppercase mb-2" style={{ color: c.muted, letterSpacing: "0.04em" }}>Attached</div>
                              <div className="flex flex-wrap gap-2">
                                {selected.submission.attachments.map((att, i) => (
                                  <a key={i} href="#" onClick={e => e.preventDefault()}
                                    className="inline-flex items-center gap-2 text-[11.5px] rounded-md px-2.5 py-1.5 cursor-pointer transition-colors"
                                    style={{ color: c.text, background: c.cardBg, border: `1px solid ${c.border}`, textDecoration: "none" }}
                                    onMouseEnter={e => (e.currentTarget.style.borderColor = RAZZ)}
                                    onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                                    <Paperclip className="w-3 h-3" style={{ color: RAZZ }} />
                                    <span className="font-medium">{att.name}</span>
                                    <span style={{ color: c.muted }}>· {att.size}</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Ticket detail drawer — slides in from the right, shows the full
          submission + assignee + next step. Click backdrop or × to close. */}
      {(() => {
        const activeTicket = MOCK_TICKETS.find(t => t.id === expandedTicket);
        if (!activeTicket) return null;
        const t = activeTicket;
        return (
          <div className="fixed inset-0 z-[70] flex justify-end" onClick={() => setExpandedTicket(null)}>
            <div className="absolute inset-0" style={{ background: "rgba(10,12,28,0.35)", backdropFilter: "blur(1px)" }} />
            <div className="relative h-full w-full max-w-[520px] flex flex-col"
              style={{ background: c.cardBg, borderLeft: `1px solid ${c.border}`, boxShadow: "-10px 0 30px rgba(10,12,28,0.15)" }}
              onClick={e => e.stopPropagation()}>
              {/* Header */}
              <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3 flex-shrink-0"
                style={{ borderBottom: `1px solid ${c.border}` }}>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold mb-1" style={{ color: RAZZ }}>{t.id}</div>
                  <h3 className="text-[15px] font-semibold leading-tight" style={{ color: c.text }}>{t.subject}</h3>
                  <div className="text-[11.5px] mt-1.5" style={{ color: c.muted }}>
                    {t.openedAt} · {t.department}
                  </div>
                </div>
                <button type="button" onClick={() => setExpandedTicket(null)} aria-label="Close"
                  className="p-1 rounded-md cursor-pointer outline-none focus:outline-none flex-shrink-0"
                  style={{ background: "transparent", border: "none", color: c.muted }}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable body */}
              <div className="px-6 py-5 flex-1 overflow-y-auto" style={{ background: c.hoverBg }}>
                {/* Status pill */}
                <div className="mb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium px-2.5 py-1 rounded-md whitespace-nowrap"
                    style={{ background: c.cardBg, color: c.text, border: `1px solid ${c.border}` }}>
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: STATUS_COLORS[t.status] }} />
                    {t.nextStep}
                  </span>
                </div>

                {/* Assignee */}
                <div className="rounded-lg p-3 mb-4 flex items-center gap-3"
                  style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
                  <div className="rounded-full flex items-center justify-center flex-shrink-0 text-[12px] font-bold"
                    style={{ width: 36, height: 36, background: RAZZ_SOFT, color: RAZZ }}>
                    {t.assignee.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold" style={{ color: c.text }}>{t.assignee.name}</div>
                    <div className="text-[11.5px]" style={{ color: c.muted }}>
                      {t.assignee.team} ·{" "}
                      <a href={`mailto:${t.assignee.email}`} className="font-medium" style={{ color: RAZZ }}>
                        {t.assignee.email}
                      </a>
                    </div>
                  </div>
                </div>

                {/* What you submitted */}
                <div className="mb-4">
                  <div className="text-[10.5px] font-semibold uppercase mb-2" style={{ color: c.muted, letterSpacing: "0.04em" }}>
                    What you submitted
                  </div>
                  <div className="rounded-lg p-3" style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mb-3">
                      {t.submission.policyNum && (
                        <div>
                          <div className="text-[10px] font-semibold uppercase mb-0.5" style={{ color: c.muted, letterSpacing: "0.04em" }}>Policy / Quote #</div>
                          <div className="text-[12px]" style={{ color: c.text }}>{t.submission.policyNum}</div>
                        </div>
                      )}
                      {t.submission.clientName && (
                        <div>
                          <div className="text-[10px] font-semibold uppercase mb-0.5" style={{ color: c.muted, letterSpacing: "0.04em" }}>Client</div>
                          <div className="text-[12px]" style={{ color: c.text }}>{t.submission.clientName}</div>
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase mb-1" style={{ color: c.muted, letterSpacing: "0.04em" }}>Message</div>
                      <div className="text-[12.5px]" style={{ color: c.text, lineHeight: 1.6 }}>{t.submission.message}</div>
                    </div>
                    {t.submission.attachments.length > 0 && (
                      <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${c.border}` }}>
                        <div className="text-[10px] font-semibold uppercase mb-2" style={{ color: c.muted, letterSpacing: "0.04em" }}>Attached</div>
                        <div className="flex flex-wrap gap-2">
                          {t.submission.attachments.map((att, i) => (
                            <a key={i} href="#" onClick={e => e.preventDefault()}
                              className="inline-flex items-center gap-2 text-[11.5px] rounded-md px-2.5 py-1.5 cursor-pointer transition-colors"
                              style={{ color: c.text, background: c.subtleBg, border: `1px solid ${c.border}`, textDecoration: "none" }}
                              onMouseEnter={e => (e.currentTarget.style.borderColor = RAZZ)}
                              onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                              <Paperclip className="w-3 h-3" style={{ color: RAZZ }} />
                              <span className="font-medium">{att.name}</span>
                              <span style={{ color: c.muted }}>· {att.size}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Context — one sentence, honest about what happens next */}
                {/* Context — one sentence per state. Lifecycle:
                      Awaiting assignment → In review → In progress →
                      Resolved / Closed. */}
                <div className="text-[12.5px]" style={{ color: c.text, lineHeight: 1.6 }}>
                  {t.status === "Resolved" ? (
                    <>
                      Resolved <span style={{ color: c.muted }}>{t.updated}</span>. If anything else comes up on this,
                      submit a new ticket referencing <span style={{ fontWeight: 600 }}>{t.id}</span>.
                    </>
                  ) : t.status === "Closed" ? (
                    <>
                      Closed <span style={{ color: c.muted }}>{t.updated}</span>. No further action needed — reopen with a new ticket referencing <span style={{ fontWeight: 600 }}>{t.id}</span> if the situation changes.
                    </>
                  ) : t.status === "Awaiting assignment" ? (
                    `Queued for the ${t.department} team. We'll route it to an agent and email you as soon as someone picks it up — usually within 1 business day.`
                  ) : t.status === "In review" ? (
                    `${t.assignee.name.split(" ")[0]} is reviewing your ticket and will reach out by email with next steps or any clarifying questions.`
                  ) : (
                    `${t.assignee.name.split(" ")[0]} is actively working on this. Watch your inbox — any back-and-forth happens over email and we'll update this thread when it's resolved.`
                  )}
                </div>
              </div>

              {/* Footer actions (hidden for resolved tickets) */}
              {t.status !== "Resolved" && (
                <div className="px-6 py-4 flex gap-2 flex-shrink-0"
                  style={{ borderTop: `1px solid ${c.border}`, background: c.cardBg }}>
                  <a href={`mailto:${t.assignee.email}?subject=Re: ${t.id} ${t.subject}`}
                    className="flex-1 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold rounded-lg py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                    style={{ color: c.text, background: c.cardBg, border: `1px solid ${c.border}`, textDecoration: "none" }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = RAZZ)}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = c.border)}>
                    <Mail className="w-3.5 h-3.5" style={{ color: RAZZ }} />
                    Email {t.assignee.name.split(" ")[0]}
                  </a>
                  <button type="button"
                    onClick={() => { setExpandedTicket(null); openScheduleFor(t.subject); }}
                    className="flex-1 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-white rounded-lg py-2.5 cursor-pointer transition-colors outline-none focus:outline-none"
                    style={{ background: RAZZ_GRAD, border: "none", boxShadow: "0 2px 10px rgba(166,20,195,0.20)" }}
                    onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.08)")}
                    onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                    <CalendarDays className="w-3.5 h-3.5" />
                    Request a callback
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Submit a ticket modal */}
      {ticketOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: "rgba(10,12,28,0.55)", backdropFilter: "blur(2px)" }}
          onClick={closeTicket}>
          <div
            className="rounded-2xl w-full max-w-[560px] overflow-hidden flex flex-col"
            style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: "0 20px 60px rgba(10,12,28,0.35)", maxHeight: "90vh" }}
            onClick={e => { e.stopPropagation(); setDepartmentOpen(false); setPriorityOpen(false); }}>
            {!ticketSubmitted ? (
              <>
                <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-3 flex-shrink-0"
                  style={{ borderBottom: `1px solid ${c.border}` }}>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="w-4 h-4" style={{ color: RAZZ }} />
                      <h3 className="text-[15px] font-semibold" style={{ color: c.text }}>Submit a ticket</h3>
                    </div>
                    <p className="text-[12px]" style={{ color: c.muted }}>
                      Route to the right team. Reply within one business day.
                    </p>
                  </div>
                  <button type="button" onClick={closeTicket} aria-label="Close"
                    className="p-1 rounded-md cursor-pointer outline-none focus:outline-none"
                    style={{ background: "transparent", border: "none", color: c.muted }}>
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="px-6 py-5 overflow-y-auto">
                  {/* Department */}
                  <div className="mb-4">
                    <label style={labelStyle}>Department <span style={{ color: RAZZ }}>*</span></label>
                    <div className="relative" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setDepartmentOpen(o => !o)}
                        className="w-full flex items-center justify-between"
                        style={{ ...inputStyle, cursor: "pointer", textAlign: "left" }}>
                        <span>{department}</span>
                        <ChevronDown className="w-4 h-4 transition-transform" style={{ color: c.muted, transform: departmentOpen ? "rotate(180deg)" : "rotate(0)" }} />
                      </button>
                      {departmentOpen && (
                        <div className="absolute z-30 left-0 right-0 mt-1 rounded-lg shadow-xl overflow-hidden py-1"
                          style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
                          {DEPARTMENTS.map(opt => (
                            <button key={opt} onClick={() => { setDepartment(opt); setDepartmentOpen(false); }}
                              className="w-full text-left px-3 py-2 text-[13px] transition-colors"
                              style={{ color: opt === department ? RAZZ : c.text, fontWeight: opt === department ? 600 : 500, background: "transparent" }}
                              onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="mb-4">
                    <label style={labelStyle}>Subject <span style={{ color: RAZZ }}>*</span></label>
                    <input value={subject} onChange={e => setSubject(e.target.value)}
                      placeholder="Short description of the issue" style={inputStyle} />
                  </div>

                  {/* Policy / Client */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div>
                      <label style={labelStyle}>Policy or Quote #</label>
                      <input value={policyNum} onChange={e => setPolicyNum(e.target.value)}
                        placeholder="e.g. PWC123456" style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>Client / Company</label>
                      <input value={clientName} onChange={e => setClientName(e.target.value)}
                        placeholder="e.g. Acme Logistics" style={inputStyle} />
                    </div>
                  </div>

                  {/* Message */}
                  <div className="mb-4">
                    <label style={labelStyle}>Message <span style={{ color: RAZZ }}>*</span></label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)}
                      placeholder="What's happening? Include any error messages or steps you tried."
                      rows={5}
                      style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }} />
                  </div>

                  {/* Attach file */}
                  <div className="mb-4">
                    <label style={labelStyle}>Attach a file <span style={{ color: c.muted, fontWeight: 400 }}>(optional · max 10 MB)</span></label>
                    <label
                      className="rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      style={{ padding: "16px 12px", border: `1px dashed ${c.borderStrong}`, background: c.subtleBg }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = RAZZ)}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = c.borderStrong)}>
                      <Paperclip className="w-3.5 h-3.5" style={{ color: c.muted }} />
                      <span className="text-[12px]" style={{ color: attachName ? c.text : c.muted }}>
                        {attachName ?? "Choose file or drop here"}
                      </span>
                      <input type="file" className="hidden"
                        onChange={e => setAttachName(e.target.files?.[0]?.name ?? null)} />
                    </label>
                  </div>

                  {/* Contact */}
                  <div className="mb-4">
                    <label style={labelStyle}>Your contact info <span style={{ color: RAZZ }}>*</span></label>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <input value={firstName} onChange={e => setFirstName(e.target.value)}
                        placeholder="First name" style={inputStyle} />
                      <input value={lastName} onChange={e => setLastName(e.target.value)}
                        placeholder="Last name" style={inputStyle} />
                    </div>
                    <input value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="you@company.com" style={inputStyle} />
                  </div>

                  {/* Priority */}
                  <div className="mb-4">
                    <label style={labelStyle}>Priority</label>
                    <div className="relative" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setPriorityOpen(o => !o)}
                        className="w-full flex items-center justify-between"
                        style={{ ...inputStyle, cursor: "pointer", textAlign: "left" }}>
                        <span>{priority}</span>
                        <ChevronDown className="w-4 h-4 transition-transform" style={{ color: c.muted, transform: priorityOpen ? "rotate(180deg)" : "rotate(0)" }} />
                      </button>
                      {priorityOpen && (
                        <div className="absolute z-30 left-0 right-0 mt-1 rounded-lg shadow-xl overflow-hidden py-1"
                          style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
                          {PRIORITY_OPTIONS.map(opt => (
                            <button key={opt} onClick={() => { setPriority(opt); setPriorityOpen(false); }}
                              className="w-full text-left px-3 py-2 text-[13px] transition-colors"
                              style={{ color: opt === priority ? RAZZ : c.text, fontWeight: opt === priority ? 600 : 500, background: "transparent" }}
                              onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Consent */}
                  <label className="flex items-start gap-2 mb-1 cursor-pointer">
                    <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}
                      className="mt-0.5 flex-shrink-0"
                      style={{ accentColor: RAZZ, width: 14, height: 14, cursor: "pointer" }} />
                    <span className="text-[11.5px]" style={{ color: c.muted, lineHeight: 1.5 }}>
                      I understand that my contact info may be used by BTIS / Amynta to respond to this
                      ticket and share related updates. Review our{" "}
                      <span style={{ color: RAZZ, fontWeight: 600 }}>privacy policy</span>.
                    </span>
                  </label>
                </div>

                <div className="px-6 py-4 flex items-center justify-between gap-3 flex-shrink-0"
                  style={{ borderTop: `1px solid ${c.border}`, background: c.subtleBg }}>
                  <div className="text-[11.5px]" style={{ color: c.muted }}>
                    Routed to <span style={{ color: c.text, fontWeight: 600 }}>{department}</span>
                  </div>
                  <button
                    onClick={submitTicket}
                    disabled={!subject.trim() || !description.trim() || !consent}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-white outline-none focus:outline-none"
                    style={{
                      fontFamily: FONT,
                      background: RAZZ_GRAD,
                      padding: "9px 20px",
                      borderRadius: 8,
                      border: "none",
                      opacity: !subject.trim() || !description.trim() || !consent ? 0.5 : 1,
                      cursor: !subject.trim() || !description.trim() || !consent ? "not-allowed" : "pointer",
                      boxShadow: "0 2px 10px rgba(166,20,195,0.20)",
                      transition: "filter 0.15s",
                    }}
                    onMouseEnter={e => { if (subject.trim() && description.trim() && consent) e.currentTarget.style.filter = "brightness(1.08)"; }}
                    onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                    <Send className="w-3.5 h-3.5" />
                    Send ticket
                  </button>
                </div>
              </>
            ) : (
              <div className="px-6 py-7 text-center">
                <div className="rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ width: 52, height: 52, background: "rgba(16,185,129,0.12)" }}>
                  <Check className="w-6 h-6" style={{ color: "#10B981" }} strokeWidth={2.5} />
                </div>
                <h3 className="text-[16px] font-bold mb-2" style={{ color: c.text }}>Ticket submitted.</h3>
                <p className="text-[12.5px] mb-5" style={{ color: c.muted, lineHeight: 1.55 }}>{ticketSubmitted}</p>
                <button
                  onClick={closeTicket}
                  className="text-[13px] font-semibold text-white outline-none focus:outline-none"
                  style={{
                    fontFamily: FONT,
                    background: RAZZ_GRAD,
                    padding: "9px 24px",
                    borderRadius: 8,
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 2px 10px rgba(166,20,195,0.20)",
                  }}>
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Schedule-a-call modal */}
      {scheduleOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: "rgba(10,12,28,0.55)", backdropFilter: "blur(2px)" }}
          onClick={closeSchedule}>
          <div
            className="rounded-2xl w-full max-w-[600px] overflow-hidden"
            style={{ background: c.cardBg, border: `1px solid ${c.border}`, boxShadow: "0 20px 60px rgba(10,12,28,0.35)" }}
            onClick={e => e.stopPropagation()}>
            {!scheduleBooked ? (
              <div className="px-6 py-5">
                <div className="flex items-start justify-between mb-1 gap-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" style={{ color: RAZZ }} />
                    <h3 className="text-[15px] font-semibold" style={{ color: c.text }}>Schedule a call with support</h3>
                  </div>
                  <button type="button" onClick={closeSchedule} aria-label="Close"
                    className="p-1 rounded-md cursor-pointer outline-none focus:outline-none"
                    style={{ background: "transparent", border: "none", color: c.muted }}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[12px] mb-4" style={{ color: c.muted }}>
                  Pick a time that works — someone from our team will dial in.
                </p>

                <div className="mb-4" onClick={e => e.stopPropagation()}>
                  <label style={labelStyle}>What&apos;s it about?</label>
                  <div className="relative">
                    <button onClick={() => setScheduleTopicOpen(o => !o)}
                      className="w-full flex items-center justify-between"
                      style={{ ...inputStyle, cursor: "pointer", textAlign: "left" }}>
                      <span>{scheduleTopic}</span>
                      <ChevronDown className="w-4 h-4 transition-transform" style={{ color: c.muted, transform: scheduleTopicOpen ? "rotate(180deg)" : "rotate(0)" }} />
                    </button>
                    {scheduleTopicOpen && (
                      <div className="absolute z-30 left-0 right-0 mt-1 rounded-lg shadow-xl overflow-hidden py-1 max-h-[220px] overflow-y-auto"
                        style={{ background: c.cardBg, border: `1px solid ${c.border}` }}>
                        {TOPIC_PICKER_OPTIONS.map(opt => (
                          <button key={opt} onClick={() => { setScheduleTopic(opt); setScheduleTopicOpen(false); }}
                            className="w-full text-left px-3 py-2 text-[13px] transition-colors"
                            style={{ color: opt === scheduleTopic ? RAZZ : c.text, fontWeight: opt === scheduleTopic ? 600 : 500, background: "transparent" }}
                            onMouseEnter={e => (e.currentTarget.style.background = c.hoverBg)}
                            onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <label style={{ ...labelStyle, marginBottom: 0 }}>
                      Pick a time <span style={{ color: c.muted, fontWeight: 400 }}>(Pacific)</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button type="button"
                        onClick={() => setWeekOffset(o => Math.max(0, o - 1))}
                        disabled={weekOffset === 0}
                        aria-label="Previous week"
                        className="rounded-md outline-none focus:outline-none flex items-center justify-center"
                        style={{
                          background: "transparent",
                          border: `1px solid ${c.border}`,
                          color: weekOffset === 0 ? c.border : c.muted,
                          padding: 4,
                          cursor: weekOffset === 0 ? "not-allowed" : "pointer",
                        }}>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11.5px] font-semibold text-center" style={{ color: c.text, minWidth: 116 }}>
                        Week of {CALL_WEEKS[weekOffset][0].date}
                      </span>
                      <button type="button"
                        onClick={() => setWeekOffset(o => Math.min(CALL_WEEKS.length - 1, o + 1))}
                        disabled={weekOffset === CALL_WEEKS.length - 1}
                        aria-label="Next week"
                        className="rounded-md outline-none focus:outline-none flex items-center justify-center"
                        style={{
                          background: "transparent",
                          border: `1px solid ${c.border}`,
                          color: weekOffset === CALL_WEEKS.length - 1 ? c.border : c.muted,
                          padding: 4,
                          cursor: weekOffset === CALL_WEEKS.length - 1 ? "not-allowed" : "pointer",
                        }}>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {CALL_WEEKS[weekOffset].map(({ day, date, times }) => (
                      <div key={date} className="rounded-xl p-2 flex flex-col gap-1.5"
                        style={{ background: c.subtleBg, border: `1px solid ${c.border}` }}>
                        <div className="text-center">
                          <div className="text-[10.5px] font-semibold" style={{ color: c.muted }}>{day}</div>
                          <div className="text-[12px] font-bold" style={{ color: c.text }}>{date}</div>
                        </div>
                        {times.length ? times.map(t => {
                          const picked = scheduleSlot?.date === date && scheduleSlot.time === t;
                          return (
                            <button key={t} type="button"
                              onClick={() => setScheduleSlot({ day, date, time: t })}
                              className="rounded-md py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                              style={{
                                background: picked ? RAZZ_GRAD : c.cardBg,
                                color:      picked ? "#ffffff" : c.text,
                                border:     `1px solid ${picked ? "transparent" : c.border}`,
                              }}
                              onMouseEnter={e => { if (!picked) e.currentTarget.style.borderColor = RAZZ; }}
                              onMouseLeave={e => { if (!picked) e.currentTarget.style.borderColor = c.border; }}>
                              {t}
                            </button>
                          );
                        }) : (
                          <div className="text-[10.5px] text-center py-1" style={{ color: c.muted }}>—</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="text-[11.5px]" style={{ color: c.muted }}>
                    {scheduleSlot
                      ? <>Selected: <span style={{ color: c.text, fontWeight: 600 }}>{scheduleSlot.day} {scheduleSlot.date}, {scheduleSlot.time}</span></>
                      : "Pick a slot to continue."}
                  </div>
                  <button
                    onClick={confirmBooking}
                    disabled={!scheduleSlot}
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-white outline-none focus:outline-none"
                    style={{
                      fontFamily: FONT,
                      background: RAZZ_GRAD,
                      padding: "9px 18px",
                      borderRadius: 8,
                      border: "none",
                      opacity: scheduleSlot ? 1 : 0.5,
                      cursor: scheduleSlot ? "pointer" : "not-allowed",
                      boxShadow: "0 2px 10px rgba(166,20,195,0.20)",
                      transition: "filter 0.15s",
                    }}
                    onMouseEnter={e => { if (scheduleSlot) e.currentTarget.style.filter = "brightness(1.08)"; }}
                    onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                    Confirm booking
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-6 py-7 text-center">
                <div className="rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ width: 52, height: 52, background: "rgba(16,185,129,0.12)" }}>
                  <Check className="w-6 h-6" style={{ color: "#10B981" }} strokeWidth={2.5} />
                </div>
                <h3 className="text-[16px] font-bold mb-1" style={{ color: c.text }}>You&apos;re booked.</h3>
                <p className="text-[12.5px] mb-1" style={{ color: c.muted }}>
                  <span style={{ color: c.text, fontWeight: 600 }}>{scheduleBooked.day} {scheduleBooked.date} at {scheduleBooked.time}</span>
                </p>
                <p className="text-[12.5px] mb-5" style={{ color: c.muted }}>
                  Topic: <span style={{ color: c.text, fontWeight: 600 }}>{scheduleBooked.topic}</span>
                </p>
                <p className="text-[11.5px] mb-5" style={{ color: c.muted }}>
                  We&apos;ll call the number on file at the time you picked.
                </p>
                <button
                  onClick={closeSchedule}
                  className="text-[13px] font-semibold text-white outline-none focus:outline-none"
                  style={{
                    fontFamily: FONT,
                    background: RAZZ_GRAD,
                    padding: "9px 24px",
                    borderRadius: 8,
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 2px 10px rgba(166,20,195,0.20)",
                    transition: "filter 0.15s",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.08)")}
                  onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
