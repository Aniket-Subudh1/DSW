import LegalPage from "@/app/components/site/LegalPage";
import { CONTACT_EMAIL } from "@/lib/company";
import { SITE_CONFIG } from "@/lib/seo";

const LAST_UPDATED = "23 April 2026";

const SECTIONS = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    body: [
      {
        heading: "Agreement to these terms",
        text: "By accessing this website or using our services, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use this website or our services.",
      },
      {
        heading: "Capacity to contract",
        text: "You represent that you are at least 18 years of age and legally authorized to enter into binding agreements for yourself or the entity you represent.",
      },
    ],
  },
  {
    id: "services",
    title: "2. Services",
    body: [
      {
        heading: "Scope of work",
        text: "Services are governed by a project proposal, statement of work, contract, or any other written agreement accepted by both parties. These Terms apply in addition to such agreements.",
      },
      {
        heading: "Service descriptions on this website",
        text: "Any service description on this website is for informational purposes only and does not constitute a binding offer.",
      },
      {
        heading: "Modifications to services",
        text: "We may update, modify, suspend, or discontinue any website feature or service offering at our discretion, subject to commitments already made under signed agreements.",
      },
    ],
  },
  {
    id: "payment",
    title: "3. Payment Terms",
    body: [
      {
        heading: "Payment schedule",
        text: "Payment terms, milestones, due dates, and applicable charges are defined in the relevant agreement, proposal, or invoice.",
      },
      {
        heading: "Invoicing",
        text: "Invoices are issued in accordance with applicable law and must be paid within the agreed time period.",
      },
      {
        heading: "Late payment",
        text: "Delayed payments may result in service pause, delayed delivery, or additional charges where permitted by law and agreed terms.",
      },
      {
        heading: "Refunds",
        text: "Refunds are governed by our Refund Policy and any applicable project-specific agreement.",
      },
    ],
  },
  {
    id: "intellectual-property",
    title: "4. Intellectual Property",
    body: [
      {
        heading: "Ownership transfer on completion",
        text: "Ownership of deliverables transfers only as explicitly stated in the applicable project agreement and after full payment of all dues.",
      },
      {
        heading: "Pre-existing materials",
        text: "Each party retains ownership of its pre-existing intellectual property, tools, templates, and know-how unless otherwise agreed in writing.",
      },
      {
        heading: "Portfolio rights",
        text: "Unless restricted by a confidentiality agreement, we may reference completed work in portfolios and marketing materials.",
      },
      {
        heading: "Website content",
        text: "Website content, branding, and materials are protected by intellectual property laws and may not be copied or reused without prior written permission.",
      },
    ],
  },
  {
    id: "confidentiality",
    title: "5. Confidentiality",
    body: [
      {
        heading: "Mutual confidentiality",
        text: "Both parties agree to keep confidential information private and use it only for legitimate business purposes related to the engagement.",
      },
      {
        heading: "Non-disclosure agreements",
        text: "Where required, parties may execute a separate non-disclosure agreement that will govern confidentiality obligations in more detail.",
      },
    ],
  },
  {
    id: "warranties-liability",
    title: "6. Warranties and Limitation of Liability",
    body: [
      {
        heading: "Service warranty",
        text: "Services are provided using commercially reasonable skill and care, subject to the limitations stated in applicable agreements.",
      },
      {
        heading: "Website disclaimer",
        text: "This website is provided on an as-is and as-available basis without warranties of any kind, to the extent permitted by law.",
      },
      {
        heading: "Limitation of liability",
        text: "To the maximum extent permitted by law, our aggregate liability is limited to the amount paid by the client for the specific services giving rise to the claim, unless otherwise agreed in writing.",
      },
      {
        heading: "Exclusion of consequential damages",
        text: "We are not liable for indirect, incidental, special, punitive, or consequential losses, including loss of profits, revenue, opportunity, or data.",
      },
    ],
  },
  {
    id: "termination",
    title: "7. Termination",
    body: [
      {
        heading: "Termination by either party",
        text: "Either party may terminate services in accordance with the applicable agreement or mutually agreed written terms.",
      },
      {
        heading: "Effect of termination",
        text: "On termination, fees for completed work, approved expenses, and outstanding invoices become immediately due unless stated otherwise in writing.",
      },
      {
        heading: "Survival",
        text: "Provisions that by nature should survive termination, including payment, confidentiality, intellectual property, and liability limitations, will continue to apply.",
      },
    ],
  },
  {
    id: "governing-law",
    title: "8. Governing Law and Dispute Resolution",
    body: [
      {
        heading: "Governing law",
        text: "These Terms are governed by applicable laws of India, unless a different governing law is expressly set in a signed agreement.",
      },
      {
        heading: "Dispute resolution",
        text: "Parties agree to first attempt good-faith resolution through discussion. If unresolved, disputes may be handled through arbitration or courts as provided in the governing agreement.",
      },
      {
        heading: "Jurisdiction",
        text: "For matters not settled by arbitration, competent courts under applicable law will have jurisdiction.",
      },
    ],
  },
  {
    id: "general",
    title: "9. General Provisions",
    body: [
      {
        heading: "Entire agreement",
        text: "These Terms, together with any applicable order form, proposal, contract, or statement of work, form the complete understanding between parties for the subject matter.",
      },
      {
        heading: "Severability",
        text: "If any provision is held invalid, the remaining provisions continue in full force and effect.",
      },
      {
        heading: "Amendments",
        text: "We may update these Terms from time to time. Updated terms will be posted with a revised Last Updated date.",
      },
      {
        heading: "Contact",
        text: "For questions regarding these Terms, please contact hello@devsomeware.com.",
      },
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms and Conditions"
      intro={`These Terms and Conditions govern your use of the DevSomeware website and any services provided by ${SITE_CONFIG.legalName}. Please read them carefully.`}
      updated={LAST_UPDATED}
      sections={SECTIONS}
      closing={`${SITE_CONFIG.legalName} is incorporated under the Companies Act, 2013 of India. These Terms were last updated on ${LAST_UPDATED}. If you have any questions, please contact us at ${CONTACT_EMAIL}.`}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
