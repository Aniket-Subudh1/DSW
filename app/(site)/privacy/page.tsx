import LegalPage from "@/app/components/site/LegalPage";
import { SITE_CONFIG } from "@/lib/seo";

const LAST_UPDATED = "23 April 2026";

const SECTIONS = [
  {
    id: "introduction",
    title: "1. Introduction",
    body: [
      {
        heading: "Purpose",
        text: "This Privacy Policy explains how we collect, use, store, and protect personal information when you visit our website or engage our services.",
      },
      {
        heading: "Your consent",
        text: "By using this website or submitting information to us, you agree to the collection and use of information as described in this policy.",
      },
    ],
  },
  {
    id: "information-collected",
    title: "2. Information We Collect",
    body: [
      {
        heading: "Information you provide",
        text: "We may collect your name, email address, phone number, company details, and any content you submit through forms, messages, or project communication. If you apply for a role, we also collect your resume and the details in your application.",
      },
      {
        heading: "Automatically collected information",
        text: "When you use our website, we may collect technical information such as IP address, device information, browser type, pages viewed, and timestamps.",
      },
      {
        heading: "Website analytics",
        text: "We run our own privacy-friendly analytics to understand how visitors find and use our website: the referring site or campaign, pages viewed, how far pages are scrolled, time spent, and which contact buttons are clicked. It uses no cookies and no advertising trackers. Your IP address is used only to compute an anonymous identifier that changes every day and is never stored. Analytics data is kept for about 13 months. If your browser sends a Do Not Track or Global Privacy Control signal, we do not record analytics for your visit.",
      },
      {
        heading: "Usage logs",
        text: "We may maintain logs for security, abuse prevention, debugging, and service performance monitoring.",
      },
    ],
  },
  {
    id: "how-we-use-information",
    title: "3. How We Use Information",
    body: [
      {
        heading: "Service operations",
        text: "We use collected information to provide services, respond to inquiries, manage projects, and maintain communication with clients and users.",
      },
      {
        heading: "Improvement and analytics",
        text: "We may use information to analyze usage trends, improve website functionality, and enhance the quality of our services.",
      },
      {
        heading: "Compliance",
        text: "We may use and retain information to satisfy legal, accounting, tax, and compliance requirements.",
      },
    ],
  },
  {
    id: "sharing",
    title: "4. Sharing and Disclosure",
    body: [
      {
        heading: "No sale of personal data",
        text: "We do not sell personal information to third parties.",
      },
      {
        heading: "Trusted service providers",
        text: "We may share information with hosting, communication, analytics, and operational vendors where needed to operate our services. Such sharing is limited to legitimate business purposes.",
      },
      {
        heading: "Legal disclosures",
        text: "We may disclose information where required by law, regulation, legal process, or valid governmental request.",
      },
    ],
  },
  {
    id: "retention",
    title: "5. Data Retention",
    body: [
      {
        heading: "Retention period",
        text: "We retain personal information only as long as required for service delivery, legal compliance, dispute resolution, and enforcement of agreements.",
      },
      {
        heading: "Deletion",
        text: "Where feasible and legally permissible, we will delete or anonymize personal information when it is no longer needed.",
      },
    ],
  },
  {
    id: "security",
    title: "6. Data Security",
    body: [
      {
        heading: "Safeguards",
        text: "We implement reasonable technical and organizational safeguards to protect information against unauthorized access, loss, misuse, or alteration.",
      },
      {
        heading: "No absolute guarantee",
        text: "No transmission or storage system is fully secure. While we strive to protect data, we cannot guarantee absolute security.",
      },
    ],
  },
  {
    id: "rights",
    title: "7. Your Rights",
    body: [
      {
        heading: "Access and correction",
        text: "You may request access to personal information we hold about you and request correction of inaccurate or incomplete data.",
      },
      {
        heading: "Deletion and objection",
        text: "You may request deletion of personal information or object to certain processing, subject to legal and contractual obligations.",
      },
    ],
  },
  {
    id: "third-party-links",
    title: "8. Third-Party Links",
    body: [
      {
        heading: "External sites",
        text: "Our website may contain links to third-party websites. We are not responsible for the privacy practices, content, or security of those external sites.",
      },
    ],
  },
  {
    id: "policy-updates",
    title: "9. Policy Updates",
    body: [
      {
        heading: "Changes to this policy",
        text: "We may update this Privacy Policy from time to time. Updated versions will be posted on this page with a revised Last Updated date.",
      },
    ],
  },
  {
    id: "contact",
    title: "10. Contact",
    body: [
      {
        heading: "Privacy inquiries",
        text: "For privacy requests or questions, contact us at hello@devsomeware.com.",
      },
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`This Privacy Policy explains how ${SITE_CONFIG.legalName} collects, uses, and protects personal information you provide to us.`}
      updated={LAST_UPDATED}
      sections={SECTIONS}
      closing={
        "This Privacy Policy is governed by the laws of India. Any disputes arising under this policy shall be subject to the exclusive jurisdiction of the courts of India. DevSomeware reserves the right to update this policy at any time. The “Last updated” date at the top of this page reflects when changes were last made. Continued use of our website after any changes constitutes acceptance of the revised policy."
      }
      other={{ href: "/terms", label: "Terms & Conditions" }}
    />
  );
}
