/**
 * Content for the Client Edition sections.
 *
 * Typed, empty shapes for now: later steps fill these in. Never invent facts;
 * anything not yet known is left out (the field is optional or unset), and whatever
 * renders it prints nothing: no placeholder text ever reaches the page.
 */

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

/** What kind of work a project was: drives the fact-box line. Leave unset until it is known. */
export type ProjectKind = 'client' | 'product' | 'academic' | 'personal';

/** A project on the Case Board. Every project opens a case article. */
export interface Project {
  id: string;
  /** Official project name (also the article title and analytics key). */
  title: string;
  /**
   * The case page's search title and H1: it leads with WHAT WAS BUILT ("Bid-Based Ride Marketplace in Sri Lanka
   * – GetRides.co"). Unset = `title`. The build appends " | Sandeep Kahawaththa" only if the whole title stays
   * within 60 characters (scripts/case-page.mjs).
   */
  shortTitle?: string;
  /** SEO fields of the case page (/case/<id>/). The description is hand-written: 70-160 characters. */
  seo?: { description: string };
  /**
   * Should search engines index the case page? true = in the sitemap and listed on /case/; false = the page
   * still exists (the popup links to it) but carries noindex and is left out of the sitemap and the hub.
   * Required, so every project is decided on purpose. Flip to true only when the page has real content.
   */
  indexable: boolean;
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
  /** Label of those bullets when "Highlights" is not accurate, e.g. "My part" on a team project. */
  highlightsTitle?: string;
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

/** One line for clients abroad: where the work is done from and when it overlaps their day. Printed under the front
 * page's calls to action and in the contact section. */
export const remoteLine = 'Remote, worldwide. GMT+5:30 \u2014 overlaps UK/Europe mornings and Australia/Asia afternoons.';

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
  actions: {
    primary: { label: string; href: string };
    secondary: { label: string; href: string };
    /** A plain text link after the two buttons: the hub of case pages (a real link, in the static shell too). */
    tertiary: { label: string; href: string };
    /** Under the buttons: see `remoteLine`. */
    remote: string;
  };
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
  'Research: AI signal control cuts waiting time by 81.8% vs baseline signal controllers, in simulation',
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
      text: 'Final-year research at SLIIT that cut traffic waiting time by 81.8% vs baseline signal controllers, in simulation.',
    },
  ],
  continued: { label: 'Continued on C1: how a brief becomes a launch →', href: '#process' },
  actions: {
    primary: { label: 'Start a project →', href: '#contact' },
    secondary: { label: 'See live work', href: '#work' },
    tertiary: { label: 'All case files \u2192', href: '/case/' },
    remote: remoteLine,
  },
  proofTitle: 'Proof, by the numbers',
  proof: [
    { value: '10+', label: 'Projects shipped' },
    { value: 'Live', label: 'Store, real orders', accent: true },
    { value: 'B2B', label: 'Enterprise client' },
    { value: '81.8%', label: 'AI wait-time cut vs baseline signal controllers, in simulation' },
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

/** The card that takes a lazy section's place when its code would not load (components/SectionBoundary.jsx). */
export const sectionError = {
  title: "This page didn't print.",
  retry: 'Retry \u2192',
  /** From the second failed retry: a fresh page is the only thing left to try. */
  reload: 'Reload the page \u2192',
  /** Only on an overlay (the case article), which has nothing to fall back to. */
  dismiss: 'Close',
};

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

/** A footer index link. `href` must be a real anchor. */
export interface FooterLink {
  label: string;
  href: string;
}
