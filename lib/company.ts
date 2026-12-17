/** Who runs the company and how it works: shown on the home page and on /about. */

export const DIRECTORS = [
  {
    name: "Aniket Subudhi",
    role: "Director & CEO",
    focus: "Product and strategy",
    linkedin: "https://www.linkedin.com/in/aniket-subudh1/",
    image: "/directors/aniket.png",
    accent: "#3b82f6",
  },
  {
    name: "Basir Khan",
    role: "Director & CTO",
    focus: "Architecture and engineering",
    linkedin: "https://www.linkedin.com/in/basirkhan418/",
    accent: "#8b5cf6",
  },
  {
    name: "Swagat Dash",
    role: "Director & COO",
    focus: "Operations and delivery",
    linkedin: "https://www.linkedin.com/in/swagatdash15/",
    accent: "#10b981",
  },
] as const;

export const PRINCIPLES = [
  [
    "We own the whole product",
    "Design, engineering, release and support sit in one team, so the people who build a feature also hear how it is used.",
  ],
  [
    "Built for India first",
    "UPI, rupees, Hindi alongside English, and phones that are not new. Our products start from how people here already work.",
  ],
  [
    "We run what we ship",
    "Every product is operated by the people who wrote it. Nothing is handed over to someone else to keep alive.",
  ],
] as const;

export const CONTACT_EMAIL = "hello@devsomeware.com";
