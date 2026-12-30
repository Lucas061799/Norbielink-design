/**
 * In-app walkthrough scripts — each describes a guided tour that
 * mounts over the real Norbielink demo, driving navigation and
 * spotlighting actual DOM elements.
 *
 * A step runs like this:
 *   1. If `page` differs from the current activePage, host navigates
 *      there via setActivePage(page) and waits for the next frame.
 *   2. Host resolves `target` (CSS selector, typically a data-wt-*
 *      attribute on the relevant element) and computes its bbox.
 *   3. Host paints a dimmed backdrop with a cut-out ring around the
 *      target, docks a caption bubble next to it, and (if present)
 *      plays audio/NN.mp4 under the walkthrough's audioBase path.
 *
 * Audio files land at public/walkthroughs-audio/<id>/01.mp4 ...
 * Missing audio just stays silent. Add real steps to the "coming soon"
 * entries as you tag more DOM elements.
 */

export type WalkthroughStep = {
  /** activePage to switch to before running the step (if different). */
  page?: string;
  /** CSS selector of the element to spotlight. If omitted the bubble
   *  floats centered over the page (useful for intro / outro steps). */
  target?: string;
  /** Short HTML string shown in the bubble. Use <b> around UI terms. */
  caption: string;
  /** Preferred bubble placement relative to the target. */
  placement?: "top" | "bottom" | "left" | "right" | "center";
};

export type Walkthrough = {
  id: string;
  title: string;
  topic: string;
  steps: WalkthroughStep[];
  /** If set, the "Watch the video" card opens this URL in a new tab
   *  instead of starting the in-app overlay (used by Team Setup, which
   *  already has its own full-page walkthrough asset). */
  externalHref?: string;
};

const COMING_SOON = (topic: string): WalkthroughStep[] => [{
  placement: "center",
  caption: `<b>${topic}</b> walkthrough is being wired up.<br/>The team is still scripting each demo step against the real app. Check back soon — in the meantime the <b>Guides</b> on this page cover the same ground.`,
}];

export const WALKTHROUGHS: Record<string, Walkthrough> = {
  "quoting-2-minute-walkthrough": {
    id: "quoting-2-minute-walkthrough",
    title: "2-minute quote walkthrough",
    topic: "Quoting",
    steps: [
      {
        page: "Marketplace",
        target: "[data-wt-nav='Marketplace']",
        placement: "right",
        caption: "Every new quote starts here. Click <b>Marketplace</b> on the sidebar to open the product shelf.",
      },
      {
        page: "Marketplace",
        target: "[data-wt='marketplace-heading']",
        placement: "bottom",
        caption: "This is Marketplace. Pick a line of business and we'll take you straight into that carrier's intake — no stop at a separate &ldquo;new quote&rdquo; button.",
      },
      {
        page: "Marketplace",
        target: "[data-wt='marketplace-products']",
        placement: "top",
        caption: "Each tile is a product — <b>Contractor GL</b>, <b>Workers' Comp</b>, <b>BOP</b>, <b>Builders Risk</b>, <b>Commercial Auto</b>, <b>Bonds</b>. Tap the one you're quoting.",
      },
      {
        page: "Marketplace",
        target: "[data-wt-product='Contractor General Liability']",
        placement: "bottom",
        caption: "For example, <b>Contractor General Liability</b> opens the carrier's GL intake in a new tab. Fill in the insured, address, and effective date — Norbielink <b>pre-fills</b> from the client record if the business already exists.",
      },
      {
        page: "Marketplace",
        target: "[data-wt-nav='Quotes']",
        placement: "right",
        caption: "Once you submit, carrier-appetite-matched indications land in your <b>Quotes</b> tab within a few seconds. Open any to continue the full application, bind, or compare side-by-side. You're done.",
      },
    ],
  },

  "quoting-side-by-side-compare": {
    id: "quoting-side-by-side-compare",
    title: "Side-by-side quote compare",
    topic: "Quoting",
    steps: COMING_SOON("Side-by-side quote compare"),
  },
  "endorsements-walkthrough": {
    id: "endorsements-walkthrough",
    title: "Endorsement walkthrough",
    topic: "Endorsements",
    steps: COMING_SOON("Endorsement"),
  },
  "claims-intake-walkthrough": {
    id: "claims-intake-walkthrough",
    title: "Claim intake walkthrough",
    topic: "Claims",
    steps: COMING_SOON("Claim intake"),
  },
  "payments-invoice": {
    id: "payments-invoice",
    title: "Paying an invoice",
    topic: "Payments",
    steps: COMING_SOON("Paying an invoice"),
  },
  "loss-runs-demo": {
    id: "loss-runs-demo",
    title: "Loss run request demo",
    topic: "Loss Runs",
    steps: COMING_SOON("Loss run request"),
  },
  "team-setup-walkthrough": {
    id: "team-setup-walkthrough",
    title: "Team setup walkthrough",
    topic: "Users & Admins",
    steps: [], // Not used — externalHref opens the pre-existing page instead.
    externalHref: "/team-setup-walkthrough/index.html",
  },
  "certificates-90s": {
    id: "certificates-90s",
    title: "Issue your first COI in 90 seconds",
    topic: "Certificates (COIs)",
    steps: COMING_SOON("COI issue"),
  },
  "renewals-cycle": {
    id: "renewals-cycle",
    title: "Renewal cycle overview",
    topic: "Renewals",
    steps: COMING_SOON("Renewal cycle"),
  },
  "appetite-check-demo": {
    id: "appetite-check-demo",
    title: "Appetite check demo",
    topic: "Appetite & Markets",
    steps: COMING_SOON("Appetite check"),
  },
  "appetite-product-overview": {
    id: "appetite-product-overview",
    title: "Product line overview",
    topic: "Appetite & Markets",
    steps: COMING_SOON("Product line overview"),
  },
  "reports-monthly": {
    id: "reports-monthly",
    title: "Monthly reporting walkthrough",
    topic: "Reports & Commissions",
    steps: COMING_SOON("Monthly reporting"),
  },
};
