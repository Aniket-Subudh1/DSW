import LegalPage from "@/app/components/site/LegalPage";

const LAST_UPDATED = "23 April 2026";

const SECTIONS = [
  {
    id: "overview",
    title: "1. Overview",
    body: [
      {
        heading: "Purpose",
        text: "This Refund Policy defines how cancellations, partial refunds, and full refunds are handled for our services.",
      },
      {
        heading: "Applicability",
        text: "This policy applies to all project and service engagements unless a separate signed agreement states different refund terms.",
      },
    ],
  },
  {
    id: "eligibility",
    title: "2. Refund Eligibility",
    body: [
      {
        heading: "Work completed",
        text: "Fees for work already completed, approved milestones, and delivered assets are generally non-refundable.",
      },
      {
        heading: "Prepaid amounts",
        text: "Unused prepaid amounts may be eligible for refund after adjustment of completed work, committed costs, and applicable taxes.",
      },
      {
        heading: "Custom commitments",
        text: "Any third-party, licensing, infrastructure, or procurement costs incurred specifically for your project are non-refundable.",
      },
    ],
  },
  {
    id: "cancellation",
    title: "3. Cancellation Terms",
    body: [
      {
        heading: "Client cancellation",
        text: "If you cancel a project after confirmation, we will calculate charges for completed scope and committed resources up to the cancellation date.",
      },
      {
        heading: "Service suspension",
        text: "Where work is paused due to delayed approvals, access issues, or overdue payments, refund claims may be limited based on actual effort spent.",
      },
      {
        heading: "Provider cancellation",
        text: "If we cannot continue service for reasons within our control, we will determine a fair refund for any undelivered scope.",
      },
    ],
  },
  {
    id: "process",
    title: "4. Refund Request Process",
    body: [
      {
        heading: "How to request",
        text: "Submit refund requests by email from your registered contact address with project name, invoice reference, and reason for request.",
      },
      {
        heading: "Review timeline",
        text: "Refund requests are reviewed within 7 to 10 business days. We may ask for supporting details before final decision.",
      },
      {
        heading: "Decision communication",
        text: "Approved or rejected status, along with any adjusted amount details, will be shared in writing.",
      },
    ],
  },
  {
    id: "processing",
    title: "5. Refund Processing Timeline",
    body: [
      {
        heading: "Processing time",
        text: "After approval, refunds are initiated within 7 business days. Final credit timing depends on banking and settlement timelines.",
      },
      {
        heading: "Mode of refund",
        text: "Refunds are made to the original payer account or another legally verifiable account held by the same customer.",
      },
    ],
  },
  {
    id: "non-refundable",
    title: "6. Non-Refundable Items",
    body: [
      {
        heading: "Examples",
        text: "Strategy sessions completed, consultation hours consumed, setup costs, urgent work premiums, and completed milestone deliverables are non-refundable unless explicitly stated otherwise.",
      },
    ],
  },
  {
    id: "policy-updates",
    title: "7. Policy Updates",
    body: [
      {
        heading: "Changes",
        text: "We may revise this Refund Policy from time to time. Revised versions are effective when posted on this page.",
      },
    ],
  },
  {
    id: "contact",
    title: "8. Contact",
    body: [
      {
        heading: "Refund support",
        text: "For refund queries, contact hello@devsomeware.com with subject line: Refund Request.",
      },
    ],
  },
];

export default function RefundPage() {
  return (
    <LegalPage
      title="Refund Policy"
      intro={
        "This page explains cancellation, eligibility, and processing timelines for refunds on client projects. It is written in neutral terms and does not depend on any specific payment gateway."
      }
      updated={LAST_UPDATED}
      sections={SECTIONS}
      other={{ href: "/terms", label: "Terms & Conditions" }}
    />
  );
}
