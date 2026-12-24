// The resume, as typed data. Everything the site says about you comes from this file.
// It mirrors ../../../src/content.js (the Vite templates); change both if you keep both.

export type LayerId = 'mobile' | 'web' | 'api' | 'data' | 'release';

export type ResumeLink = {
  label: string;
  href: string;
  type: 'site' | 'play' | 'appstore';
};

export type Layer = { id: LayerId; name: string; tools: string[] };

export type Project = {
  id: string;
  name: string;
  kind: string;
  where: string;
  summary: string;
  facts: string[];
  links: ResumeLink[];
  layers: LayerId[];
  /** Colour of the light sealed inside this project's block (0 to 360). */
  hue: number;
  /** The shape of the project's glass block: tall for phone apps, wide for websites. */
  shape: 'tall' | 'wide';
  /** Real screens to seal in the block, as paths under /public. Without any, the block shows a drawn card. */
  screens?: { browser?: string; phone?: string };
};

export type Role = {
  id: string;
  role: string;
  company: string;
  location: string;
  from: string;
  to: string;
  points: string[];
  links: ResumeLink[];
  layers: LayerId[];
};

export type Note = { id: string; title: string; detail: string };

export const person = {
  name: 'Jishad Pukkunnummal',
  firstName: 'Jishad',
  lastName: 'Pukkunnummal',
  role: 'Full-stack software engineer',
  location: 'Sharjah, UAE',
  /** Sharjah city, for the HUD readout. */
  coordinates: { lat: 25.3463, lng: 55.4209 },
  hometown: 'Kozhikode, Kerala',
  email: 'jishadbinyousaf@gmail.com',
  linkedin: 'https://linkedin.com/in/jishad-pukkunnummal',
  github: 'https://github.com/jishad-p',
  availability: 'Available immediately',
  relocation: 'Open to relocation across the UAE',
  summary:
    'Full-stack developer with 4+ years of experience building mobile apps, websites and APIs with Flutter, Next.js, Django REST Framework, .NET and PostgreSQL.',
};

/** The five layers of a product. Projects and roles point at these by id. */
export const layers: Layer[] = [
  { id: 'mobile', name: 'Mobile app', tools: ['Flutter', 'Dart', 'Android', 'iOS', 'Capacitor.js'] },
  { id: 'web', name: 'Website', tools: ['Next.js', 'JavaScript', 'HTML', 'CSS'] },
  {
    id: 'api',
    name: 'API',
    tools: [
      'Python',
      'Django REST Framework',
      'ASP.NET MVC Web API',
      'REST APIs',
      'JWT authentication',
      'Role-based access control',
    ],
  },
  { id: 'data', name: 'Database', tools: ['PostgreSQL', 'MySQL', 'Firebase Firestore', 'Supabase', 'Neon'] },
  {
    id: 'release',
    name: 'Release',
    tools: [
      'Vercel',
      'Render',
      'VPS hosting',
      'cPanel',
      'Google Play Console',
      'App Store Connect',
      'Android Studio',
      'Xcode',
    ],
  },
];

export type SkillGroup = { id: string; name: string; skills: string[] };

/** The Skills section of the resume, group for group and word for word. */
export const skills: SkillGroup[] = [
  { id: 'mobile', name: 'Mobile', skills: ['Flutter', 'Dart', 'Android', 'iOS'] },
  { id: 'frontend', name: 'Frontend', skills: ['Next.js', 'JavaScript', 'HTML', 'CSS'] },
  {
    id: 'backend',
    name: 'Backend',
    skills: ['Python', 'Django REST Framework (DRF)', 'ASP.NET MVC Web API', 'REST APIs'],
  },
  {
    id: 'security',
    name: 'Security',
    skills: ['JWT (JSON Web Token) Authentication', 'Role-Based Access Control (RBAC)'],
  },
  { id: 'databases', name: 'Databases', skills: ['PostgreSQL', 'MySQL', 'Firebase Firestore', 'Supabase', 'Neon'] },
  { id: 'deployment', name: 'Deployment', skills: ['Vercel', 'Render', 'VPS Hosting', 'cPanel'] },
  {
    id: 'publishing',
    name: 'App Publishing',
    skills: ['Google Play Console', 'App Store Connect', 'Android Studio', 'Xcode'],
  },
  { id: 'tools', name: 'Tools', skills: ['Git', 'API Integration', 'Debugging', 'System Architecture'] },
  { id: 'ai', name: 'AI Tools', skills: ['Prompt Engineering', 'OpenAI Codex', 'Claude Code', 'Google Antigravity'] },
];

export const otherSkills = [
  { name: 'Working tools', tools: ['Git', 'API integration', 'Debugging', 'System architecture'] },
  { name: 'AI tools', tools: ['Prompt engineering', 'OpenAI Codex', 'Claude Code', 'Google Antigravity'] },
];

export const projects: Project[] = [
  {
    id: 'changan',
    name: 'Changan UAE',
    kind: 'Website for a car brand',
    where: 'Pinetree FZC, 2026',
    summary: 'The UAE website for Changan. Visitors browse 8 car models, book a test drive and request a quote.',
    facts: ['8 car models', 'Test-drive booking', 'Quote requests'],
    links: [{ label: 'changan.ae', href: 'https://changan.ae', type: 'site' }],
    layers: ['web', 'release'],
    hue: 262,
    shape: 'wide',
    screens: { browser: '/screens/changan.jpg' },
  },
  {
    id: 'devoc',
    name: 'DeVoc OS',
    kind: 'Business management platform',
    where: 'Pinetree FZC, 2026',
    summary:
      'A business management platform for an academy, used by hundreds of students, mentors, staff and owners.',
    facts: ['Hundreds of users', '4 kinds of user'],
    links: [],
    layers: ['web', 'api', 'data'],
    hue: 300,
    shape: 'wide',
  },
  {
    id: 'cassie',
    name: 'Cassie Perfumes',
    kind: 'Online store for a Dubai fragrance brand',
    where: 'Pinetree FZC, 2026',
    summary: 'An e-commerce store with a cart and customer accounts, built for a fragrance brand in Dubai.',
    facts: ['Shopping cart', 'Customer accounts'],
    links: [{ label: 'cassieperfumes.com', href: 'https://cassieperfumes.com', type: 'site' }],
    layers: ['web', 'api', 'data'],
    hue: 350,
    shape: 'wide',
    screens: { browser: '/screens/cassie.jpg', phone: '/screens/cassie-phone.jpg' },
  },
  {
    id: 'binhilal',
    name: 'Bin Hilal Holdings',
    kind: 'Corporate website',
    where: 'Pinetree FZC, 2026',
    summary: 'The corporate site for a holding group, covering its 10 business sectors.',
    facts: ['10 business sectors'],
    links: [{ label: 'binhilal.ae', href: 'https://binhilal.ae', type: 'site' }],
    layers: ['web', 'release'],
    hue: 75,
    shape: 'wide',
    screens: { browser: '/screens/binhilal.jpg' },
  },
  {
    id: 'nss',
    name: 'NSS management app',
    kind: 'Mobile app and API for Farook College',
    where: 'Farook College, 2024 to 2025',
    summary:
      'Replaced paper-based work for about 300 National Service Scheme students a year. It won Kerala State-level recognition and was featured in 2 newspapers.',
    facts: ['About 300 students a year', '3 user roles', 'JWT login', 'Flutter, Django REST Framework, PostgreSQL'],
    links: [],
    layers: ['mobile', 'api', 'data'],
    hue: 25,
    shape: 'tall',
  },
  {
    id: 'myskilldb',
    name: 'MySkillDB',
    kind: 'Android and iOS apps from a web platform',
    where: 'Pinetree FZC, 2026',
    summary:
      'Turned the MySkillDB web platform into Android and iOS apps with Capacitor.js, adding push notifications, native printing and PDF saving to the device.',
    facts: ['Push notifications', 'Native print', 'PDF saving', 'Live on both stores'],
    links: [
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.myskilldb.app', type: 'play' },
      { label: 'App Store', href: 'https://apps.apple.com/us/app/myskilldb/id6793378413', type: 'appstore' },
      { label: 'myskilldb.com', href: 'https://myskilldb.com', type: 'site' },
    ],
    layers: ['mobile', 'release'],
    hue: 195,
    shape: 'tall',
    screens: { browser: '/screens/myskilldb.jpg', phone: '/screens/myskilldb-phone.jpg' },
  },
  {
    id: 'alhind',
    name: 'Alhind apps',
    kind: 'Flight-booking and sales apps',
    where: 'Alhind Group, 2023 to 2024',
    summary:
      'Shipped features for 2 flight-booking apps and 1 sales-management app in Flutter, with back-end services in .NET MVC Web API.',
    facts: ['2 flight-booking apps', '1 sales app', 'Flutter and .NET'],
    links: [
      {
        label: 'Alhind.com on the App Store',
        href: 'https://apps.apple.com/in/app/alhind-com/id6502039375',
        type: 'appstore',
      },
      {
        label: 'Alhind Sales on Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.alhind.salesapp',
        type: 'play',
      },
    ],
    layers: ['mobile', 'api'],
    hue: 230,
    shape: 'tall',
  },
  {
    id: 'ateit',
    name: 'Ate-It',
    kind: 'Food redistribution platform',
    where: 'Pinetree FZC, 2026',
    summary:
      'Connects restaurants that have surplus food with people who can use it. I led the mobile, web and back-end work through to delivery.',
    facts: ['Team lead', 'Role-based access', 'Flutter, Next.js, Django REST Framework, PostgreSQL'],
    links: [{ label: 'ateit.vercel.app', href: 'https://ateit.vercel.app', type: 'site' }],
    layers: ['mobile', 'web', 'api', 'data', 'release'],
    hue: 145,
    shape: 'wide',
  },
  {
    id: 'sinca',
    name: 'Sinca Restaurant',
    kind: 'Food-ordering app for restaurant staff',
    where: 'Screl Info, 2022 to 2023',
    summary:
      'Staff pick a table, build the order from the menu and track it as a running order. I built Flutter features and back-end integrations for it.',
    facts: ['Menus, tables and running orders', 'Flutter', 'On the App Store'],
    links: [
      { label: 'App Store', href: 'https://apps.apple.com/us/app/sinca-restaurant/id1633389064', type: 'appstore' },
    ],
    layers: ['mobile'],
    hue: 8,
    shape: 'tall',
  },
];

/** Smaller pieces of work. */
export const moreWork: Note[] = [
  { id: 'mahawa', title: 'Ma Hawa', detail: 'Website for a UAE drinking-water brand. In progress.' },
  {
    id: 'tedx',
    title: 'TEDx Farook College',
    detail: 'Technology lead for a team of 4. Integrated online payments and the MakeMyPass ticketing API.',
  },
  { id: 'skilla', title: 'Skilla tech fest', detail: 'One of 2 department websites built for Farook College.' },
];

/** Newest first. */
export const experience: Role[] = [
  {
    id: 'pinetree',
    role: 'Full-stack developer',
    company: 'Pinetree FZC',
    location: 'Remote, SAIF Zone, Sharjah',
    from: 'Jan 2026',
    to: 'Present',
    points: [
      'Web platforms, websites and business software for clients in the UAE and India.',
      'DeVoc OS, a business management platform used by hundreds of academy students, mentors, staff and owners.',
      'The Changan UAE website with 8 car models, test-drive booking and quote requests.',
      'The Bin Hilal Holdings corporate website, covering 10 business sectors.',
      'The Cassie Perfumes store for a Dubai fragrance brand, with cart and customer accounts.',
      'The MySkillDB Android and iOS apps, built from its web platform with Capacitor.js.',
      'Ate-It, a food redistribution platform, as team lead across mobile, web and back end.',
      'The Ma Hawa website for a UAE drinking-water brand, in progress.',
    ],
    links: [
      { label: 'changan.ae', href: 'https://changan.ae', type: 'site' },
      { label: 'binhilal.ae', href: 'https://binhilal.ae', type: 'site' },
      { label: 'cassieperfumes.com', href: 'https://cassieperfumes.com', type: 'site' },
    ],
    layers: ['mobile', 'web', 'api', 'data', 'release'],
  },
  {
    id: 'farook',
    role: 'Software developer',
    company: 'Farook College (Autonomous)',
    location: 'Kozhikode, Kerala',
    from: 'Sep 2024',
    to: 'Dec 2025',
    points: [
      'The NSS management app, replacing paper-based work for about 300 students a year.',
      'Its back-end APIs, JWT login and permissions for 3 user roles, using Flutter, Django REST Framework and PostgreSQL.',
      'Kerala State-level recognition for the NSS app, which was featured in 2 newspapers.',
      'Technology lead for TEDx Farook College: a team of 4, online payments and the MakeMyPass ticketing API.',
      '2 department websites, including the Skilla tech fest site.',
    ],
    links: [],
    layers: ['mobile', 'web', 'api', 'data'],
  },
  {
    id: 'alhind',
    role: 'Flutter and .NET developer',
    company: 'Alhind Group of Companies',
    location: 'Kozhikode, Kerala',
    from: 'Mar 2023',
    to: 'Jul 2024',
    points: [
      'Features for 2 flight-booking apps and 1 sales-management app in Flutter.',
      'Back-end services written and integrated with .NET MVC Web API and REST APIs.',
    ],
    links: [
      {
        label: 'Alhind.com on the App Store',
        href: 'https://apps.apple.com/in/app/alhind-com/id6502039375',
        type: 'appstore',
      },
      {
        label: 'Alhind Sales on Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.alhind.salesapp',
        type: 'play',
      },
    ],
    layers: ['mobile', 'api'],
  },
  {
    id: 'screl',
    role: 'Flutter developer',
    company: 'Screl Info Pvt. Ltd.',
    location: 'Kozhikode, Kerala',
    from: 'Jul 2022',
    to: 'Jan 2023',
    points: [
      'Flutter features and back-end integrations for 2 products: an ERP system and a restaurant food-ordering app.',
    ],
    links: [
      {
        label: 'Sinca Restaurant on the App Store',
        href: 'https://apps.apple.com/us/app/sinca-restaurant/id1633389064',
        type: 'appstore',
      },
    ],
    layers: ['mobile'],
  },
];

export const recognition: Note[] = [
  {
    id: 'kerala-recognition',
    title: 'Kerala State-level recognition',
    detail: 'For the NSS management app, which was also featured in 2 newspapers.',
  },
  {
    id: 'million-prompters',
    title: 'One Million Prompters, prompt engineering',
    detail: 'Dubai Future Foundation, with the Dubai Centre for Artificial Intelligence. March 2026.',
  },
];

export const education: Note = {
  id: 'bvoc',
  title: 'B.Voc in Software Development',
  detail: 'Farook College (Autonomous), Kozhikode. Expected March 2027.',
};

export const volunteering: Note[] = [
  {
    id: 'disaster-response',
    title: 'Disaster response volunteer',
    detail: 'Samoohika Sannadhasena, the Government of Kerala community volunteer corps. Level 1 and 2 training.',
  },
  {
    id: 'nss-volunteer',
    title: 'NSS volunteer',
    detail: 'National Service Scheme. Farook College unit 2024 to 2026, higher secondary unit 2020 to 2022.',
  },
];

export const languages = ['English (professional)', 'Malayalam (native)', 'Hindi (basic)'];
