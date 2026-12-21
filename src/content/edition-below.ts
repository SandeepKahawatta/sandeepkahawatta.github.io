/**
 * Content for the sections BELOW the fold (the case board, the AI desk, the press run, services, contact, the
 * footer) and the case article. Split from edition.ts so that it ships in the lazy chunk that holds those sections
 * (components/edition/BelowFold.jsx) and not in the first bundle: the front page only needs edition.ts.
 * The shapes (types) stay in edition.ts. Same rules: never invent facts; unknown = left out.
 */

import type { EditionImage, ProjectKind, Project, ResearchEntry, Service, ProcessStep, Crossword, Award, Letter } from './edition';

import { remoteLine, ticker } from './edition';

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

/** The research dashboard screenshot (public/images/projects/traffic-research/, built by `npm run shots`). */
const trafficPicture = projectPicture(
  'traffic-research',
  [720, 1240],
  613,
  'Dashboard of the GNN Optimizer traffic-control system: live queue, speed, emissions and throughput tiles above a queue-length chart and a network speed-flow chart'
);

/** The research project's stack, shared by its case page and the AI Desk. */
const trafficStack = ['PyTorch', 'SUMO', 'React', 'FastAPI', 'Redis'];

/**
 * IMAGE AUDIT. Only a real screenshot of the project is printed as a screenshot. Anything else is either
 * labelled as a concept illustration or shown as the typographic plate. Checked by eye:
 *
 *   elber, getrides, lms   REAL screenshots (project-shots-src -> public/images/projects)       -> shown
 *   ceylon, finance, minimed  AI-generated mock-ups: kept, labelled "Concept illustration"
 *                          (other companies' names painted out of the generated files)          -> shown, labelled
 *   rfid-app.webp          AI illustration, garbled UI text                                      -> plate
 *   evoting.webp           AI mock-up showing a US government seal                               -> plate
 *   traffic-research       the real dashboard UI of the research project (copied by `npm run shots`) -> shown
 *
 * Rebuild the files with `npm run shots`. To give a project a real picture later: add
 * project-shots-src/<id>.png, add it to REAL in scripts/build-project-shots.mjs and set `image`.
 */
export const projects: Project[] = [
  {
    id: 'getrides',
    indexable: true,
    title: 'GetRides.co — Bid-Based Vehicle Booking Platform',
    shortTitle: 'Bid-Based Ride Marketplace in Sri Lanka – GetRides.co',
    seo: {
      description:
        'A bid-based ride marketplace for Sri Lanka: travellers post a trip and verified drivers compete with offers. Backend and payments case study.',
    },
    kicker: 'Tourism · Marketplace',
    tag: 'ONGOING · CLIENT WORK',
    role: 'Full-stack developer (team project)',
    kind: 'client',
    client: 'GetRides.co',
    status: 'Ongoing',
    year: '2026',
    timeline: '6 months',
    headline: 'Tourists Post the Trip, Drivers Bid for It',
    deck: 'Four rental types, real-time bidding, and contact details kept private until payment is confirmed.',
    summary:
      'A bid-based ride marketplace for tourists: travellers post a trip, verified drivers compete with price offers.',
    brief:
      'Travellers and local clients in Sri Lanka needed a fairer way to book drivers. The client wanted a marketplace that replaces fixed pricing with competition: post a trip, receive offers from verified drivers, choose the best one.',
    built:
      'GetRides.co is a bid-based vehicle-booking marketplace for the tourism market, where tourists post a ride request and drivers compete with price bids. It serves four audiences through the public, client, driver and admin portals.',
    highlightsTitle: 'My part',
    highlights: [
      'The bid-based backend: trip posting, real-time offers from drivers, and accepting an offer',
      'Payment integration workflows',
      'Contact details kept private until payment is confirmed',
    ],
    infra: 'Deployed on AWS (ECS Fargate + Amplify) behind Cloudflare, with CI/CD via GitHub Actions.',
    result: 'Live at getrides.co, with driver onboarding and provider approvals running.',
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
    indexable: true,
    title: 'Elber E-commerce Platform',
    shortTitle: 'Elber.lk Online Store – Next.js & NestJS E-commerce',
    seo: {
      description:
        'Production e-commerce store for Elber.lk: a Next.js storefront and NestJS API serving a 400+ product catalogue of engineering and maker parts.',
    },
    kicker: 'E-commerce',
    tag: 'PRODUCTION',
    role: 'Full-stack developer (client work)',
    kind: 'client',
    client: 'Elber',
    year: '2025',
    timeline: '6 months',
    headline: 'Elber Online Store Goes Live, Takes Real Orders',
    deck: 'Product catalogue, shopping cart and checkout, serving real customers in production.',
    summary:
      'Built on a NestJS RESTful API with Mongoose and Firebase Storage for product media, with a Next.js storefront.',
    brief:
      'Elber needed a commercial, production-ready online store to sell its catalogue of engineering and maker parts, from stepper motors to 3D-printing materials.',
    built:
      'Developed a production-ready e-commerce platform covering product catalog, shopping cart, and checkout workflows.',
    highlights: [
      'Next.js storefront with product catalogue and categories',
      'NestJS REST API with MongoDB; Firebase Storage for product media',
      'Shopping cart and checkout workflow',
      'OAuth sign-in',
    ],
    result: 'Live in production at elber.lk with 400+ products, serving real customers.',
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
    indexable: true,
    title: 'Learning Management System',
    shortTitle: 'White-Label LMS with Secure Exams',
    seo: {
      description:
        'A multi-tenant, white-label LMS with timed online exams, automatic grading, encrypted exam keys and rotating QR attendance. Built with Next.js and Supabase.',
    },
    kicker: 'Education · Web app',
    role: 'Full-stack developer',
    kind: 'product',
    year: '2026',
    timeline: '1 month',
    headline: 'Multi-Role LMS Ships With Real-Time Chat',
    summary:
      'Separate roles for admins, teachers and students, live chat, and anti-fraud QR attendance with rotating codes.',
    brief:
      'Educational institutes needed one platform to run secure online exams and track attendance without manual work, under their own brand.',
    built:
      'A multi-tenant, white-label learning management system with separate portals for admins, teachers and students.',
    highlights: [
      'Multi-tenant, white-label platform with separate roles for admins, teachers and students, plus live chat',
      'Timed exam engine with automatic grading (scheduled with pg_cron)',
      'AES-256-GCM encrypted exam keys and tab-switch detection',
      'Rotating cryptographic QR codes for attendance',
    ],
    result:
      'Became a core product: since September 2026 it is offered to institutes as a white-label SaaS by ACMEVIA.',
    figures: [{ value: '3', label: 'Portals' }],
    stack: ['Next.js', 'TypeScript', 'PostgreSQL (Supabase)', 'Vercel'],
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
    indexable: false,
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
    indexable: true,
    title: 'Multi-Agent Urban Traffic Signal Optimization',
    shortTitle: 'Multi-Agent Traffic Signal Control with Graph Neural Nets',
    seo: {
      description:
        'Graph-neural-network traffic signals with an uncertainty check and safe fallback: 79.7% lower weighted cost than baseline signal controllers in simulation.',
    },
    kicker: 'Special report · The AI Desk',
    role: 'Final-year researcher (group project)',
    kind: 'academic',
    kindDetail: 'Final-year research, SLIIT',
    year: 'April 2026',
    headline: 'AI Traffic Signals That Know When Not to Trust Themselves',
    deck: '81.8% less waiting time than baseline signal controllers, in simulation.',
    summary:
      'A graph-neural-network controller that times traffic signals across a city network, with an uncertainty check and a safe fallback, tested in SUMO simulation.',
    brief:
      'Traffic signals can\u2019t adapt to changing traffic across connected intersections. AI controllers can adapt, but during unusual events like a sudden accident they can be confidently wrong, which can produce unsafe signal timings.',
    built:
      'A group final-year project: a traffic signal controller built on graph neural networks, with an uncertainty check that hands control to a deterministic fallback when it cannot be trusted.',
    highlightsTitle: 'My part',
    highlights: [
      'RecurrentHGAT (PyTorch): a 2-hop residual heterogeneous graph attention network over connected intersections, with a GRU for traffic changes over time',
      'Uncertainty check with Monte-Carlo dropout: when uncertainty passes a calibrated threshold, control hands over to a deterministic fallback controller (safe-fail)',
      'SUMO simulation data pipeline and feature extraction',
      'Real-time monitoring dashboard: React, FastAPI, Redis, SUMO',
    ],
    result:
      'In SUMO simulation, 79.70% lower weighted cost than baseline signal controllers, with lower average delay, shorter queues and less CO\u2082.',
    figures: [
      { value: '\u221281.8%', label: 'Waiting time vs baseline signal controllers, in simulation' },
      { value: '\u221262.2%', label: 'Queue length vs baseline signal controllers, in simulation' },
      { value: '\u221279.7%', label: 'Weighted cost vs baseline signal controllers, in simulation' },
      { value: '~3.17ms', label: 'Inference time per decision (median)' },
    ],
    stack: trafficStack,
    image: trafficPicture,
    placement: 'research',
  },
  {
    id: 'ceylon-herb-care',
    indexable: false,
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
    indexable: false,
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
    indexable: false,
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
    indexable: false,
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
    indexable: false,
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
    indexable: false,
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
  product: 'White-label SaaS product',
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
  ctaHref: '/#contact', // absolute: the popup's address is /case/<id>/, where a bare #contact would point at the wrong page
  nextLead: 'Next story:',
  liveLabel: 'Live site',
  repoLabel: 'Repo',
};

/**
 * The standalone case pages (/case/<id>/) and the hub (/case/): their fixed copy. The project text itself comes from
 * `projects`; the article headings come from `caseArticle` above, so a page reads like the popup. Printed into static
 * HTML at build time by scripts/case-page.mjs (no script is needed to read them).
 */
export const casePage = {
  skip: 'Skip to content',
  breadcrumbLabel: 'Breadcrumb',
  crumbHome: 'The Daily Dev',
  crumbHub: 'Case files',
  mastLabel: 'The Daily Dev, front page',
  themeToNight: 'Switch to night edition (dark mode)',
  themeToDay: 'Switch to day edition (light mode)',
  themeNight: 'Night Ed.',
  themeDay: 'Day Ed.',
  moreTitle: 'More case files',
  readCase: 'Read the case \u2192',
  nextLead: 'Next story:',
  boardLink: 'Back to the case board',
  hubLink: 'All case files',
  barCta: 'Start a project',
  frontLink: 'Front page',
  contactLink: 'Contact',
  newTab: '(opens in a new tab)',
};

/** The hub of case pages, /case/: it lists the indexable cases only. */
export const caseHub = {
  title: 'Web App and E-commerce Case Studies',
  description:
    'Case studies by Sandeep Kahawaththa, a freelance full-stack developer in Sri Lanka: the brief, what was built, the stack and the result.',
  kicker: 'The Daily Dev \u00B7 Special Supplement',
  heading: 'Case files',
  intro: 'Shipped work, told one case at a time: the brief, what I built, the stack and the result.',
};

/** Moved from the old Field Reports section (data/experience.js) and data/projects.js. */
export const research: ResearchEntry = {
  id: 'traffic-research',
  org: 'SLIIT — AI Research',
  role: 'Final-year researcher (group project)',
  kicker: 'Special report · The AI Desk',
  headline: 'AI Traffic Signals That Know When Not to Trust Themselves',
  summary:
    'A graph-neural-network controller that times traffic signals across a city network, with an uncertainty check and a safe fallback, tested in SUMO simulation.',
  stats: [
    { value: '\u221281.8%', label: 'Waiting time vs baseline signal controllers, in simulation' },
    { value: '\u221262.2%', label: 'Queue length vs baseline signal controllers, in simulation' },
    { value: '~3.17ms', label: 'Inference time per decision (median)' },
  ],
  clientAngle:
    'What it means for your product: forecasting, recommendations or automation, built by someone who has shipped a model that runs in milliseconds.',
  stack: trafficStack,
  image: trafficPicture,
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
  /** The hub of case pages: phones only (above 768px it is in the front-page hero instead). */
  allCases: { label: 'All case files \u2192', href: '/case/' },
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
    receipt: '\u221281.8% wait time vs baseline signal controllers, in simulation',
    inverted: true,
  },
];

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
  /** One line for clients abroad, under the heading (the same words as under the front page's buttons). */
  remote: remoteLine,
  /**
   * What clients are told about invoices, printed under the remote line in the contact section. Left empty, nothing is
   * printed (never guess a currency or a payment method).
   */
  invoices: 'Local and international clients welcome. Payment details on the invoice.',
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
      budget: { label: 'Budget (any currency)', placeholder: 'Type your budget if decided' },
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
    { label: 'All case files', href: '/case/' },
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
