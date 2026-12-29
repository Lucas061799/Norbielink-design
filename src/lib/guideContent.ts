import { guideSlug } from "./guideSlug";

export interface GuideStep { title: string; body: string }
export interface GuideFaq { q: string; a: string }
export interface GuideContent {
  slug: string;
  title: string;
  topic: string;
  mins: number;
  intro: string;
  steps: GuideStep[];
  tip?: string;
  faq?: GuideFaq[];
}

// Helper so we don't repeat slug-from-title at every entry.
const g = (
  topic: string,
  title: string,
  mins: number,
  intro: string,
  steps: GuideStep[],
  tip?: string,
  faq?: GuideFaq[],
): GuideContent => ({ slug: guideSlug(title), title, topic, mins, intro, steps, tip, faq });

// Every user guide the Support topic pages link to. Each gets its own page at
// /guides/<slug>. Content is intentionally focused on the Norbielink flow —
// real button names, real menu paths — not generic insurance filler.
export const GUIDES: GuideContent[] = [
  // ── Quoting ────────────────────────────────────────────────────────────
  g("Quoting", "Start a new quote", 3,
    "Open a fresh quote on the right carrier product in under a minute.",
    [
      { title: "Open the Quoting hub", body: "From the left sidebar, click <strong>Marketplace</strong> and pick <strong>+ New Quote</strong> on the top right." },
      { title: "Pick the product line", body: "Choose the product you're quoting (GL, WC, BOP, Builders Risk, Commercial Auto, or Bonds). The intake form switches to the carrier's required fields." },
      { title: "Enter the insured and effective date", body: "Business name, DBA (if any), mailing address, and the policy effective date. Norbielink pre-fills from your client record if the client already exists." },
      { title: "Submit for an indication", body: "Click <strong>Get indication</strong>. Carrier-appetite-matched quotes land in your <strong>Quotes</strong> tab within a few seconds." },
    ],
    "If you only know the class code and the state, you can still get an indication &mdash; details can be filled in before you bind.",
    [
      { q: "Can I save a draft and come back?", a: "Yes. Every quote is saved automatically. Find drafts under <strong>Quotes</strong> &rarr; filter by <em>Draft</em>." },
      { q: "What if the carrier declines at indication?", a: "The quote row shows the decline reason. See the \"What to do when a carrier declines\" guide for the next step." },
    ],
  ),
  g("Quoting", "Fill out an ACORD application", 3,
    "ACORD applications feed directly into carrier underwriting. Here's how to fill one out in Norbielink without re-typing.",
    [
      { title: "Open the quote", body: "On the Quotes tab, click the quote row. The right-side panel opens with an <strong>Application</strong> section." },
      { title: "Click Fill ACORD", body: "Norbielink pre-populates every field we already know from the insured record (name, address, FEIN, prior carrier). Only the empty fields need your input." },
      { title: "Work through the sections", body: "The form is split into Business Info, Operations, Prior Coverage, and Loss History. Each section auto-saves as you leave it." },
      { title: "Attach supporting docs", body: "Loss runs, supplemental questionnaires, or inspection photos go in the <strong>Attachments</strong> drawer at the bottom. Drag-and-drop is supported." },
      { title: "Send to the carrier", body: "When the form is complete, click <strong>Submit to underwriting</strong>. Norbielink routes it to the right carrier mailbox and tracks the response." },
    ],
    "Hit <strong>Save as template</strong> on a filled application and the same client's future renewals pre-populate every answer.",
  ),
  g("Quoting", "What to do when a carrier declines", 4,
    "A decline isn't a dead end &mdash; it's a signal about where the risk fits better. Here's the recovery flow.",
    [
      { title: "Read the decline reason", body: "On the quote row, click the red <strong>Declined</strong> badge. The carrier's note names the reason &mdash; class ineligible, state ineligible, loss history, or missing info." },
      { title: "Decide: fix or pivot", body: "If the reason is fixable (missing payroll detail, missing loss runs), fix it and click <strong>Resubmit</strong>. If the class is ineligible on that product, pivot." },
      { title: "Check appetite on other products", body: "Click <strong>Check appetite</strong> on the quote &mdash; Norbielink shows every product on which the class <em>is</em> eligible, with the carrier for each." },
      { title: "Re-quote in one click", body: "From the appetite result, click <strong>Quote this product</strong> to spin up a new quote with the same insured pre-filled." },
    ],
    "If every product declines the class, the risk is truly ineligible. The appetite screen shows an <em>Ineligible</em> banner with the next-best referral partner.",
    [
      { q: "Does the decline stay on the client's record?", a: "Yes, for your own reference &mdash; carriers never see other carriers' declines." },
    ],
  ),
  g("Quoting", "Compare quotes side by side", 3,
    "When several carriers come back with indications, the compare view lays them next to each other on one screen.",
    [
      { title: "Open the quote group", body: "On the Quotes tab, click the insured's row. You'll see every indication on the right &mdash; one per carrier." },
      { title: "Click Compare", body: "Click <strong>Compare</strong> on the top right of the indications list. You can pick up to 4 to compare." },
      { title: "Scan premium, limits, and endorsements", body: "The compare grid lines up premium, each limit, deductible, and every endorsement the carrier included. Differences are highlighted in razz." },
      { title: "Share with the client", body: "Click <strong>Email to client</strong> to send a clean PDF of the comparison. The client sees the same grid without any underwriter notes." },
    ],
    "Use the <strong>Hide identical rows</strong> toggle to collapse everything the carriers agree on &mdash; only the actual differences stay visible.",
  ),

  // ── Endorsements ───────────────────────────────────────────────────────
  g("Endorsements", "Submit an endorsement in 3 clicks", 2,
    "Add, remove, or change coverage on a bound policy in about 30 seconds.",
    [
      { title: "Open the policy", body: "On the Policies tab, click the policy row. The right drawer opens with coverage, endorsements, and billing." },
      { title: "Click + New Endorsement", body: "In the <strong>Endorsements</strong> section, click <strong>+ New Endorsement</strong>. Pick the change type (Add Insured, Update Address, Change Limits, etc.)." },
      { title: "Fill in the change and submit", body: "The form adapts to the change type. Confirm the effective date and click <strong>Submit</strong>. The endorsement goes to the carrier and shows as <em>Pending</em> on the policy." },
    ],
    "Endorsements are effective <strong>the date you choose</strong>, not the date the carrier approves. Pick carefully &mdash; back-dating needs underwriter approval.",
    [
      { q: "How long does an endorsement take?", a: "Most routine changes (address, additional insured) come back the same day. Coverage changes may take 1&ndash;3 business days depending on the carrier." },
    ],
  ),
  g("Endorsements", "Common endorsement types & timing", 3,
    "A quick cheat sheet on what each endorsement does and roughly how long it takes to process.",
    [
      { title: "Additional Insured", body: "Adds a third party to the policy's coverage. <strong>Same day</strong> for most carriers &mdash; required for many construction jobs." },
      { title: "Waiver of Subrogation", body: "Stops the carrier from going after a third party after a loss. <strong>Same day</strong>, usually a flat fee endorsement." },
      { title: "Change in address or mailing", body: "Updates where the policy sits for rating and where mail goes. <strong>Same day</strong>, no premium change." },
      { title: "Increase or decrease limits", body: "Changes the policy's coverage limits. <strong>1&ndash;3 business days</strong> &mdash; underwriter has to re-rate." },
      { title: "Add vehicles, drivers, or locations", body: "Adds exposure to the policy. <strong>1&ndash;3 business days</strong> &mdash; usually triggers additional premium." },
      { title: "Cancel a policy", body: "Ends coverage early. <strong>Same day</strong> if the insured signs the LPR (Lost Policy Release). Short-rate penalties may apply depending on the carrier." },
    ],
    "Endorsement fees vary by carrier. The fee is shown before you submit so there are no surprises on the next invoice.",
  ),
  g("Endorsements", "Review a change after you submit", 2,
    "Keep track of pending and completed endorsements on a policy.",
    [
      { title: "Open the policy", body: "On the Policies tab, click the policy row and scroll to the <strong>Endorsements</strong> section." },
      { title: "Check the status column", body: "Each endorsement shows a status: <em>Pending</em> (with the carrier), <em>Issued</em> (completed and confirmation on file), or <em>Rejected</em> (with the reason)." },
      { title: "Download the issued form", body: "Click the <strong>Download</strong> icon on an issued endorsement to get the carrier's countersigned PDF." },
    ],
    "Need to cancel a pending endorsement? Click <strong>&hellip;</strong> on the row and pick <strong>Cancel request</strong> &mdash; only works while it's still <em>Pending</em>.",
  ),

  // ── Claims ─────────────────────────────────────────────────────────────
  g("Claims", "Report a new claim", 3,
    "Filing a first notice of loss (FNOL) through Norbielink routes it straight to the carrier's claims desk.",
    [
      { title: "Open the client or policy", body: "From the Clients or Policies tab, click the insured's row." },
      { title: "Click + Report a Claim", body: "In the client drawer, click <strong>+ Report a Claim</strong> on the top right." },
      { title: "Describe the loss", body: "Fill in the date of loss, the type of loss (Property, GL, WC, Auto), a short description, and the location. Attach any photos or documents you have." },
      { title: "Submit", body: "Click <strong>Submit FNOL</strong>. The carrier emails a claim number back within an hour, which appears on the policy under <strong>Claims</strong>." },
    ],
    "If it's an emergency (fire, major injury), call the carrier's claims hotline directly &mdash; the number is on the policy page. Then log the claim in Norbielink so the record exists.",
    [
      { q: "What if the claimant is a third party?", a: "Still file through Norbielink &mdash; add the third-party's name and contact in the description. The carrier adjuster will reach out to them directly." },
    ],
  ),
  g("Claims", "Attach documents to an open claim", 2,
    "Supporting documents help the adjuster move the claim along. Here's how to add them after the FNOL.",
    [
      { title: "Open the claim", body: "On the client's <strong>Claims</strong> tab, click the claim number." },
      { title: "Drag files into Attachments", body: "The claim drawer has an <strong>Attachments</strong> section. Drag files in from your desktop, or click to browse. PDFs, images, and Word docs up to 25MB each are supported." },
      { title: "Notify the adjuster", body: "Toggle <strong>Notify adjuster</strong> before you drop the file. The carrier emails them that new documents are available." },
    ],
    "Common uploads: police reports, repair estimates, medical records, witness statements, and photos of damage.",
  ),
  g("Claims", "Follow a claim's status", 2,
    "Track where the claim is in the carrier's workflow without calling the adjuster.",
    [
      { title: "Open the claim", body: "On the client's <strong>Claims</strong> tab, click the claim number." },
      { title: "Read the status timeline", body: "The claim drawer shows a timeline: <em>Reported</em> &rarr; <em>Assigned</em> &rarr; <em>Investigating</em> &rarr; <em>Reserved</em> &rarr; <em>Paid / Closed</em>. The carrier pushes updates in near real time." },
      { title: "Set a reminder", body: "Click <strong>Follow up</strong> and pick a date. Norbielink will ping you if the status hasn't advanced by then." },
    ],
    "The adjuster's name, email, and phone show at the top of the claim drawer. Email them directly from there &mdash; replies thread back into the claim record.",
  ),

  // ── Payments ───────────────────────────────────────────────────────────
  g("Payments", "Make a one-time payment", 2,
    "Pay a single invoice from the client's billing drawer.",
    [
      { title: "Open the invoice", body: "From the client's <strong>Billing</strong> tab, click the invoice you want to pay." },
      { title: "Click Pay now", body: "Pick a saved payment method, or add a new one. ACH, credit card, and debit are all supported." },
      { title: "Confirm the amount", body: "You can pay the full balance or a partial amount. Click <strong>Submit payment</strong>. The payment posts immediately." },
    ],
    "A confirmation email goes to the insured when the payment lands. If you don't want them notified, uncheck <strong>Email receipt</strong> before submitting.",
    [
      { q: "Are there processing fees?", a: "ACH is free. Credit and debit cards carry a small convenience fee shown on the payment screen before you submit." },
    ],
  ),
  g("Payments", "Change the payment method on file", 2,
    "Swap the stored payment method for a client &mdash; new bank account, different card, or change from autopay to invoice.",
    [
      { title: "Open the client", body: "From the Clients tab, click the client and open the <strong>Billing</strong> section." },
      { title: "Go to Payment methods", body: "Click <strong>Payment methods</strong>. You'll see every saved account with the last 4 digits." },
      { title: "Add, remove, or set default", body: "Click <strong>+ Add method</strong> to save a new one. On any existing method, click <strong>&hellip;</strong> to remove it or set it as the autopay default." },
    ],
    "Removing a method doesn't cancel autopay &mdash; it just removes that specific account. Autopay keeps running on the next default method.",
  ),
  g("Payments", "Set up premium financing", 3,
    "Spread a premium across the policy term instead of paying it up front.",
    [
      { title: "Open the policy", body: "From the Policies tab, click the policy." },
      { title: "Click Finance this premium", body: "In the Billing section, click <strong>Finance this premium</strong>. Norbielink pulls quotes from your partnered premium-finance company (e.g., IPFS, Prime Rate, FIRST Insurance Funding)." },
      { title: "Pick a term", body: "Standard terms are 9 or 10 months. The quote shows the down payment, monthly payment, APR, and total cost." },
      { title: "E-sign and submit", body: "Click <strong>Accept and sign</strong>. The insured co-signs via a DocuSign link emailed to them. Once signed, the finance company pays the carrier directly." },
    ],
    "The insured owns the finance contract, not the agency. If they stop paying, the finance company cancels the policy &mdash; not Norbielink.",
  ),

  // ── Loss Runs ──────────────────────────────────────────────────────────
  g("Loss Runs", "Request loss runs", 2,
    "Pull a carrier's loss history for a client &mdash; usually needed for a quote or renewal.",
    [
      { title: "Open Tools & Resources", body: "In the left sidebar, click <strong>Tools &amp; Resources</strong> &rarr; <strong>Loss Run Request</strong>." },
      { title: "Fill in the request", body: "Pick the carrier, enter the policy number, and name the years you need (typically the last 3&ndash;5)." },
      { title: "Submit", body: "Click <strong>Submit request</strong>. Norbielink emails the carrier on the agency's behalf. The loss run comes back as a PDF attached to the request record." },
    ],
    "Turnaround is typically 7&ndash;10 business days from most carriers. Urgent requests go faster &mdash; see the speed-up tips guide.",
    [
      { q: "Can I request loss runs for a client that isn't ours yet?", a: "Yes, as long as the prospect gives you a Letter of Authorization (LOA). Upload it with the request." },
    ],
  ),
  g("Loss Runs", "Read a loss run", 3,
    "A loss run is a carrier's history of claims on a policy. Here's what each column means.",
    [
      { title: "Policy term and effective dates", body: "The top of the sheet lists every policy term the carrier wrote for this insured. If a term is missing, request it specifically." },
      { title: "Date of loss vs date reported", body: "The <strong>Date of Loss</strong> is when the incident happened. The <strong>Date Reported</strong> is when the carrier was notified. Big gaps between them are a yellow flag." },
      { title: "Claim status", body: "<em>Open</em> means the carrier is still paying or reserving. <em>Closed</em> means the file is done. <em>Subrogation</em> means the carrier is recovering from a third party." },
      { title: "Paid vs Reserved vs Incurred", body: "<em>Paid</em> is cash out the door. <em>Reserved</em> is money set aside for future payment. <em>Incurred</em> is Paid + Reserved &mdash; the total expected cost." },
      { title: "Loss ratio", body: "Incurred &divide; Premium. Over 60% is where underwriters start getting nervous. Over 100% means the carrier lost money on the account." },
    ],
    "A single large claim can inflate the loss ratio for years. If there's a clear one-off (lightning strike, single-vehicle accident), note it in the quote narrative so the underwriter has context.",
  ),
  g("Loss Runs", "Speed-up tips for urgent requests", 2,
    "When you need loss runs for a bind-by-Friday situation.",
    [
      { title: "Mark the request Urgent", body: "On the Loss Run Request form, toggle <strong>Urgent</strong> and give a one-line reason (\"Binding Friday 3pm\")." },
      { title: "Email the carrier contact directly", body: "If you have a relationship with a carrier underwriter or the loss-run inbox, CC them on the request. Norbielink includes the request ID so they can find it fast." },
      { title: "Follow up after 48 hours", body: "If nothing comes back in 2 business days, click <strong>Follow up</strong> on the request row. A gentle nudge goes to the same carrier contact." },
    ],
    "Loss runs for policies written on Norbielink's carriers are usually available same-day &mdash; the data's already in the system. External carriers depend on the carrier's turnaround.",
  ),

  // ── Users & Admins ─────────────────────────────────────────────────────
  g("Users & Admins", "Add a teammate", 2,
    "Invite someone to join your agency on Norbielink.",
    [
      { title: "Open Admin", body: "In the sidebar, click <strong>Admin</strong> and pick your agency." },
      { title: "Switch to the Users tab", body: "You'll see the full team list, plus the <strong>+ Add New User</strong> and <strong>Import Users</strong> buttons." },
      { title: "Fill in name, email, job title", body: "Click <strong>+ Add New User</strong> and fill in the required fields. Pick a <strong>Job title</strong> from the dropdown." },
      { title: "Save", body: "Click Save. The teammate gets an invitation email with a one-time code and a password-setup link." },
    ],
    "Only users with the <strong>Admin</strong> hat (including the Principal) can add users.",
    [
      { q: "Didn't receive the invitation?", a: "Check Junk / Spam first. If still missing, click <strong>&hellip;</strong> on their row and pick <strong>Resend Invitation</strong>." },
    ],
  ),
  g("Users & Admins", "Change someone's role", 2,
    "Give or remove the Admin hat on a teammate, or change their job title.",
    [
      { title: "Open the Users tab", body: "In Admin &rarr; your agency &rarr; <strong>Users</strong>." },
      { title: "Toggle the admin icon", body: "On any user's row, click the admin icon. It toggles the Admin hat on or off. Admins can manage users, see commission statements, and change agency settings." },
      { title: "Change job title", body: "Click <strong>&hellip;</strong> on the row &rarr; <strong>Edit User</strong>. Pick a new <strong>Job title</strong> from the dropdown. Job title is a label (Producer, CSR, Principal, etc.) and doesn't itself grant permissions." },
    ],
    "The <strong>Principal</strong> is always an Admin and can't be downgraded. There's exactly one per agency.",
  ),
  g("Users & Admins", "Deactivate an account", 2,
    "When someone leaves the agency, hand off their book first, then deactivate.",
    [
      { title: "Reassign their accounts", body: "On the departing user's row, click <strong>&hellip;</strong> &rarr; <strong>Reassign Accounts</strong>. Pick the producer who will own their clients going forward." },
      { title: "Deactivate the user", body: "Back on the row's menu, click <strong>Deactivate User</strong>. The account is retired but historical activity stays linked to the agency." },
    ],
    "Deactivated users can't sign in. Their past quotes, policies, and endorsements stay on the agency's record for audit history.",
    [
      { q: "Can a deactivated user be re-activated?", a: "Yes. On the Users tab, filter to <em>Deactivated</em>, click the user, and pick <strong>Reactivate</strong>." },
    ],
  ),
  g("Users & Admins", "Admin vs Producer — what each can see", 3,
    "A producer is anyone with a user account. Admin is a second hat that unlocks management actions. Here's exactly what each can do.",
    [
      { title: "Everyone can", body: "Quote, bind, and endorse policies. See the full agency book. View every client's record." },
      { title: "Only Admins can", body: "Add, edit, or deactivate users. View commission statements. Change agency settings (address, phone, payment info)." },
      { title: "Principal (special)", body: "Always an Admin. Also the ownership contact for the agency &mdash; the one person carriers address for agency-wide decisions. Can't be downgraded." },
    ],
    "A producer who needs Admin access just needs the Admin hat turned on their row. Their job title doesn't need to change.",
    [
      { q: "Who sees commission statements?", a: "Only Admins (including the Principal). Producers who aren't admins don't see the statements screen." },
    ],
  ),

  // ── Certificates (COIs) ────────────────────────────────────────────────
  g("Certificates (COIs)", "Issue a certificate from the policy page", 2,
    "Generate a certificate of insurance for a client in under a minute.",
    [
      { title: "Open the policy", body: "From the Policies tab, click the policy the COI needs to cite." },
      { title: "Click + Issue Certificate", body: "In the <strong>Certificates</strong> section of the policy drawer, click <strong>+ Issue Certificate</strong>." },
      { title: "Fill in the holder", body: "Enter the Certificate Holder's name and address. Add Additional Insured and Waiver of Subrogation checkboxes if required by the contract." },
      { title: "Issue and send", body: "Click <strong>Issue &amp; email</strong>. Norbielink generates the ACORD 25 and emails it to both the holder and the insured, with a copy saved on the policy." },
    ],
    "Need to add an Additional Insured endorsement to the policy first? Norbielink prompts you if the policy doesn't already carry that endorsement &mdash; it sets up the endorsement and the COI in one flow.",
  ),
  g("Certificates (COIs)", "Use the blank ACORD 25 template", 2,
    "Sometimes you just need a blank ACORD to fill out manually. Here's the fastest path.",
    [
      { title: "Open Tools & Resources", body: "Sidebar &rarr; <strong>Tools &amp; Resources</strong> &rarr; <strong>Blank ACORD Forms</strong>." },
      { title: "Pick ACORD 25", body: "ACORD 25 is the standard COI. Click <strong>Download</strong> to get a blank fillable PDF." },
      { title: "Fill in Acrobat or Preview", body: "Open the PDF in Acrobat / Preview. Every field is a form field &mdash; type directly into it." },
    ],
    "Blank ACORDs aren't tied to a Norbielink policy, so they're not tracked. For certificates that need to be on record, always issue from the policy page.",
  ),
  g("Certificates (COIs)", "Email a COI to a certificate holder", 2,
    "Re-send a previously issued certificate without re-generating it.",
    [
      { title: "Open the policy and go to Certificates", body: "Policy drawer &rarr; <strong>Certificates</strong> section." },
      { title: "Find the COI", body: "Every COI issued on this policy is listed with the holder name, issue date, and endorsements included." },
      { title: "Click Resend", body: "Click <strong>&hellip;</strong> on the COI row and pick <strong>Resend</strong>. Pick the recipient (holder, insured, or custom email) and click Send." },
    ],
    "The resend keeps the original issue date &mdash; it doesn't re-issue the certificate.",
  ),
  g("Certificates (COIs)", "Find a previously issued certificate", 2,
    "Look up a COI by holder, policy, or date issued.",
    [
      { title: "Open Certificates", body: "Sidebar &rarr; <strong>Tools &amp; Resources</strong> &rarr; <strong>Certificates</strong>. You'll see every COI issued across the whole agency." },
      { title: "Filter", body: "Filter by Holder name, Policy number, Issue date range, or the producer who issued it." },
      { title: "Open or download", body: "Click any row to open the COI drawer. <strong>Download PDF</strong> gives you the signed certificate." },
    ],
    "Need a quick export of every COI issued in a date range? Click <strong>Export CSV</strong> on the filtered list.",
  ),

  // ── Renewals ───────────────────────────────────────────────────────────
  g("Renewals", "When renewal notices go out", 2,
    "Norbielink runs on a 60-day renewal cycle. Here's what hits when.",
    [
      { title: "60 days out", body: "The policy appears on your <strong>Renewals</strong> tab under <em>Review</em>. Carrier renewal quotes land here as they come back." },
      { title: "45 days out", body: "The insured gets an email with their renewal terms attached &mdash; premium, limits, and anything that changed vs expiring." },
      { title: "30 days out", body: "A reminder email goes to the insured if they haven't responded. The policy also surfaces at the top of your Renewals tab." },
      { title: "10 days out", body: "Final notice to the insured. If there's no response by the expiring date, the policy non-renews." },
    ],
    "The 60-day cycle is standard but overridable per policy. Click <strong>Renewal settings</strong> on any policy to shift the cadence (e.g., 90 days on large accounts).",
  ),
  g("Renewals", "Request a renewal price indication", 3,
    "Pull a fresh indication for a renewal before the carrier's auto-renewal rate comes through.",
    [
      { title: "Open the renewal", body: "From the Renewals tab, click the policy row." },
      { title: "Click Request indication", body: "In the renewal drawer, click <strong>Request indication</strong>. Norbielink pulls the existing policy data and refreshes exposure (payroll, receipts, vehicles)." },
      { title: "Submit to the carrier", body: "Confirm the exposure updates and click <strong>Submit</strong>. The carrier typically replies within 1&ndash;3 business days with a renewal indication." },
      { title: "Compare vs auto-renewal rate", body: "When the indication comes back, Norbielink shows it next to the carrier's auto-renewal number. If the indication is lower, click <strong>Use this rate</strong> to swap it in." },
    ],
    "Indications are not binding until you accept them. You can always revert to the carrier's standard renewal before the policy expires.",
  ),
  g("Renewals", "What auto-renews and what doesn't", 3,
    "Not every policy auto-renews. Here's the rule.",
    [
      { title: "Auto-renews by default", body: "Standard GL, BOP, WC, and Commercial Auto policies auto-renew with the same carrier at the carrier's quoted renewal rate." },
      { title: "Doesn't auto-renew", body: "Builders Risk (project-based), term-length Bonds, Cyber (requires re-underwriting), and any policy flagged <em>Non-renewal</em> by the carrier." },
      { title: "Flagged for review", body: "Any policy with claims in the last term, a material change in exposure, or an underwriter note always goes to <em>Review</em> instead of auto-renewing." },
    ],
    "Turn auto-renewal off on any policy: open the policy drawer &rarr; <strong>Renewal settings</strong> &rarr; toggle off <strong>Auto-renew</strong>.",
    [
      { q: "If I turn auto-renewal off, what happens?", a: "The policy still appears on your Renewals tab 60 days out, but it doesn't commit to the carrier's renewal rate automatically &mdash; you have to actively renew it." },
    ],
  ),
  g("Renewals", "Handle a renewal with changed exposure", 3,
    "When the insured's business grew or shrank, you need to update the policy before the carrier renews.",
    [
      { title: "Open the renewal", body: "Renewals tab &rarr; click the policy row." },
      { title: "Update exposure", body: "In the renewal drawer, update payroll (WC), receipts (GL/BOP), vehicle count (Auto), or project value (BR). Each field has a change-from-expiring indicator so you see the delta." },
      { title: "Flag for underwriting", body: "If the change is significant (&gt;25% change in exposure, new state of operation, new class), toggle <strong>Flag for underwriter review</strong>. The carrier re-rates manually." },
      { title: "Submit", body: "Click <strong>Submit</strong>. The carrier's renewal indication comes back based on the updated exposure." },
    ],
    "If exposure shrank significantly, the client may be due a <em>short-rate return premium</em> at renewal. Norbielink flags this automatically.",
  ),

  // ── Appetite & Markets (topic-level) ───────────────────────────────────
  g("Appetite & Markets", "Check appetite before you quote", 2,
    "Appetite is which carriers will quote which classes in which states. Check first, save time later.",
    [
      { title: "Open Appetite Assistant", body: "From the sidebar, click <strong>Appetite Assistant</strong>." },
      { title: "Enter class + state", body: "Type the class code (e.g., 91342 for Carpentry) and pick the state. Norbielink shows every product line the class is eligible on, with the carrier for each." },
      { title: "Pick the best fit", body: "The results are scored by carrier appetite strength (★★★ down to ★). Click <strong>Quote this</strong> on the best fit to start a quote with the class pre-filled." },
    ],
    "Appetite answers are rules-based &mdash; they don't guarantee a bind. An eligible class can still be declined on loss history, prior cancellations, or state-specific issues.",
  ),
  g("Appetite & Markets", "Classes we write on each product", 4,
    "A quick reference for which classes each product line writes.",
    [
      { title: "General Liability", body: "Artisan contractors (carpentry, electrical, plumbing, painting, roofing), light commercial (janitorial, landscaping), and some office-based service classes. Full matrix: <strong>Appetite &rarr; GL class matrix</strong>." },
      { title: "Workers' Comp", body: "Construction, light manufacturing, hospitality, office-based. Excludes high-hazard classes like roofing above two stories, asbestos abatement, and demolition." },
      { title: "BOP", body: "Property + GL for office, retail, restaurant, and light manufacturing. Not for pure construction or classes with product-liability exposure." },
      { title: "Builders Risk", body: "Ground-up residential (single-family), light commercial new builds, and major renovations. Not for high-rise, tunnels, or infrastructure." },
      { title: "Commercial Auto", body: "Light trucks, vans, business-use sedans. Not for public livery, long-haul trucking, or emergency vehicles." },
      { title: "Bonds", body: "Contractor license bonds, permit bonds, commercial surety (lease, utility, court). Not for performance/payment bonds on individual jobs over $250k &mdash; those require commercial surety underwriting." },
    ],
    "The appetite matrix is updated weekly. For the newest info, always check <strong>Appetite Assistant</strong> on a specific class rather than relying on memory.",
  ),
  g("Appetite & Markets", "When to use Non-Contractors GL/BOP", 3,
    "Non-Contractors GL/BOP is the fastest product for service, office, and retail risks that don't need property coverage.",
    [
      { title: "Who it's for", body: "Office-based service businesses (consultants, light professional services), retail without manufacturing, and small restaurants without full property coverage." },
      { title: "Who it's not for", body: "Any class with a contractor license, any construction exposure, any class with product-liability concerns (manufacturing, cosmetics, supplements)." },
      { title: "How to quote it", body: "In Appetite Assistant, pick <strong>Non-Contractors GL</strong> or <strong>Non-Contractors BOP</strong> from the product dropdown. The intake skips construction-specific questions." },
    ],
    "For Non-Contractors BOP, add <strong>Hired &amp; Non-Owned Auto</strong> at bind to pick up employees using personal cars for work &mdash; it's a common gap.",
  ),
  g("Appetite & Markets", "Ineligible risks and how to pivot", 3,
    "When the risk is ineligible on every Norbielink product, here's how to redirect without losing the client.",
    [
      { title: "Confirm it's truly ineligible", body: "Check Appetite Assistant for the class in every state the insured operates. Sometimes an ineligible class in one state is eligible in a neighbor." },
      { title: "Read the <em>Why ineligible?</em> note", body: "Each ineligible answer includes a reason: high hazard, regulated class, carrier appetite shift, etc." },
      { title: "Use the referral partner list", body: "For classes we don't write, Norbielink lists partnered E&amp;S brokers who specialize. Click <strong>Refer to partner</strong> and we send them the intake directly." },
    ],
    "Referring a risk doesn't give up the client &mdash; partnered brokers pay a referral commission back on anything they bind, tracked on your commission statement.",
  ),

  // ── Appetite & Markets · General Liability ─────────────────────────────
  g("Appetite & Markets", "GL artisan class matrix", 3,
    "Which artisan classes Norbielink's GL carriers write, grouped by hazard tier.",
    [
      { title: "Tier 1 (preferred)", body: "Carpentry (interior finish), cabinetry, flooring, painting (interior), electrical (residential), plumbing (residential), tile. All eligible nationwide." },
      { title: "Tier 2 (standard)", body: "HVAC, locksmith, drywall, insulation, siding. Eligible in most states &mdash; check state-specific exclusions." },
      { title: "Tier 3 (restricted)", body: "Roofing (residential, under two stories), excavation (shallow), concrete, masonry. Eligible with payroll / receipts caps per carrier." },
      { title: "Ineligible on standard GL", body: "Roofing above two stories, demolition, asbestos abatement, swimming pool construction, fence over 6ft. These need E&amp;S placement." },
    ],
    "Payroll and receipts matter &mdash; most tier 2/3 classes have premium thresholds above which the carrier moves the account to large-account underwriting.",
  ),
  g("Appetite & Markets", "GL carrier appetite by state", 4,
    "Carrier appetite varies state by state. Here's how to see what's open where.",
    [
      { title: "Open the state view", body: "Appetite Assistant &rarr; <strong>Browse by state</strong>. Pick the state on the US map." },
      { title: "Read the carrier grid", body: "Rows are carriers, columns are products. Green cells are open, yellow are restricted (needs underwriter review), red are closed." },
      { title: "Check carrier-specific notes", body: "Hover any cell for the carrier's notes: current rate action, class restrictions in this state, binding authority limits." },
    ],
    "State appetite can shift mid-year &mdash; after a wildfire season, for example, a carrier may pull out of fire-exposed classes in California. Always re-check before quoting.",
  ),
  g("Appetite & Markets", "Triggering the Additional Insured endorsement", 2,
    "Many contractor jobs require Additional Insured &mdash; here's when to add it and how.",
    [
      { title: "When to add it", body: "Whenever a contract names a third party (general contractor, property owner, tenant) as having an insurable interest in the work. Common on construction, landscaping, janitorial, event setup." },
      { title: "Add at quote time", body: "In the quote's coverage section, toggle <strong>Additional Insured required</strong> and name the third parties. The carrier includes the endorsement at bind." },
      { title: "Add after bind", body: "Open the policy &rarr; Endorsements &rarr; <strong>+ Additional Insured</strong>. Fill in the holder name and address. Same-day for most carriers." },
    ],
    "Additional Insured is not the same as Certificate Holder. A certificate holder is just notified of changes; an AI has actual coverage under the policy.",
  ),

  // ── Appetite & Markets · Workers' Comp ─────────────────────────────────
  g("Appetite & Markets", "WC eligibility outside construction", 3,
    "WC isn't just for construction &mdash; most non-construction classes are also eligible.",
    [
      { title: "Office / professional", body: "Attorneys, accountants, consultants, real estate, small tech. Nearly all eligible on standard WC carriers." },
      { title: "Hospitality", body: "Restaurants (sit-down and QSR), hotels under 100 rooms, catering, cleaning. Eligible in most states; cook classes sometimes rated higher." },
      { title: "Retail", body: "Specialty retail, convenience, apparel. Standard rates apply." },
      { title: "Light manufacturing", body: "Assembly, packaging, food prep. Eligible but inspection may be required above a payroll threshold." },
      { title: "Ineligible", body: "Air travel crew, demolition, logging, offshore work, asbestos handling. These need specialty markets." },
    ],
    "Monopolistic state funds (Ohio, Washington, Wyoming, North Dakota) require buying WC through the state fund &mdash; Norbielink won't quote in those states.",
  ),
  g("Appetite & Markets", "Owner-only WC policies", 2,
    "A WC policy that covers only the owner, no employees.",
    [
      { title: "When it's needed", body: "Some states (CA, FL, others) require even solo contractors to carry WC if they want to work on certain job sites or pull certain licenses." },
      { title: "How to quote", body: "Start a WC quote. In the <strong>Employees</strong> section, pick <strong>Owner only</strong>. Norbielink switches to the owner-only rate structure." },
      { title: "Payroll calculation", body: "Most carriers cap owner payroll at a state-mandated amount (~$50&ndash;60k). The cap applies regardless of what the owner actually makes." },
    ],
    "Owner-only policies are much cheaper than standard WC. If the insured hires even one employee, the policy has to be re-endorsed to include them.",
  ),
  g("Appetite & Markets", "WC audit dispute walkthrough", 4,
    "When the WC audit comes back higher than expected, here's the dispute path.",
    [
      { title: "Get the audit worksheet", body: "The carrier mails (or emails) the audit worksheet showing payroll by class code and the rate charged per $100." },
      { title: "Identify the dispute", body: "Common dispute reasons: wrong class code assigned to employees, overtime double-counted, subcontractor payroll included that shouldn't be, bonus / 1099 counted as W-2." },
      { title: "File the dispute", body: "Download the dispute form from <strong>Tools &amp; Resources &rarr; WC Audit Dispute</strong>. Fill in the specific line items and your evidence (payroll records, 1099 forms, subcontractor COIs)." },
      { title: "Submit through Norbielink", body: "Upload the completed form on the audit record. Norbielink routes it to the carrier's audit dispute team." },
      { title: "Wait on review", body: "Carriers review audit disputes in 15&ndash;30 business days. If the dispute is upheld, the carrier re-bills the correct amount and may refund." },
    ],
    "Audit disputes are much easier when you have clean records. Encourage the insured to keep subcontractor COIs on file year-round &mdash; the single biggest driver of inflated audits is subcontractor payroll pulled into the insured's class code.",
  ),

  // ── Appetite & Markets · BOP & Nonprofits ──────────────────────────────
  g("Appetite & Markets", "BOP vs standalone GL — when to pick which", 3,
    "A BOP bundles property + GL. Standalone GL is just liability. Here's the pick.",
    [
      { title: "Pick BOP when", body: "The insured owns or leases physical space with meaningful property to insure (inventory, equipment, tenant improvements). BOP is almost always cheaper than buying property + GL separately." },
      { title: "Pick standalone GL when", body: "The insured has no physical location (fully remote, mobile service), has minimal property, or already has property coverage through a landlord's policy." },
      { title: "Hybrid option", body: "Some carriers let you bind GL now and add property later as a BOP conversion. Useful when the insured is about to move into a new space." },
    ],
    "BOP property defaults include business income &mdash; if the insured's shop burns down, the policy also covers lost revenue while rebuilding. Standalone GL has no business income component.",
  ),
  g("Appetite & Markets", "Nonprofit class list", 3,
    "Which nonprofit classes we write on BOP + D&O.",
    [
      { title: "Eligible nonprofits", body: "501(c)(3) charities, religious organizations, youth sports leagues (non-contact), community-service organizations, small foundations." },
      { title: "Requires underwriter review", body: "Membership organizations with physical premises, nonprofits doing fundraising events with alcohol service, nonprofits operating overseas." },
      { title: "Ineligible", body: "Healthcare-adjacent nonprofits (clinics, counseling), youth residential (camps, group homes), organizations with federal grants requiring specific audit coverage." },
    ],
    "Nonprofit D&amp;O is a separate line from the BOP &mdash; most nonprofits need both. Quote them together to get the combined discount.",
  ),
  g("Appetite & Markets", "BOP qualification checklist", 2,
    "Before you start a BOP quote, run through this to make sure the risk is eligible.",
    [
      { title: "Check these first", body: "1) Insured is not a pure contractor (BOP is for business operations, not construction). 2) Annual receipts under $5M (over triggers large-account underwriting). 3) Fewer than 100 employees. 4) No manufacturing of regulated products (food, cosmetics, supplements, firearms). 5) Building age / construction type (frame buildings older than 50 years may need an inspection)." },
      { title: "If it passes", body: "Quote through Appetite Assistant &rarr; pick <strong>BOP</strong> &rarr; proceed with the standard quote flow." },
      { title: "If it fails", body: "Try standalone GL + Commercial Property as separate quotes, or for larger accounts, refer to the commercial lines team at <strong>Refer to partner</strong>." },
    ],
  ),

  // ── Appetite & Markets · Builders Risk ─────────────────────────────────
  g("Appetite & Markets", "Who to name on a Builders Risk policy", 2,
    "BR policies cover multiple parties with interests in the project. Here's who goes where.",
    [
      { title: "Named Insured (first)", body: "The property owner or developer &mdash; the party with the primary insurable interest. Goes on line 1." },
      { title: "Named Insured (additional)", body: "The general contractor if they have financial interest in the project (lump-sum contract, builder financing)." },
      { title: "Additional Insured", body: "Lenders, construction managers, architects / engineers if required by contract. These get notified of claims and are protected on the GL side." },
      { title: "Loss payee", body: "The construction lender &mdash; if a loss happens, the insurance check goes to them first to protect the loan balance." },
    ],
    "Subcontractors are generally not added to the BR policy &mdash; they carry their own GL. If a subcontractor's work causes the loss, subrogation recovers from their carrier.",
  ),
  g("Appetite & Markets", "Theft & vandalism coverage on BR", 3,
    "Standard BR policies don't automatically cover theft. Here's how to add it.",
    [
      { title: "Why it's excluded by default", body: "BR theft losses are disproportionately high on unoccupied construction sites. Carriers exclude it to keep base premiums competitive." },
      { title: "Add the endorsement", body: "On the quote's coverage section, toggle <strong>Theft &amp; Vandalism coverage</strong>. Premium adjusts; typical add-on is 10&ndash;20% of base." },
      { title: "Meet the security requirements", body: "Most carriers require: perimeter fencing, after-hours security lighting, lockable material storage containers. Some require on-site security for projects over $2M." },
    ],
    "Copper theft in particular is often sub-limited to $5k or $10k even with the endorsement. If the project has significant exposed copper, ask the carrier for a specific endorsement.",
  ),
  g("Appetite & Markets", "Project extensions & reporting form", 3,
    "BR policies have fixed terms. When the project runs long, here's how to extend without gaps.",
    [
      { title: "Request the extension before expiry", body: "Open the BR policy &rarr; <strong>Extend term</strong>. Enter the new estimated completion date and current percent complete." },
      { title: "Carrier re-rates", body: "The carrier calculates additional premium pro-rated on remaining project value. Extension premium bills at the standard policy payment interval." },
      { title: "Reporting form BR (optional)", body: "For long-running projects, consider converting to a Reporting Form BR at renewal. Premium is calculated monthly based on actual project value in place, rather than a fixed completion estimate." },
    ],
    "A project that reaches 100% complete without an extension request triggers an auto-cancellation at the carrier's end. Always extend <em>before</em> the expiry date.",
  ),

  // ── Appetite & Markets · Commercial Auto ───────────────────────────────
  g("Appetite & Markets", "Commercial Auto ineligible classes", 3,
    "Standard Commercial Auto excludes several high-hazard classes. Here's the list.",
    [
      { title: "Public conveyance", body: "Taxi, rideshare, non-emergency medical transport. Requires specialty livery carriers." },
      { title: "Long-haul trucking", body: "Over-the-road trucking beyond 200-mile radius. Requires trucking-specialist markets." },
      { title: "Emergency / high-risk", body: "Ambulance, fire apparatus, tow trucks, armored car. All ineligible on standard markets." },
      { title: "Student transport", body: "School buses, church youth transport. Requires special-ops markets." },
      { title: "Hazmat", body: "Any transport of regulated hazardous materials. Requires hazmat-specialist carriers." },
    ],
    "Short-radius trucking (under 200 miles) and local delivery (plumbers, contractors, repair services) <em>are</em> eligible &mdash; those are our core Commercial Auto classes.",
  ),
  g("Appetite & Markets", "Driver MVR review process", 2,
    "Motor Vehicle Reports catch driver-level risk before the carrier does.",
    [
      { title: "Request MVRs through Norbielink", body: "On the Commercial Auto quote, click <strong>Request MVRs</strong>. Enter each driver's name, DOB, and license state. Norbielink pulls from the state DMV." },
      { title: "Review the report", body: "Each MVR shows accidents, violations, suspensions, and the driver's license status. Carriers typically look at the last 3&ndash;5 years." },
      { title: "Flag or exclude", body: "If a driver has disqualifying events (DUI, suspension, 3+ violations), you can flag them for underwriter review or exclude them from coverage by name." },
    ],
    "An excluded driver cannot legally drive the insured's vehicles under the policy. Make sure the insured knows which drivers are excluded.",
  ),

  // ── Appetite & Markets · Bonds ─────────────────────────────────────────
  g("Appetite & Markets", "Contractor license bond basics", 3,
    "License bonds are required by most states before a contractor can pull a license. Here's the basics.",
    [
      { title: "What it guarantees", body: "The bond protects consumers and the state against damages caused by the contractor's failure to perform per contract or state code. If a claim is paid, the contractor owes the surety back." },
      { title: "Standard limits", body: "Varies by state: California $25k, Nevada $15k, Arizona $9k (residential) / $15k (commercial), Oregon $20k. Check <strong>Tools &amp; Resources &rarr; License Bond Chart</strong>." },
      { title: "How to quote", body: "Appetite Assistant &rarr; <strong>Bonds &rarr; Contractor License</strong>. Enter the state, license class, and contractor details. Most license bonds bind same-day." },
    ],
    "License bonds are credit-based &mdash; the contractor's personal credit drives pricing. Clean credit gets near-base rate; distressed credit (bankruptcy, judgments) may still get a bond but at 3&ndash;5x base premium.",
  ),
  g("Appetite & Markets", "Commercial surety overview", 4,
    "Commercial surety is the catch-all for non-contract bonds: lease, utility, court, custom, license-and-permit. Here's the lay of the land.",
    [
      { title: "Lease bonds", body: "Guarantee a commercial lease &mdash; landlord's protection against tenant default. Common for new businesses without a track record." },
      { title: "Utility bonds", body: "Guarantee payment to utilities (power, water, gas) when the business doesn't want to put down a cash deposit." },
      { title: "Court bonds", body: "Appeal bonds, probate bonds, guardian bonds, injunction bonds. All require court approval of the surety." },
      { title: "Customs bonds", body: "Required by US Customs for importers. Annual continuous bond or single-entry bond depending on import volume." },
      { title: "License and permit bonds", body: "Beyond contractor licenses: auto dealer bonds, mortgage broker bonds, notary bonds, freight broker bonds (BMC-84)." },
    ],
    "Commercial surety is almost entirely credit-based. Underwriters approve based on personal + business credit, financial statements, and (for larger amounts) a personal indemnity agreement.",
  ),
  g("Appetite & Markets", "Bond underwriting — what we need", 3,
    "Depending on the bond amount, surety underwriters ask for different documentation.",
    [
      { title: "Under $25k", body: "Personal credit check only. No financial statements. Most bind same-day." },
      { title: "$25k &ndash; $100k", body: "Personal credit + a one-page personal financial statement. Business credit score for business bonds. Usually 1&ndash;2 business days." },
      { title: "$100k &ndash; $500k", body: "Personal + business financials (last 2 years tax returns, current balance sheet, A/R aging). Personal indemnity agreement. 3&ndash;5 business days." },
      { title: "Over $500k", body: "Full underwriting package: 3 years CPA-prepared financials, bank reference letter, project experience resume. Personal and corporate indemnity. 5&ndash;10 business days." },
    ],
    "Underwriters almost always require the business owner's spouse to co-indemnify, unless the business is clearly separate property. Mention this to clients early &mdash; it surprises people.",
  ),

  // ── Reports & Commissions ──────────────────────────────────────────────
  g("Reports & Commissions", "Run a commission report by period", 3,
    "Pull every commission earned for a specific date range, filterable by producer or carrier.",
    [
      { title: "Open Reports", body: "Sidebar &rarr; <strong>Reports</strong>. Only visible to users with the Admin hat (including the Principal)." },
      { title: "Pick Commissions by period", body: "In the report library, click <strong>Commissions by period</strong>. Pick a date range (month, quarter, YTD, or custom)." },
      { title: "Filter", body: "Optional filters: producer, carrier, product line, policy status (bound, cancelled, pending)." },
      { title: "Run", body: "Click <strong>Run report</strong>. Results show in-app with totals at the bottom. Export as CSV or PDF for accounting." },
    ],
    "The Admin hat is required to see commissions &mdash; producers who aren't admins can run other reports but not this one.",
  ),
  g("Reports & Commissions", "Read your monthly commission statement", 3,
    "The monthly statement lands on the 1st of each month covering the prior month's earnings.",
    [
      { title: "Open the statement", body: "Reports &rarr; <strong>Commission Statements</strong>. Each month is listed; click any to open." },
      { title: "Statement sections", body: "<strong>Bound</strong> (new business commission), <strong>Renewals</strong> (renewal commission), <strong>Endorsements</strong> (endorsement commissions), <strong>Adjustments</strong> (cancellations, mid-term returns, chargebacks)." },
      { title: "Reconcile against deposits", body: "The statement's <strong>Net Payable</strong> line should match the ACH deposit landing in the agency's bank account around the 10th of the month. If they don't match, check Adjustments first." },
    ],
    "Chargebacks (commissions clawed back from cancelled policies) show as negative lines. These are tracked at the policy level &mdash; click any line to see which policy generated it.",
  ),
  g("Reports & Commissions", "Pull a book-of-business summary", 4,
    "A single report showing every active policy, grouped by producer and carrier.",
    [
      { title: "Open Reports", body: "Sidebar &rarr; <strong>Reports</strong> &rarr; <strong>Book of Business</strong>." },
      { title: "Choose grouping", body: "Group by producer, carrier, product line, or state. The report totals premium, commission, and policy count at each group." },
      { title: "Filter as needed", body: "Active-only (default) or include lapsed. Date-written range. Minimum premium threshold." },
      { title: "Export", body: "CSV for working in Excel, PDF for a snapshot. The CSV includes every policy's full data (insured, limits, effective dates, commission %)." },
    ],
    "The book-of-business report is one of the most-requested at carrier annual reviews. Save a snapshot at year-end for the agency's permanent records.",
  ),
  g("Reports & Commissions", "Export reports for accounting", 2,
    "Hand off commission and premium data to accounting in a format QuickBooks / Xero can ingest.",
    [
      { title: "Run the report first", body: "Reports &rarr; pick the report (Commissions by period is most common) &rarr; run with the right date range." },
      { title: "Click Export for accounting", body: "On the results screen, click <strong>Export for accounting</strong>. Choose format: <strong>QuickBooks IIF</strong>, <strong>Xero CSV</strong>, or <strong>Generic CSV</strong>." },
      { title: "Import into accounting software", body: "In QuickBooks, <em>File &rarr; Utilities &rarr; Import &rarr; IIF Files</em>. In Xero, <em>Accounting &rarr; Reports &rarr; Import</em>." },
    ],
    "The QuickBooks IIF format pre-maps commissions to <em>Commission Income</em> and chargebacks to <em>Commission Adjustments</em>. Confirm these accounts exist in your chart of accounts first.",
  ),
];

export function getGuide(slug: string): GuideContent | undefined {
  return GUIDES.find(g => g.slug === slug);
}

export function allGuideSlugs(): string[] {
  return GUIDES.map(g => g.slug);
}
