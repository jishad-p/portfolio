// Everything the three templates say about you lives in this one file.
// Edit here and every template updates.

export const person = {
  name: 'Jishad Pukkunnummal',
  firstName: 'Jishad',
  role: 'Full-stack software engineer',
  tagline: 'I build mobile apps, websites and the APIs behind them.',
  location: 'Sharjah, UAE',
  hometown: 'Kozhikode, Kerala',
  email: 'jishadbinyousaf@gmail.com',
  phone: '+971 56 279 5832',
  whatsapp: 'https://wa.me/971562795832',
  linkedin: 'https://www.linkedin.com/in/jishad-pukkunnummal',
  github: 'https://github.com/jishad-p',
  nationality: 'Indian',
  visa: 'Visit visa',
  availability: 'Available immediately',
  relocation: 'Open to relocation across the UAE',
  experienceYears: '4+',
  photo: new URL('./assets/jishad.jpg', import.meta.url).href,
  cv: new URL('./assets/docs/Jishad_Pukkunnummal_Resume.pdf', import.meta.url).href,
  summary:
    'Full-stack developer with 4+ years of experience building mobile apps, websites and APIs with Flutter, Next.js, Django REST Framework, .NET and PostgreSQL.',
};

// The five layers of a product. `id` is what projects and roles point at.
export const layers = [
  {
    id: 'mobile',
    name: 'Mobile app',
    tools: ['Flutter', 'Dart', 'Android', 'iOS', 'Capacitor.js'],
  },
  {
    id: 'web',
    name: 'Website',
    tools: ['Next.js', 'JavaScript', 'HTML', 'CSS'],
  },
  {
    id: 'api',
    name: 'API',
    tools: [
      'Python',
      'C#',
      'Django REST Framework',
      'ASP.NET MVC Web API',
      'REST APIs',
      'JWT authentication',
      'Role-based access control',
    ],
  },
  {
    id: 'data',
    name: 'Database',
    tools: ['PostgreSQL', 'MySQL', 'Microsoft SQL Server', 'Firebase Firestore', 'Supabase', 'Neon'],
  },
  {
    id: 'release',
    name: 'Release',
    tools: [
      'Vercel',
      'Render',
      'VPS hosting',
      'cPanel',
      'TLS/SSL setup',
      'Google Play Console',
      'App Store Connect',
      'Android Studio',
      'Xcode',
    ],
  },
];

export const otherSkills = [
  { name: 'Printing and point of sale', tools: ['Flutter printer integration', 'Kitchen order tickets', 'Ticket printing'] },
  { name: 'Working tools', tools: ['Git', 'API integration', 'Debugging', 'System architecture'] },
  { name: 'AI tools', tools: ['Prompt engineering', 'OpenAI Codex', 'Claude Code', 'Google Antigravity'] },
];

// `device` picks what the Showroom template puts on stage: 'browser', 'phone' or 'both'.
// `hue` is the stage colour for that project (0-360).
// `screen` (browser) and `phoneScreen` (phone) are optional real screenshots from src/assets/screens.
// Without them the Showroom draws a title card. Set `phoneHasStatusBar` when the phone screenshot
// already shows the clock and battery, as app screenshots do; mobile-website captures do not.
const shot = (name) => new URL(`./assets/screens/${name}.jpg`, import.meta.url).href;
const proof = (name) => new URL(`./assets/proof/${name}.jpg`, import.meta.url).href;

// `mark` is the short name set large in the Trace scene.
// `layers` says which parts of the product I built. `stack` names the tool for a layer, and is
// only filled in where the tool is confirmed; a layer without one is shown by name alone.
export const projects = [
  {
    id: 'changan',
    featured: true,
    name: 'Changan UAE',
    mark: 'Changan',
    kind: 'Website for a car brand',
    where: 'Pintree FZC, 2026',
    summary:
      'The UAE website for Changan. Visitors browse 8 car models, compare them, book a test drive and request a quote.',
    facts: ['8 car models', 'Test-drive booking', 'Quote requests', 'Model comparison'],
    links: [{ label: 'changan.ae', href: 'https://changan.ae', type: 'site' }],
    layers: ['web', 'release'],
    device: 'browser',
    hue: 262,
    screen: shot('changan'),
  },
  {
    id: 'binhilal',
    featured: true,
    name: 'Bin Hilal Holdings',
    mark: 'Bin Hilal',
    kind: 'Corporate website',
    where: 'Pintree FZC, 2026',
    summary: 'The corporate site for a UAE business group, presenting its 10 business sectors, news and careers.',
    facts: ['10 business sectors', 'News', 'Careers'],
    links: [{ label: 'binhilal.ae', href: 'https://binhilal.ae', type: 'site' }],
    layers: ['web', 'release'],
    device: 'browser',
    hue: 75,
    screen: shot('binhilal'),
  },
  {
    id: 'nss',
    name: 'NSS Farook College app',
    mark: 'NSS app',
    kind: 'Management app for a college volunteer unit',
    where: 'Farook College, 2024 to 2025',
    summary:
      'Replaced paper-based work for the college National Service Scheme unit: volunteer records, programs, attendance and issue reporting. About 300 students use it each year. I built it with a junior developer I mentored.',
    facts: ['About 300 students a year', '3 user roles', 'JWT login', 'In 2 newspapers'],
    links: [],
    layers: ['mobile', 'api', 'data', 'release'],
    stack: { mobile: 'Flutter', api: 'Django REST Framework, JWT', data: 'PostgreSQL', release: 'VPS' },
    device: 'phone',
    hue: 25,
    phoneScreen: shot('nss-phone'),
    // Screens for the "one request" walkthrough.
    demo: { record: shot('nss-record'), history: shot('nss-history') },
  },
  {
    id: 'devoc',
    name: 'DeVoc OS',
    mark: 'DeVoc OS',
    kind: 'Business management platform',
    where: 'Pintree FZC, 2026',
    summary:
      'A business management platform that brings workforce management, academy management and daily operations together. Hundreds of academy students use it, along with mentors, staff and business owners.',
    facts: ['Hundreds of users', 'Planning, architecture and build', 'Runs on Vercel and Neon'],
    links: [],
    layers: ['web', 'api', 'data', 'release'],
    stack: { data: 'Neon', release: 'Vercel' },
    device: 'browser',
    hue: 300,
  },
  {
    id: 'ateit',
    name: 'Ate-It',
    mark: 'Ate-It',
    kind: 'Food redistribution platform',
    where: 'Team lead',
    summary:
      'Connects restaurants that have surplus food with people who can use it. I led the team and built the login, role-based access and REST APIs, across mobile, web and back end.',
    facts: ['Team lead', 'Role-based access', 'REST APIs'],
    links: [{ label: 'ateit.vercel.app', href: 'https://ateit.vercel.app', type: 'site' }],
    layers: ['mobile', 'web', 'api', 'data', 'release'],
    stack: { mobile: 'Flutter', web: 'Next.js', api: 'Django REST Framework', data: 'PostgreSQL', release: 'Vercel' },
    device: 'both',
    hue: 145,
    screen: shot('ateit'),
    phoneScreen: shot('ateit-phone'),
  },
  {
    id: 'alhind',
    name: 'Alhind apps',
    mark: 'Alhind',
    kind: 'Flight-booking and sales apps',
    where: 'Alhind Group, 2023 to 2024',
    summary:
      'Flutter work on 2 flight-booking apps and a sales-management app for a travel group, with back-end services in .NET MVC Web API. I also wrote the plugin that prints ticket copies, set up the Apple developer, App Store and Google Play accounts, and handled the releases.',
    facts: ['2 flight-booking apps', '1 sales app', 'Ticket printing', 'Store accounts and releases'],
    links: [
      { label: 'Alhind.com on the App Store', href: 'https://apps.apple.com/in/app/alhind-com/id6502039375', type: 'appstore' },
      { label: 'Alhind Sales on Google Play', href: 'https://play.google.com/store/apps/details?id=com.alhind.salesapp', type: 'play' },
    ],
    layers: ['mobile', 'api', 'release'],
    stack: { mobile: 'Flutter', api: '.NET MVC Web API', release: 'App Store, Google Play' },
    device: 'phone',
    hue: 230,
    phoneScreen: shot('alhind-phone'),
    phoneHasStatusBar: true,
  },
  {
    id: 'sinca',
    name: 'Sinca Restaurant',
    mark: 'Sinca',
    kind: 'Ordering app for restaurant waitstaff',
    where: 'Flutter developer',
    summary:
      'Waitstaff pick a table, build the order from the menu and send it straight to the kitchen printer as a kitchen order ticket.',
    facts: ['Order taking at the table', 'Kitchen ticket printing', 'On the App Store'],
    links: [{ label: 'App Store', href: 'https://apps.apple.com/us/app/sinca-restaurant/id1633389064', type: 'appstore' }],
    layers: ['mobile'],
    stack: { mobile: 'Flutter' },
    device: 'phone',
    hue: 8,
    phoneScreen: shot('sinca-phone'),
    phoneHasStatusBar: true,
  },
  {
    id: 'myskilldb',
    name: 'MySkillDB',
    mark: 'MySkillDB',
    kind: 'Android and iOS apps from a web platform',
    where: 'Mobile app developer',
    summary:
      'Turned the MySkillDB web platform into Android and iOS apps with Capacitor.js, adding push notifications, native printing and PDF saving to the device.',
    facts: ['Push notifications', 'Native print', 'PDF saving', 'Live on both stores'],
    links: [
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.myskilldb.app', type: 'play' },
      { label: 'App Store', href: 'https://apps.apple.com/us/app/myskilldb/id6793378413', type: 'appstore' },
      { label: 'myskilldb.com', href: 'https://myskilldb.com', type: 'site' },
    ],
    layers: ['mobile', 'release'],
    stack: { mobile: 'Capacitor.js', release: 'Google Play, App Store' },
    device: 'both',
    hue: 195,
    screen: shot('myskilldb'),
    phoneScreen: shot('myskilldb-phone'),
    phoneHasStatusBar: true,
  },
  {
    id: 'cassie',
    name: 'Cassie Perfumes',
    mark: 'Cassie',
    kind: 'Online store for a Dubai fragrance brand',
    where: 'Pintree FZC, 2026',
    summary: 'An online store for a Dubai fragrance brand, with a cart, customer accounts, prices in AED and a blog.',
    facts: ['Shopping cart', 'Customer accounts', 'AED pricing', 'Blog'],
    links: [{ label: 'cassieperfumes.com', href: 'https://www.cassieperfumes.com', type: 'site' }],
    layers: ['web', 'release'],
    device: 'both',
    hue: 350,
    screen: shot('cassie'),
    phoneScreen: shot('cassie-phone'),
  },
];

// Smaller pieces of work, shown as a short list.
export const moreWork = [
  {
    name: 'Ma Hawa',
    note: 'Website for a UAE drinking-water brand. In progress.',
    links: [],
  },
  {
    name: 'TEDx Farook College',
    note: 'Technology lead for a team of 4. Built in Next.js, with online payments and the MakeMyPass ticketing API.',
    links: [{ label: 'tedx.farookcollege.ac.in', href: 'https://tedx.farookcollege.ac.in/', type: 'site' }],
  },
  {
    name: 'Skilla tech fest',
    note: 'Website for the B.Voc department’s technology festival.',
    links: [{ label: 'skilla.bvocfarookcollege.com', href: 'https://skilla.bvocfarookcollege.com/', type: 'site' }],
  },
  {
    name: 'B.Voc Software Development department',
    note: 'Department website for Farook College.',
    links: [],
  },
  {
    name: 'Flutter printer plugin',
    note: 'Prints ticket copies in Alhind’s travel booking apps and kitchen order tickets in restaurant apps.',
    links: [],
  },
];

// Newest first. `place` is 'sharjah' or 'kozhikode' and drives the Route template's map.
export const experience = [
  {
    id: 'pintree',
    role: 'Full-stack developer',
    company: 'Pintree FZC',
    place: 'sharjah',
    location: 'Remote, SAIF Zone, Sharjah',
    from: 'Jan 2026',
    to: 'Present',
    points: [
      'Web platforms, websites and business software for clients in the UAE and India, from client requirements to release.',
      'DeVoc OS, a business management platform used by hundreds of academy students, mentors, staff and owners.',
      'The Changan UAE website with 8 car models, test-drive booking and quote requests.',
      'The Bin Hilal Holdings corporate website, covering 10 business sectors.',
      'The Cassie Perfumes store for a Dubai fragrance brand, with cart and customer accounts.',
      'The Ma Hawa website for a UAE drinking-water brand, in progress.',
    ],
    links: [
      { label: 'changan.ae', href: 'https://changan.ae', type: 'site' },
      { label: 'binhilal.ae', href: 'https://binhilal.ae', type: 'site' },
      { label: 'cassieperfumes.com', href: 'https://www.cassieperfumes.com', type: 'site' },
    ],
    layers: ['web', 'api', 'data', 'release'],
  },
  {
    id: 'farook',
    role: 'Software developer',
    company: 'Farook College (Autonomous)',
    place: 'kozhikode',
    location: 'Kozhikode, Kerala',
    from: 'Sep 2024',
    to: 'Dec 2025',
    points: [
      'The NSS management app, replacing paper-based work for about 300 students a year.',
      'Its back-end APIs, JWT login and permissions for 3 user roles, using Flutter, Django REST Framework and PostgreSQL.',
      'The National Service Scheme recognised the app with a memento, and 2 newspapers covered its launch.',
      'Technology lead for TEDx Farook College: a team of 4, online payments and the MakeMyPass ticketing API.',
      '2 department websites, including the Skilla tech fest site.',
    ],
    links: [],
    layers: ['mobile', 'web', 'api', 'data', 'release'],
  },
  {
    id: 'alhind',
    role: 'Flutter and .NET developer',
    company: 'Alhind Group of Companies',
    place: 'kozhikode',
    location: 'Kozhikode, Kerala',
    from: 'Mar 2023',
    to: 'Jul 2024',
    points: [
      'Features for 2 flight-booking apps and 1 sales-management app in Flutter.',
      'Back-end services written and integrated with .NET MVC Web API, REST APIs and Microsoft SQL Server.',
      'A Flutter printer plugin that prints ticket copies from the travel booking apps.',
      'Apple developer, App Store and Google Play accounts set up, and the apps released through them.',
    ],
    links: [
      { label: 'Alhind.com on the App Store', href: 'https://apps.apple.com/in/app/alhind-com/id6502039375', type: 'appstore' },
      { label: 'Alhind Sales on Google Play', href: 'https://play.google.com/store/apps/details?id=com.alhind.salesapp', type: 'play' },
    ],
    layers: ['mobile', 'api', 'release'],
  },
  {
    id: 'screl',
    role: 'Flutter developer',
    company: 'Screl Info Pvt. Ltd.',
    place: 'kozhikode',
    location: 'Kozhikode, Kerala',
    from: 'Jul 2022',
    to: 'Jan 2023',
    points: [
      'Flutter features and back-end integrations for 2 products: an ERP system and a restaurant food-ordering app used by waitstaff.',
    ],
    links: [],
    layers: ['mobile'],
  },
];

export const recognition = [
  {
    title: 'National Service Scheme memento',
    detail: 'For the NSS Farook College app. Two newspapers covered its launch on 16 July 2025.',
  },
  {
    title: 'One Million Prompters, prompt engineering',
    detail: 'Dubai Future Foundation, with the Dubai Centre for Artificial Intelligence. Completed 31 March 2026.',
    image: proof('one-million-prompters'),
  },
];

// Newspaper coverage of the NSS app launch. The English headlines are translations.
export const press = [
  {
    paper: 'Malayala Manorama',
    where: 'Kozhikode edition, page 4',
    date: '16 July 2025',
    headline: 'NSS-FC mobile app launched',
    original: 'എൻഎസ്എസ്–എഫ്സി മൊബൈൽ ആപ് ലോഞ്ചിങ് ചെയ്തു',
    image: proof('manorama-2025-07-16'),
  },
  {
    paper: null, // The clipping has no masthead. Add the newspaper's name here.
    where: null,
    date: '16 July 2025',
    headline: 'Farook College builds an app for NSS volunteers',
    original: 'എൻഎസ്എസ് പ്രവർത്തകർക്കായി ആപ്പ് വികസിപ്പിച്ചെടുത്ത് ഫാറൂഖ് കോളേജ്',
    image: proof('nss-clipping-2'),
  },
];

export const education = {
  title: 'B.Voc in Software Development',
  detail: 'Farook College (Autonomous), Kozhikode. 2024 to March 2027 (expected).',
};

export const volunteering = [
  {
    title: 'Disaster response volunteer',
    detail: 'Samoohika Sannadhasena, the Government of Kerala community volunteer corps. Level 1 and 2 training.',
  },
  {
    title: 'NSS volunteer',
    detail: 'National Service Scheme. Farook College unit 2024 to 2026, higher secondary unit 2020 to 2022.',
  },
];

export const languages = ['English (professional)', 'Malayalam (native)', 'Hindi (basic)'];

export const layerName = (id) => layers.find((l) => l.id === id)?.name ?? id;
