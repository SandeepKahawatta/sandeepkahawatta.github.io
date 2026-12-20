/**
 * Content for the Client Edition sections.
 *
 * Typed, empty shapes for now: later steps fill these in. Never invent facts;
 * anything not yet known is left out (the field is optional or unset), and whatever
 * renders it prints nothing: no placeholder text ever reaches the page.
 */

import trafficImage from '../assets/projects/traffic-research.webp';

export interface EditionImage {
  src: string;
  /** Required: describe what the image shows. */
  alt: string;
  /** Responsive candidates, e.g. "/a-720.webp 720w, /a-1440.webp 1440w". */
  srcSet?: string;
  /** Intrinsic size of `src` (stops layout shift). */
  width?: number;
  height?: number;
  /** A concept illustration (AI-generated), not a screenshot: printed with an honest label. */
  illustration?: boolean;
}

/** A picture built by scripts/build-project-shots.mjs: public/images/projects/<id>/<id>-<w>.webp */
const projectPicture = (
  id: string,
  widths: [number, number],
  height: number,
  alt: string,
  illustration = false
): EditionImage => {
  const url = (w: number) => `/images/projects/${id}/${id}-${w}.webp`;
  const [small, large] = widths;
  return {
    src: url(large),
    srcSet: `${url(small)} ${small}w, ${url(large)} ${large}w`,
    width: large,
    height,
    alt,
    ...(illustration ? { illustration: true } : {}),
  };
};

/** What kind of work a project was: drives the fact-box line. Leave unset until it is known. */
export type ProjectKind = 'client' | 'product' | 'academic' | 'personal';

/** A project on the Case Board. Every project opens a case article. */
export interface Project {
  id: string;
  /** Official project name (also the article title and analytics key). */
  title: string;
  /** Small label above the headline, e.g. its category. */
  kicker: string;
  /** Badge on the clipping, e.g. "PRODUCTION". */
  tag?: string;
  /** Sandeep's role on the project. Unset = no role is printed (never guessed). */
  role?: string;
  /** Newspaper-style heading printed on the clipping. */
  headline: string;
  /** Italic standfirst under the headline. */
  deck?: string;
  /** Short clipping copy: 25 words at most (about two lines on a desktop clipping). */
  summary: string;
  /**
   * The case article. Every part is optional and hidden when empty (never a placeholder).
   * A project with `brief` AND (`result` OR `figures`) gets the FULL spread, any other the COMPACT one.
   */
  /** THE BRIEF: what the client needed. */
  brief?: string;
  /**
   * WHAT WE BUILT: the solution. Falls back to `summary` in the article when unset.
   * A long write-up is a short lede here plus `highlights` (max 5), never a wall of paragraphs.
   */
  built?: string;
  /** Up to 5 short bullets, printed under "Highlights" after the lede in `built`. */
  highlights?: string[];
  /** One closing line about how it is deployed (printed after the highlights). */
  infra?: string;
  /** THE RESULT: outcome text. Leave unset until it is a real outcome: nothing is printed without it. */
  result?: string;
  /** "By the numbers": real figures only. */
  figures?: ResearchStat[];
  /** Client / commissioner, used when `kind` is 'client'. */
  client?: string;
  kind?: ProjectKind;
  /** Extra line after the kind, e.g. "Final-year research, SLIIT". */
  kindDetail?: string;
  /** e.g. "Ongoing". Unset = no Status row. */
  status?: string;
  /** e.g. "6 weeks". Unset = no Timeline row. */
  timeline?: string;
  /** Year shown in the byline. Unset = not printed. */
  year?: string;
  stack: string[];
  /**
   * A REAL screenshot of this project, or leave unset: the clipping and the article then print the
   * typographic plate instead (see the image audit above `projects`). Never an AI mock-up.
   */
  image?: EditionImage;
  /** The one big word on the typographic plate. Defaults to the first word of `title`. */
  plateWord?: string;
  liveUrl?: string;
  repoUrl?: string;
  /** More than one repository (labelled). Printed after `repoUrl`. */
  repos?: { label: string; url: string }[];
  /** Main-board clippings come from `caseBoard.main`; archive items get a small one; research is read from the AI Desk. */
  placement: 'lead' | 'secondary' | 'archive' | 'research';
}

/** A headline number on the AI Desk. */
export interface ResearchStat {
  value: string;
  label: string;
}

/** Research (printed on the AI Desk, Step 5). Not yet published: no "published" or "peer" wording anywhere. */
export interface ResearchEntry {
  id: string;
  org: string;
  role: string;
  summary: string;
  stack: string[];
  link?: string;
  kicker: string;
  headline: string;
  stats: ResearchStat[];
  /** The "what it means for you" line aimed at a client. */
  clientAngle: string;
  image: EditionImage;
  /** Red rubber stamp on the clipping. */
  stamp: string;
  /** Opens the case article with the same id (`projects`). */
  cta: { label: string };
}

/** A commissionable service (Classified Display). */
export interface Service {
  id: string;
  title: string;
  description: string;
  /** The "receipt": proof it has been done, e.g. a shipped project. */
  receipt: string;
  /** Printed as "From <price>". Leave unset until it is a real figure: no price is printed. */
  price?: string;
  /** Inverted (ink background) display ad. */
  inverted?: boolean;
}

/** One phase of "how your project goes from brief to launch". */
export interface ProcessStep {
  id: string;
  /** Roman numeral shown large, e.g. "I". */
  numeral: string;
  phase: string;
  title: string;
  description: string;
  /** The "YOU GET:" line: what the client holds at the end of this stage. */
  youGet: string;
  /** e.g. "1 week". Leave unset until it is a real figure: no chip is rendered without it. */
  duration?: string;
  colour: 'cyan' | 'magenta' | 'yellow' | 'ink';
}

export interface CrosswordEntry {
  id: string;
  number: number;
  direction: 'across' | 'down';
  clue: string;
  answer: string;
  /** Zero-based grid position of the first letter. */
  row: number;
  col: number;
  /** The shipped project (or research) this answer was used in. */
  projectId: string;
}

/** The Skills Crossword. */
export interface Crossword {
  size: { rows: number; cols: number };
  entries: CrosswordEntry[];
  /** "Also in the toolbox": skills that do not fit the grid. */
  toolbox: string[];
}

/** Hall of Fame / awards and certificates. */
export interface Award {
  id: string;
  title: string;
  issuer: string;
  /** Omitted when the source record carries no year (never invent one). */
  year?: string;
  detail?: string;
}

/** A client testimonial ("Letters to the Editor"). */
export interface Letter {
  id: string;
  /** Which envelope the letter sticks out of. */
  envelope: 'kraft' | 'airmail';
  quote: string;
  author: string;
  role?: string;
  company?: string;
  /** Optional link to the project the letter is about. */
  projectId?: string;
}

/** A link in the nav row. `id` is the section anchor (and scroll-spy target); `page` is its page label. */
export interface NavItem {
  id: string;
  label: string;
  page: string;
}

export const nav: NavItem[] = [
  { id: 'work', label: 'Work', page: 'B1' },
  { id: 'research', label: 'AI Desk', page: 'B4' },
  { id: 'process', label: 'Process', page: 'C1' },
  { id: 'services', label: 'Services', page: 'D1' },
  { id: 'contact', label: 'Contact', page: 'F1' },
];

/** The mobile "Index" panel: the front page, then every nav section. */
export const navIndex: NavItem[] = [{ id: 'front', label: 'Front', page: 'A1' }, ...nav];

/** The red call-to-action button in the nav row. `shortLabel` is used where the bar is tight. */
export const navCta = { label: 'Start a project', shortLabel: 'Start', href: '#contact' };

/** Masthead text used by the condensed sticky bar, and the mobile Index panel title. */
export const brand = { name: 'The Daily Dev', indexTitle: 'The Daily Dev — Index' };

/**
 * Whether the books are open. Drives the red "NOW BOOKING" corner ribbon on the front page:
 * set to false and the ribbon is not rendered at all.
 */
export const availability: boolean = true;

/** The masthead block inside the front-page sheet: date row text, ribbon and skip link. */
export const masthead = {
  /** Text beside the cloud icon in the date row. */
  weather: '100% chance of shipping',
  volume: 'Vol. 404',
  issue: 'Issue No. 1',
  /** Corner ribbon label (only shown while `availability` is true). */
  ribbon: 'Now booking',
  /** First focusable element on the page; jumps past the masthead to the front-page story. */
  skipLabel: 'Skip to content',
};

/** One row of the "in brief" list on the front page. */
export interface BriefRow {
  label: string;
  text: string;
}

export interface ProofStat {
  value: string;
  label: string;
  /** Show the value in red (used for the "Live" stat). */
  accent?: boolean;
}

/** A line in "Inside this edition". `href` must be a real anchor. */
export interface IndexEntry {
  label: string;
  page: string;
  href: string;
}

export interface FrontPageContent {
  kicker: string;
  /** Two headline lines; the second one is struck through. */
  headline: [string, string];
  handwritten: string;
  deck: string;
  byline: { by: string; role: string };
  portrait: { alt: string; caption: string; stamp: [string, string] };
  opening: string;
  brief: BriefRow[];
  continued: { label: string; href: string };
  actions: { primary: { label: string; href: string }; secondary: { label: string; href: string } };
  proofTitle: string;
  proof: ProofStat[];
  indexTitle: string;
  index: IndexEntry[];
}

/**
 * Month the books are open from, e.g. "January 2027". Leave unset until it is real: the
 * "Now booking" ticker item is not shown without it.
 */
export const bookingMonth: string | undefined = undefined;

/** The red label at the left end of the breaking-news strip. */
export const tickerLabel = 'Breaking News';

/** Breaking-news ticker items, in display order. */
export const ticker: string[] = [
  'Elber e-commerce platform live in production',
  'Multi-role LMS ships with real-time chat & anti-fraud QR attendance',
  'Research: AI signal control cuts simulated waiting time by 81.8%',
  ...(bookingMonth ? [`Now booking client projects for ${bookingMonth}`] : []),
];

/** Front page (Page A1). The masthead and date row live in the header, not here. */
export const frontPage: FrontPageContent = {
  kicker: 'Correction · Page A1',
  headline: ['Your app is', 'still a draft'],
  handwritten: '↳ live, with real users.',
  deck:
    'Sandeep Kahawaththa builds web apps, online stores, learning platforms and mobile apps for businesses that need software running for real customers, not stuck in a demo.',
  byline: { by: 'Sandeep Kahawaththa', role: 'Full-stack developer · AI/ML engineer' },
  portrait: {
    alt: 'Portrait of Sandeep Kahawaththa',
    caption: 'Sandeep Kahawaththa, full-stack developer.',
    stamp: ['Verified', 'in production'],
  },
  opening:
    'Plenty of developers can show you a mockup. Fewer can point to software that real customers use every day. Kahawaththa can, and the receipts are printed below.',
  brief: [
    {
      label: 'Live work',
      text: 'An online store taking real orders, an enterprise RFID system for a client, and an LMS with anti-fraud QR attendance.',
    },
    {
      label: 'Full stack',
      text: 'React and Next.js on screen, NestJS and Node.js behind it, React Native for mobile. Sign-in, roles and tests built in.',
    },
    {
      label: 'AI in-house',
      text: 'Final-year research at SLIIT that cut simulated traffic waiting time by 81.8%.',
    },
  ],
  continued: { label: 'Continued on C1: how a brief becomes a launch →', href: '#process' },
  actions: {
    primary: { label: 'Start a project →', href: '#contact' },
    secondary: { label: 'See live work', href: '#work' },
  },
  proofTitle: 'Proof, by the numbers',
  proof: [
    { value: '10+', label: 'Projects shipped' },
    { value: 'Live', label: 'Store, real orders', accent: true },
    { value: 'B2B', label: 'Enterprise client' },
    { value: '81.8%', label: 'AI wait-time cut' },
  ],
  indexTitle: 'Inside this edition',
  index: [
    { label: 'The case board', page: 'B1', href: '#work' },
    { label: 'Special report: the AI desk', page: 'B4', href: '#research' },
    { label: 'How your project is printed', page: 'C1', href: '#process' },
    { label: 'Services & crossword', page: 'D1', href: '#services' },
    { label: 'Wanted: your project', page: 'F1', href: '#contact' },
  ],
};

/**
 * IMAGE AUDIT. Only a real screenshot of the project is printed as a screenshot. Anything else is either
 * labelled as a concept illustration or shown as the typographic plate. Checked by eye:
 *
 *   elber, getrides, lms   REAL screenshots (project-shots-src -> public/images/projects)       -> shown
 *   ceylon, finance, minimed  AI-generated mock-ups: kept, labelled "Concept illustration"
 *                          (other companies' names painted out of the generated files)          -> shown, labelled
 *   rfid-app.webp          AI illustration, garbled UI text                                      -> plate
 *   evoting.webp           AI mock-up showing a US government seal                               -> plate
 *   traffic-research       the real dashboard UI of the research project                         -> shown
 *
 * Rebuild the files with `npm run shots`. To give a project a real picture later: add
 * project-shots-src/<id>.png, add it to REAL in scripts/build-project-shots.mjs and set `image`.
 */
export const projects: Project[] = [
  {
    id: 'getrides',
    title: 'GetRides.co — Bid-Based Vehicle Booking Platform',
    kicker: 'Tourism · Marketplace',
    tag: 'ONGOING · CLIENT WORK',
    role: 'Full-stack developer (team project)',
    kind: 'client',
    client: 'GetRides.co',
    status: 'Ongoing',
    headline: 'Tourists Post the Trip, Drivers Bid for It',
    deck: 'Four rental types, real-time bidding, and contact details kept private until payment is confirmed.',
    summary:
      'A bid-based ride marketplace for tourists: travellers post a trip, verified drivers compete with price offers.',
    built:
      'GetRides.co is a bid-based vehicle-booking marketplace for the tourism market, where tourists post a ride request and drivers compete with price bids. It serves four audiences through the public, client, driver and admin portals.',
    highlights: [
      'Real-time bidding over Socket.io, with a priority-driver window',
      'Contact details hidden until payment is confirmed',
      'Stripe + PayHere payments with webhook auto-confirmation',
      '4 rental types: one-time ride, hourly, day tour, multi-day',
      '38+ pages across public, client, driver and admin portals',
    ],
    infra: 'Deployed on AWS (ECS Fargate + Amplify) behind Cloudflare, with CI/CD via GitHub Actions.',
    figures: [
      { value: '4', label: 'Rental types' },
      { value: '38+', label: 'Pages' },
      { value: '4', label: 'Portals' },
      { value: '2', label: 'Payment gateways' },
    ],
    // The first four are the tags printed on the board clipping; the article fact box prints them all
    stack: [
      'React 18', 'TypeScript', 'Node.js', 'PostgreSQL', 'Express', 'Prisma', 'Redis', 'Socket.io', 'Stripe', 'PayHere',
      'React Router v7', 'TanStack Query', 'Zustand', 'Tailwind CSS', 'AWS ECS Fargate', 'AWS Amplify', 'Cloudflare',
      'GitHub Actions',
    ],
    image: projectPicture(
      'getrides',
      [720, 1440],
      661,
      'Home page of GetRides.co: “Your Ride. Your Price.” over a dark-blue car at an airport, with a trip search bar and a Get Offers button'
    ),
    liveUrl: 'https://getrides.co/',
    placement: 'lead',
  },
  {
    id: 'elber',
    title: 'Elber E-commerce Platform',
    kicker: 'E-commerce',
    tag: 'PRODUCTION',
    role: 'Full-Stack Developer',
    kind: 'client',
    client: 'Elber',
    headline: 'Elber Online Store Goes Live, Takes Real Orders',
    deck: 'Product catalogue, shopping cart and checkout, serving real customers in production.',
    summary:
      'Built on a NestJS RESTful API with Mongoose and Firebase Storage for product media, with a Next.js storefront.',
    built:
      'Developed a production-ready e-commerce platform covering product catalog, shopping cart, and checkout workflows. Built a NestJS RESTful API with Mongoose ORM and integrated Firebase Storage for product media hosting.',
    figures: [{ value: '400+', label: 'Products' }],
    stack: ['NestJS', 'Next.js', 'React', 'MongoDB', 'TypeScript', 'Firebase Storage'],
    image: projectPicture(
      'elber',
      [720, 1440],
      657,
      'Home page of the Elber online store: a red header with search and a cart, a category menu on the left and a Stepper Motors banner with a Motor Catalog button'
    ),
    liveUrl: 'https://www.elber.lk/',
    placement: 'secondary',
  },
  {
    id: 'lms',
    title: 'Learning Management System',
    kicker: 'Education · Web app',
    role: 'Full-Stack Developer',
    kind: 'product',
    headline: 'Multi-Role LMS Ships With Real-Time Chat',
    summary:
      'Separate roles for admins, teachers and students, live chat, and anti-fraud QR attendance with rotating codes.',
    built:
      'A full-featured multi-role learning management system, architected from scratch with Admin, Teacher and Student portals secured by JWT authentication and role-based access control.',
    highlights: [
      'Real-time batch chat over WebSockets and Supabase Realtime',
      'Live bell-icon notification system',
      'Dual-mode anti-fraud QR attendance: rotating codes and camera scanning',
      'Secure timed exams: auto-graded MCQs, manual essay scoring, timer auto-submit',
      'Downloadable PDF certificates and analytics dashboards for attendance and grade insights',
    ],
    figures: [{ value: '3', label: 'Portals' }],
    stack: ['Next.js', 'Supabase', 'WebSockets', 'Chart.js', 'Recharts'],
    image: projectPicture(
      'lms',
      [720, 1440],
      622,
      'Home page of the learning management system: “Start Your Beautiful And Bright Future” over a library bookshelf, with Explore Courses and Access Portal buttons'
    ),
    liveUrl: 'https://learning-management-system-snowy-one.vercel.app/',
    placement: 'secondary',
  },
  {
    id: 'techart-rfid',
    title: 'Techart Solutions — RFID Web App',
    kicker: 'Enterprise RFID',
    tag: 'CLIENT WORK',
    role: 'Developer',
    kind: 'client',
    client: 'Techart Solutions',
    headline: 'Enterprise RFID System Built for Techart Solutions',
    summary:
      'Device configuration, tap processing and a full audit history, integrated with the client’s database.',
    built:
      'Built an enterprise RFID management system covering device configuration, tap processing, and full audit-history management with seamless database integration.',
    stack: ['Laravel', 'MySQL'],
    plateWord: 'RFID',
    repoUrl: 'https://github.com/SandeepKahawatta/rfid-reader',
    placement: 'secondary',
  },
  {
    id: 'traffic-research',
    title: 'Multi-Agent Urban Traffic Signal Optimization',
    kicker: 'Special report · The AI Desk',
    role: 'Final Year Researcher',
    kind: 'academic',
    kindDetail: 'Final-year research, SLIIT',
    year: 'April 2026',
    headline: 'AI That Cut Traffic Waiting Time by 81.8%',
    summary:
      'UQ-RecurrentHGAT pairs graph attention networks with multi-agent reinforcement learning (MAPPO) to adapt traffic signals across a whole city in real time.',
    built:
      'UQ-RecurrentHGAT is a novel AI architecture fusing Heterogeneous Graph Attention Networks (HGAT) with Multi-Agent Proximal Policy Optimization (MAPPO) for real-time adaptive signal control across entire city networks.',
    highlights: [
      'Physically-grounded heterogeneous graph of Lane and Intersection nodes, with static edge attributes for lane-capacity-aware decisions',
      '2-hop residual HGAT with skip connections to prevent over-smoothing, plus a GRU temporal memory module',
      'Bayesian epistemic uncertainty via vectorized Monte Carlo Dropout (K = 20 passes)',
      'P50 inference latency of ~3.17 ms, validating edge-computing deployment viability',
      'Against SUMO actuated baselines: 81.8% less average network waiting time, 62.2% less queue length, 79.7% lower total weighted cost',
    ],
    figures: [
      { value: '\u221281.8%', label: 'Waiting time' },
      { value: '\u221262.2%', label: 'Queue length' },
      { value: '\u221279.7%', label: 'Weighted cost' },
      { value: '~3.17ms', label: 'P50 inference' },
    ],
    stack: ['Python', 'PyTorch', 'PyTorch Geometric', 'GNN', 'MAPPO', 'Flask', 'React', 'Redis', 'Docker', 'SUMO'],
    image: {
      src: trafficImage,
      alt: 'Dashboard of the GNN Optimizer traffic-control system: live queue, speed, emissions and throughput tiles above a queue-length chart and a network speed-flow chart',
      width: 1240,
      height: 613,
    },
    placement: 'research',
  },
  {
    id: 'ceylon-herb-care',
    title: 'Ceylon Herb Care',
    kicker: 'E-commerce',
    role: 'Full-Stack Developer',
    kind: 'academic',
    headline: 'Ceylon Herb Care',
    summary:
      'Seller partnership module: onboarding, sign-in, automated emails and performance reports.',
    built: [
      'Built a Seller Partnership Management Module with onboarding, authentication, automated email notifications and dynamic historical performance reporting.',
      'Developed a comprehensive Order Management System with real-time order-status notifications, multiple payment method support, incomplete-payment alerts and automated invoice generation.',
    ].join('\n\n'),
    stack: ['MongoDB', 'Express', 'React', 'Node.js'],
    image: projectPicture(
      'ceylon-herb-care',
      [720, 1024],
      1024,
      'Concept illustration of a laptop showing an online herbal-products store with a hero banner and a row of best-selling jars',
      true
    ),
    repoUrl: 'https://github.com/SandeepKahawatta/herb-care',
    placement: 'archive',
  },
  {
    id: 'finance-tracker',
    title: 'Personal Finance Tracker',
    kicker: 'Backend · Fintech',
    role: 'Backend Engineer',
    kind: 'academic',
    headline: 'Personal Finance Tracker',
    summary:
      'Income, expenses, budgets and goals, with JWT sign-in and multi-currency support.',
    built:
      'Engineered a backend system for income, expense, budget and goal management with JWT authentication, Currencylayer API multi-currency support, and a Jest / Supertest test suite ensuring production reliability.',
    stack: ['Node.js', 'Express', 'MongoDB', 'JWT', 'Jest', 'Supertest'],
    image: projectPicture(
      'finance-tracker',
      [720, 1024],
      1024,
      'Concept illustration of a desktop monitor showing a personal finance dashboard with budget and savings-growth charts',
      true
    ),
    // Repo https://github.com/SandeepKahawatta/project-SandeepKahawatta returned 404 (private?) on 2026-12-20:
    // no link is printed until it is public.
    placement: 'archive',
  },
  {
    id: 'e-voting',
    title: 'Secure Multilingual E-Voting System',
    kicker: 'Full-stack · Govtech',
    role: 'Full-Stack Developer',
    kind: 'personal',
    headline: 'Secure Multilingual E-Voting System',
    summary:
      'Sinhala, Tamil and English, NIC-based sign-in, one vote per voter, stress-tested for high traffic.',
    built:
      'Developed a Sinhala / Tamil / English e-voting platform with NIC-based authentication, one-vote-per-voter enforcement, and a stress-tested architecture validated for high-traffic resilience.',
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'JWT'],
    plateWord: 'E-Voting',
    repoUrl: 'https://github.com/SandeepKahawatta/Secure_E-voting_System',
    placement: 'archive',
  },
  {
    id: 'minimed',
    title: 'MiniMed — Mobile Health App',
    kicker: 'Mobile · Health',
    role: 'Mobile Developer',
    kind: 'academic',
    headline: 'MiniMed — Mobile Health App',
    summary:
      'An age- and medical-history-based vaccination management app with push notifications for upcoming doses and clinical alerts.',
    built:
      'Developed an age- and medical-history-based Vaccination Management System with push notifications for upcoming doses, user confirmation flows, and allergy and health-condition management with clinical alerts.',
    stack: ['React Native', 'Push Notifications'],
    image: projectPicture(
      'minimed',
      [720, 1024],
      1024,
      'Concept illustration of two phones showing a vaccination calendar with an upcoming flu shot and a notification bell',
      true
    ),
    repos: [
      { label: 'Repo (midwife app)', url: 'https://github.com/SandeepKahawatta/MiniMed-Infant-Healthcare-App-MidwifeInterface' },
      { label: 'Repo (parent app)', url: 'https://github.com/SandeepKahawatta/MiniMed-Infant-Healthcare-App-ParentInterface' },
    ],
    placement: 'archive',
  },
  {
    id: 'fashion-globe',
    title: 'Fashion Globe — Sales Optimisation System',
    kicker: 'Retail · MERN stack',
    kind: 'academic',
    headline: 'Fashion Globe — Sales Optimisation System',
    summary:
      'A customer feedback and loyalty system: product reviews, points tracking, a personalised reward catalogue and seasonal discounts.',
    built:
      'Built a Customer Feedback and Loyalty Management System with product reviews, points tracking, a personalized reward catalog, seasonal discounts, and engagement analytics dashboards.',
    stack: ['MongoDB', 'Express', 'React', 'Node.js'],
    plateWord: 'Fashion',
    repoUrl: 'https://github.com/SandeepKahawatta/sales-optimization-fashion-retail',
    placement: 'archive',
  },
  {
    id: 'cleancity',
    title: 'CleanCity — Smart Waste Collection System',
    kicker: 'Smart waste collection',
    kind: 'academic',
    headline: 'CleanCity — Smart Waste Collection System',
    summary:
      'Administrative features for staff, task assignment, collection scheduling and route optimisation, with operational reporting.',
    built:
      'Designed administrative features for staff management, task assignment, collection scheduling and route optimisation; built reporting frameworks for operational data analysis and performance tracking.',
    stack: ['React', 'Firebase'],
    plateWord: 'Clean',
    repoUrl: 'https://github.com/SandeepKahawatta/clean-city',
    placement: 'archive',
  },
];

/** The kinds of project, as printed in the fact box (the client's own name is used for 'client'). */
export const projectKindLabel: Record<Exclude<ProjectKind, 'client'>, string> = {
  product: 'In-house SaaS product',
  academic: 'Academic project',
  personal: 'Personal project',
};

/** The case article's fixed copy. Everything project-specific comes from `projects` above. */
export const caseArticle = {
  strip: 'The Daily Dev \u00B7 Special Supplement \u00B7 B1',
  close: 'Fold & return',
  closeLabel: 'Close the article and return to the case board',
  by: 'By Sandeep Kahawaththa',
  briefTitle: 'The brief',
  builtTitle: 'What we built',
  highlightsTitle: 'Highlights',
  resultTitle: 'The result',
  numbersTitle: 'By the numbers',
  factsTitle: 'The facts',
  figLabel: 'Fig. 1',
  /** Caption under an AI-generated hero image (honest label). */
  illustrationCaption: 'Concept illustration',
  ctaTitle: 'Want a story like this?',
  ctaButton: 'Start a project \u2192',
  ctaHref: '#contact',
  nextLead: 'Next story:',
  liveLabel: 'Live site',
  repoLabel: 'Repo',
};

/** Moved from the old Field Reports section (data/experience.js) and data/projects.js. */
export const research: ResearchEntry = {
  id: 'traffic-research',
  org: 'SLIIT — AI Research',
  role: 'Final Year Researcher',
  kicker: 'Special report · The AI Desk',
  headline: 'AI That Cut Traffic Waiting Time by 81.8%',
  summary:
    'UQ-RecurrentHGAT combines heterogeneous graph attention networks with multi-agent reinforcement learning (MAPPO) to adapt traffic signals across a whole city network in real time, benchmarked against SUMO’s standard actuated signals.',
  stats: [
    { value: '\u221281.8%', label: 'Waiting time' },
    { value: '\u221262.2%', label: 'Queue length' },
    { value: '~3.17ms', label: 'P50 inference' },
  ],
  clientAngle:
    'What it means for your product: forecasting, recommendations or automation, built by someone who has shipped a model that runs in milliseconds.',
  stack: ['Python', 'PyTorch', 'PyTorch Geometric', 'MAPPO', 'Flask'],
  image: {
    src: trafficImage,
    alt: 'Dashboard of the GNN Optimizer traffic-control system: live queue, speed, emissions and throughput tiles above a queue-length chart and a network speed-flow chart',
  },
  stamp: 'Research',
  cta: { label: 'Read the full report \u2192' },
};

/** Case Board (Page B1) copy. Project clippings come from `projects` above. */
/** The yellow note's id on the red string (its pin is the string's last stop). */
const STICKY_ID = 'sticky';

export const caseBoard = {
  /** The main-board clippings in reading order. */
  main: ['getrides', 'elber', 'lms', 'techart-rfid'],
  kicker: 'Section B1 · Field reports',
  title: 'The Case Board',
  strap: 'Shipped work',
  strapWide: 'follow the red string',
  tapes: {
    red: { lead: 'Breaking', items: ticker },
    yellow: {
      items: ['Stop the presses', 'Now booking client projects', 'All the code that’s fit to commit'],
    },
  },
  actions: { live: 'Visit live site →', fullCase: 'Read the full case →', archiveCase: 'Read more →' },
  /** Small tag on a clipping whose picture is a concept illustration, not a screenshot. */
  illustrationTag: 'Illustration',
  resultLabel: 'Result',
  /**
   * The red string: ONE connected web. Every clipping (and the note) has one pin, at the top edge; the string runs
   * pin to pin, or wraps round a brass tack pushed into bare cork to change direction. Strings are listed in the
   * order they draw in (top line first, the note's string last). Each is straight and taut, sagging 2-5% downward.
   *   tacks[].between: the tack sits in the gap between those two clippings, near the line joining their pins
   *   tacks[].below / .above: it sits in the space under all the first and above all the second clippings, beside `within`
   */
  web: {
    tacks: [
      { id: 'tack-a', between: ['getrides', 'elber'] },
      { id: 'tack-b', below: ['getrides', 'elber'], above: ['lms', 'techart-rfid', STICKY_ID], within: 'tack-a' },
    ],
    /**
     * Two pieces of evidence the strings attach to, one per tack. Each is pinned at its top; if it cannot keep
     * 8px clear of the text at some width it shrinks, and below its smallest size the tack is printed instead.
     * Only words and a portrait: nothing here is a number, a date or a claim that is not on the page already.
     */
    evidence: {
      'tack-a': { kind: 'polaroid', caption: 'S. Kahawaththa — on every case' },
      'tack-b': { kind: 'card', kicker: 'Common link', line: 'One developer. Every case.' },
    } as Record<string, { kind: 'polaroid'; caption: string } | { kind: 'card'; kicker: string; line: string }>,
    strings: [
      ['getrides', 'tack-a'],
      ['tack-a', 'elber'],
      ['tack-a', 'tack-b'],
      ['tack-b', 'techart-rfid'],
      ['techart-rfid', 'lms'],
      ['tack-b', STICKY_ID],
    ] as [string, string][],
  },
  sticky: {
    id: STICKY_ID,
    lead: 'Next headline:',
    emphasis: 'your project.',
    cta: '→ send the brief',
    href: '#contact',
  },
  archive: {
    label: 'More from the archive',
    link: {
      label: 'Browse the full archive on GitHub →',
      href: 'https://github.com/SandeepKahawatta?tab=repositories',
    },
  },
};

/** "Commission the Engineer" (#services): four classified display ads. */
export const servicesSection = {
  kicker: 'Section D1 \u00B7 Classified display',
  title: 'Commission the Engineer',
  strap: 'Four services, each with a receipt from the archive.',
  listLabel: 'Services you can commission',
  receiptLabel: 'RECEIPT:',
  priceLead: 'From',
  crosswordTitle: 'The Skills Crossword',
  crosswordStrap: 'Solved in blue ink. Every answer was used in a shipped project.',
  across: 'Across',
  down: 'Down',
  toolboxLead: 'Also in the toolbox:',
  toolboxTail: { label: 'Full list in the CV \u2192', href: '/resume.pdf' },
  hallTitle: 'Hall of Fame',
  horoscope: {
    title: 'Engineering Horoscope',
    tag: 'Satire',
    text: 'Today: your div will center perfectly on the first try. A deployment will succeed without warnings. Expect good fortune in code reviews.',
  },
};

export const services: Service[] = [
  {
    id: 'web',
    title: 'Web Apps & Online Stores',
    description: 'React, Next.js and NestJS products with sign-in, payments and admin dashboards.',
    receipt: 'Elber, live',
  },
  {
    id: 'mobile',
    title: 'Mobile Apps',
    description: 'React Native apps for iOS and Android from one codebase, with reminders and offline-friendly screens.',
    receipt: 'MiniMed',
  },
  {
    id: 'api',
    title: 'APIs & Backends',
    description: 'Secure REST APIs with role-based access, real-time WebSockets and tests with Jest.',
    receipt: 'Techart RFID',
  },
  {
    id: 'ai',
    title: 'AI Features',
    description: 'Forecasting, recommendations and automation added to an existing product.',
    receipt: '\u221281.8% wait time',
    inverted: true,
  },
];

/** The card that takes a lazy section's place when its code would not load (components/SectionBoundary.jsx). */
export const sectionError = {
  title: "This page didn't print.",
  retry: 'Retry \u2192',
  /** From the second failed retry: a fresh page is the only thing left to try. */
  reload: 'Reload the page \u2192',
  /** Only on an overlay (the case article), which has nothing to fall back to. */
  dismiss: 'Close',
};

/** "Stop the presses." (#process): four colour plates, brief to launch. */
export const processSection = {
  kicker: 'Section C1',
  title: 'Stop the presses.',
  deck: 'How your project goes from brief to launch, one colour plate at a time.',
  listLabel: 'The four stages of a project',
};

/**
 * The closing call to action of the press run. `weeks` is the typical brief-to-launch
 * range, e.g. "4\u20136". Leave it unset until it is a real figure: the note is not
 * rendered without it.
 */
export const processCta: { label: string; href: string; weeks?: string } = {
  label: 'Start the press run \u2192',
  href: '#contact',
};

export const processSteps: ProcessStep[] = [
  {
    id: 'brief',
    numeral: 'I',
    phase: 'Plate C \u00B7 The copy desk',
    title: 'Brief & scope',
    description:
      'A call, then a written scope: features, timeline and pricing terms for you to sign off.',
    youGet: 'A written scope you sign off',
    colour: 'cyan',
  },
  {
    id: 'design',
    numeral: 'II',
    phase: 'Plate M \u00B7 Typesetting',
    title: 'Design & architecture',
    description: 'Screens and a data plan, approved by you before any code is written.',
    youGet: 'Screens and a data plan, approved before any code',
    colour: 'magenta',
  },
  {
    id: 'build',
    numeral: 'III',
    phase: 'Plate Y \u00B7 The press run',
    title: 'Build in weekly runs',
    description: 'A working link to review every week. You see proofs, not promises.',
    youGet: 'A working link to review every week',
    colour: 'yellow',
  },
  {
    id: 'launch',
    numeral: 'IV',
    phase: 'Plate K \u00B7 Distribution',
    title: 'Launch & handover',
    description: 'Deployment, documentation and a period of fixes after launch.',
    youGet: 'The deployed app, documentation and post-launch fixes',
    colour: 'ink',
  },
];
/**
 * The Skills Crossword. The grid is GENERATED from `entries` (see
 * components/edition/ServicesSheet.jsx), never hand-placed.
 *
 *   row 0  . . . N . . . .      1 down  NEST
 *   row 1  . . N E X T . .      2 across NEXT
 *   row 2  . . . S . . . .      3 across PYTORCH
 *   row 3  . P Y T O R C H      4 down  REACT
 *   row 4  . . . . . E . .      5 across API
 *   row 5  . . . . . A P I      6 across JWT
 *   row 6  . . . . . C . .
 *   row 7  . . . J W T . .
 */
export const crossword: Crossword = {
  size: { rows: 8, cols: 8 },
  entries: [
    { id: 'nest', number: 1, direction: 'down', answer: 'NEST', row: 0, col: 3, projectId: 'elber',
      clue: 'Backend framework running Elber\u2019s API (4)' },
    { id: 'next', number: 2, direction: 'across', answer: 'NEXT', row: 1, col: 2, projectId: 'elber',
      clue: 'Framework behind the Elber storefront (4)' },
    { id: 'pytorch', number: 3, direction: 'across', answer: 'PYTORCH', row: 3, col: 1, projectId: 'traffic-research',
      clue: 'Library that trained the traffic-signal AI (7)' },
    { id: 'react', number: 4, direction: 'down', answer: 'REACT', row: 3, col: 5, projectId: 'ceylon-herb-care',
      clue: 'UI library behind Ceylon Herb Care and the e-voting system (5)' },
    { id: 'api', number: 5, direction: 'across', answer: 'API', row: 5, col: 5, projectId: 'finance-tracker',
      clue: 'What the finance tracker exposes to its app (3)' },
    { id: 'jwt', number: 6, direction: 'across', answer: 'JWT', row: 7, col: 3, projectId: 'lms',
      clue: 'Token that guards role-based access in the LMS (3)' },
  ],
  toolbox: [
    'TypeScript', 'React Native', 'Express', 'Laravel', 'MySQL', 'Firebase',
    'Redis', 'Supabase', 'Docker', 'WebSockets', 'Jest', 'Figma',
  ],
};
/**
 * Awards, certificates and education (Hall of Fame, Step 6).
 * Moved from the old "Academic Annals" / "Hall of Fame" sidebar (data/profile.js).
 */
export const awards: Award[] = [
  {
    id: 'idealize-2024',
    title: 'Educational Achievement Certificate — IDEALIZE 2024 (Open Category Teams)',
    issuer: 'AIESEC in University of Moratuwa',
    year: '2024',
  },
  {
    id: 'python-beginners',
    title: 'Python for Beginners Certificate',
    issuer: 'CODL, University of Moratuwa',
  },
  {
    id: 'python-programming',
    title: 'Python Programming E-Certificate',
    issuer: 'CODL, University of Moratuwa',
  },
  {
    id: 'bsc-sliit',
    title: 'BSc (Hons) in Information Technology Specialization in Software Engineering',
    issuer: 'Sri Lanka Institute of Information Technology (SLIIT)',
    year: '2022 – 2026',
    detail: 'Education',
  },
];

/**
 * Client letters ("Letters to the Editor", Section E1). Leave this empty until real quotes
 * arrive: with no real letter the letters block and its heading are not rendered at all
 * (the section becomes "Contact the Desk"). A letter is only printed if it has a real
 * quote AND a real author. Never invent a quote, a name or a company.
 *
 * Example entry:
 *   { id: 'letter-1', envelope: 'kraft', quote: '...', author: '...', role: '...', company: '...' }
 */
export const letters: Letter[] = [];

/**
 * THE contact email: the one place the address is written. Everything reads it from here: the contact tabs and
 * the telegram form's mailto, the footer, the crash notice (ErrorBoundary), the static shell's "Late edition"
 * failsafe, and the JSON-LD in index.html (the {{CONTACT_EMAIL}} token, filled in by vite.config.js).
 * Only files that cannot import it carry a typed copy: README.md and design-reference/ (not shipped).
 */
export const contact = {
  email: 'sandeep@sandeepkahawatta.me',
  /**
   * The contact form's delivery settings. `formKey` is a Web3Forms access key: it is public by design (it ships
   * in the page), so it is restricted to this site's domain in the Web3Forms dashboard, not hidden.
   */
  formKey: '9489a7bf-dc74-4ad7-9016-a458c0804236',
  formEndpoint: 'https://api.web3forms.com/submit',
};

/** A tear-off tab on the Wanted poster. `kind` picks the contact detail from the profile. */
export interface ContactTab {
  id: string;
  kind: 'email' | 'linkedin' | 'phone' | 'github';
  /** Short label for the link types that print a name instead of the detail itself. */
  label?: string;
  /** Print this tab tilted, as if half torn. */
  tilted?: boolean;
}

/** "Letters to the Editor" (#contact): letters, Wanted poster, telegram form. */
export const contactSection = {
  /** Heading when at least one real letter exists (Section E1). */
  withLetters: {
    kicker: 'Section E1',
    title: 'Letters to the Editor',
    strap: 'What clients write in, and how to write back.',
  },
  /** Heading when there are no real letters yet (Section F1, the Wanted poster's own section). */
  noLetters: {
    kicker: 'Section F1 \u00B7 Wanted',
    title: 'Contact the Desk',
    strap: 'Tear off a tab or send a telegram. Replies within 24 hours.',
  },
  lettersLabel: 'Letters from clients',
  airmailLabel: 'Par avion \u00B7 By air mail',
  stampLabel: 'Postage stamp',
  postmarkLabel: 'Postmark',
  wanted: {
    section: '\u2014 SECTION F1 \u2014',
    title: 'Wanted',
    subtitle: 'Businesses with an app worth shipping',
    line: 'Last seen with a half-built prototype and a launch date. Approach with a brief.',
    reward: 'Reward: software your customers actually use',
    note: 'Replies within 24 hours, with a scope, a price range and a timeline. Tear off a tab below.',
    tabsLabel: 'Tear-off contact tabs',
  },
  /** Tab order. The gap after the second tab is the one that has already been torn off. */
  tabs: [
    { id: 'email', kind: 'email' },
    { id: 'linkedin', kind: 'linkedin', label: 'LinkedIn \u2197' },
    { id: 'gap', kind: 'gap' },
    { id: 'phone', kind: 'phone', tilted: true },
    { id: 'github', kind: 'github', label: 'GitHub \u2197' },
  ] as Array<ContactTab | { id: string; kind: 'gap' }>,
  telegram: {
    ariaLabel: 'Project enquiry telegram',
    title: 'Telegram',
    meta: ['Priority', 'Reply within 24h'],
    toLabel: 'To:',
    toName: 'Sandeep Kahawaththa, The Daily Dev',
    fields: {
      from: { label: 'From', placeholder: 'Your name' },
      email: { label: 'Your email', placeholder: 'you@company.com' },
      company: { label: 'Company', placeholder: 'Company name' },
      project: { label: 'Project type' },
      budget: { label: 'Budget (any currency)', placeholder: 'e.g. LKR 300,000, $2,000 or not sure yet' },
      timeline: { label: 'Timeline (optional)' },
      message: { label: 'Message', placeholder: 'What are you building STOP When must it launch STOP' },
    },
    projectTypes: ['Web app', 'Online store', 'Mobile app', 'AI feature', 'Not sure'],
    /** The optional Timeline select. The first, empty option is the "no answer" choice. (Budget is free text.) */
    unanswered: '\u2014 Choose \u2014',
    timelines: ['ASAP', '1\u20133 months', 'Later'],
    submit: 'Send telegram \u2192',
    /** Shown under the form, and while the visitor is typing. */
    note: 'Goes straight to Sandeep\u2019s inbox. Nothing is stored on this site.',
    /** Email subject: {name} is the visitor's name. */
    subject: 'New brief from {name} \u2014 The Daily Dev',
    /** The three states of the send. Change the promise in `success.line` here. */
    sending: 'Sending to press\u2026',
    success: {
      stamp: 'FILED.',
      line: 'Your brief is on the editor\u2019s desk. Reply within one working day.',
    },
    error: {
      title: 'Didn\u2019t go through.',
      line: 'Nothing you typed is lost. Send it by email instead, or copy it and send it any way you like.',
      mailto: 'Email it instead',
      copy: 'Copy message',
      copied: 'Copied',
      copyFailed: 'Copy failed. Select the text and copy it by hand.',
    },
  },
};

/** A footer index link. `href` must be a real anchor. */
export interface FooterLink {
  label: string;
  href: string;
}

/**
 * The CV download. Flip to true ONLY when public/resume.pdf is the new CV: no "Published", no "Expected",
 * no "Collage", no dead links, no References. While false, every link to the file is hidden (the footer's
 * Print Edition box and the crossword's "Full list in the CV"); the file itself stays in public/.
 * (Checked 2026-12-20: the file is still the OLD CV, so this is false.)
 */
export const cvAvailable = false;

/** Footer (Step 8 + Fix 8A). Index links, client CTA, social labels and the Print Edition box. */
export const footerSection = {
  /** Same order as the nav row, led by the front page. */
  index: [
    { label: 'Front Page', href: '#front' },
    { label: 'Work \u2014 The Case Board', href: '#work' },
    { label: 'AI Desk', href: '#research' },
    { label: 'Process', href: '#process' },
    { label: 'Services', href: '#services' },
    { label: 'Contact', href: '#contact' },
  ] as FooterLink[],
  /** Client call to action above the cut line. The email itself comes from `contact.email` above. */
  cta: {
    headline: 'Have a project worth printing?',
    button: 'Start a project \u2192',
    href: '#contact',
  },
  social: {
    github: 'GitHub Repository',
    linkedin: 'LinkedIn Registry',
    email: 'Letter to Editor',
  },
  backToTop: {
    label: 'Back to top',
    link: 'Back to front page \u2191',
    href: '#front',
  },
  printEdition: {
    title: 'Print Edition',
    note: 'Recruiters: take the full record with you',
    cta: 'Download CV',
  },
};
