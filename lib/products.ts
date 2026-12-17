/**
 * The products DevSomeware owns, and the products it engineered for other companies. One list feeds the
 * home page, /products, /partners, the sitemap and the structured data, so they can never disagree.
 * Every line here is stated on the product's own public site or in its repository: no usage numbers,
 * ratings or revenue until there is a source for them. The pictures are cropped to the product for the
 * same reason (the older captures had ratings and traffic figures printed on them).
 */

export type Product = {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  status: string;
  platforms: string;
  summary: string[];
  audience: string;
  features: string[];
  stack: string[];
  url: string;
  links: { label: string; href: string }[];
  image?: string;
  accent: string;
};

export const PRODUCTS: Product[] = [
  {
    slug: "evensquare",
    name: "Evensquare",
    tagline: "Split bills with friends. Settle up on UPI.",
    category: "Shared expenses",
    status: "Live",
    platforms: "Android",
    summary: [
      "Evensquare keeps track of shared expenses for trips, flats and dinners, works out who owes whom, and lets everyone pay back in the UPI app they already use.",
      "It is a ledger and a launcher: it never holds or moves money.",
    ],
    audience: "Friends, flatmates, couples and travel groups in India.",
    features: [
      "Split equally, by exact amounts, percent, shares, or item by item from the bill",
      "Groups with budgets, notes and the fewest payments to settle",
      "Settle up over UPI by payment link, UPI ID or QR code",
      "Scan a bill, or add an expense by typing or speaking in English, Hindi or Hinglish",
      "Any currency, shown in rupees at that day’s rate",
      "Works offline and syncs later; no ads",
    ],
    stack: ["React Native", "Expo", "TypeScript", "Node.js", "Fastify", "MongoDB"],
    url: "https://evensquare.in",
    links: [
      { label: "evensquare.in", href: "https://evensquare.in" },
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=app.squarely",
      },
    ],
    image: "/projects/evensquare.png",
    accent: "#e0344f",
  },
  {
    slug: "aaksharkul",
    name: "Aaksharkul",
    tagline: "Courses, live classes and tests in one place.",
    category: "Learning",
    status: "Pilot",
    platforms: "Web",
    summary: [
      "Aaksharkul is a learning platform for a teacher who sells courses, a coaching or training institute, and a university or college, each in its own workspace.",
      "Its first version ran at one university in late 2026. It is now being opened to institutes and teachers.",
    ],
    audience: "Teachers, coaching and training institutes, universities and colleges.",
    features: [
      "Courses and video lessons",
      "Live classes",
      "Quizzes, assignments and tests",
      "A separate workspace for each teacher or institution",
    ],
    stack: ["Next.js", "React", "TypeScript", "MongoDB", "Redis", "LiveKit"],
    url: "https://lms.devsomeware.com",
    links: [{ label: "lms.devsomeware.com", href: "https://lms.devsomeware.com" }],
    accent: "#10b981",
  },
  {
    slug: "pg-master",
    name: "PG Master",
    tagline: "Run a PG or hostel from your phone.",
    category: "Property management",
    status: "Live",
    platforms: "Android and web",
    summary: [
      "PG Master is management software for PG and hostel owners in India. Rent, tenants, beds, staff and complaints sit in one place, on the owner’s phone and on the web.",
      "Tenants get an app of their own to pay, raise complaints and sign agreements.",
    ],
    audience:
      "Owners of PGs, student hostels, co-living spaces and multi-branch chains, with their wardens and staff.",
    features: [
      "Rent bills, WhatsApp reminders and receipts",
      "Electricity bills worked out from meter readings",
      "Collections, expenses and dues at a glance",
      "Aadhaar checks through DigiLocker, and police verification",
      "Agreements made and signed on the phone",
      "Every empty and occupied bed, live",
      "Tenant complaints, assigned and tracked",
      "Staff logins with their own permissions, and several PGs in one account",
    ],
    stack: ["React Native", "Expo", "NestJS", "PostgreSQL", "Redis", "Next.js"],
    url: "https://pgmaster.in",
    links: [{ label: "pgmaster.in", href: "https://pgmaster.in" }],
    image: "/projects/pgmaster-app.png",
    accent: "#f59e0b",
  },
  {
    slug: "qwiktest",
    name: "QwikTest",
    tagline: "Online exams under your own name.",
    category: "Assessment",
    status: "Live",
    platforms: "Web",
    summary: [
      "QwikTest is white-label online exam software. Coaching institutes, colleges and hiring teams run proctored tests under their own logo and web address.",
      "Students take a test in the browser on any phone or laptop, with nothing to install.",
    ],
    audience: "Coaching institutes, colleges and hiring teams.",
    features: [
      "An AI test maker, and question import from PDF, Word, Excel or photos",
      "Online proctoring with AI cheating detection",
      "Coding tests in C, C++, Java, Python, JavaScript and SQL",
      "Mock test series, reports and leaderboards",
      "Exam Centre Mode for lab computers",
      "Questions in Hindi and other languages",
    ],
    stack: ["React", "Node.js", "Express", "MongoDB", "Redis"],
    url: "https://www.qwiktest.in",
    links: [{ label: "qwiktest.in", href: "https://www.qwiktest.in" }],
    image: "/projects/qwiktest-app.png",
    accent: "#3b82f6",
  },
];

export type PartnerBuild = {
  name: string;
  /** The company that owns the product, as its own site names it. */
  owner: string;
  what: string;
  /** DevSomeware's part in it. */
  role: string;
  stack: string[];
  url: string;
  image: string;
  accent: string;
};

export const PARTNER_BUILDS: PartnerBuild[] = [
  {
    name: "Saveful",
    owner: "Saveful, Australia",
    what: "A food-waste platform whose kitchen app helps households cook with what they already have.",
    role: "We engineered the mobile apps.",
    stack: ["React Native", "NestJS", "MongoDB"],
    url: "https://www.saveful.com",
    image: "/projects/Saveful.png",
    accent: "#3b82f6",
  },
  {
    name: "Artistic",
    owner: "Artistic, Kuwait",
    what: "A platform for booking artists, equipment packages and event planning.",
    role: "We engineered the web platform.",
    stack: ["Next.js", "NestJS", "MongoDB"],
    url: "https://artistic.global",
    image: "/projects/artistic.png",
    accent: "#8b5cf6",
  },
  {
    name: "Jogaad India",
    owner: "M/S DK Corporate Service, Odisha",
    what: "Doorstep services across Odisha: home services, manpower, medical assistance and events.",
    role: "We engineered the website and booking platform.",
    stack: ["Next.js", "MongoDB"],
    url: "https://jogaadindia.com",
    image: "/projects/JogaadIndia.png",
    accent: "#10b981",
  },
  {
    name: "ArtisTec",
    owner: "ArtisTec, Kuwait",
    what: "A software, web and AI studio.",
    role: "We built the company’s website.",
    stack: ["Next.js", "TypeScript"],
    url: "https://www.artistec.co",
    image: "/projects/artistec.png",
    accent: "#6366f1",
  },
  {
    name: "GT Tech",
    owner: "GT Tech",
    what: "An Industry 4.0 engineering company: AR and VR, robotics and automation.",
    role: "We built the company’s website.",
    stack: ["Next.js", "MongoDB"],
    url: "https://thegttech.com",
    image: "/projects/gttech.png",
    accent: "#f59e0b",
  },
];

export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
