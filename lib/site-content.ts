// Approved public conference content (carried over verbatim from the previously
// published homepage). Edit here, not in components, so wording stays consistent.

export const CONFERENCE = {
  name: 'Akure Humboldt Kolleg 2027',
  shortName: 'Akure Humboldt Kolleg',
  theme: 'Intersection of Biodiversity Conservation, Climate Change and Food Security: the role of science, innovation and community engagement',
  dates: '15–18 March 2027',
  datesLong: 'Monday 15 – Thursday 18 March 2027',
  venue: 'Federal University of Technology, Akure (FUTA)',
  venueShort: 'FUTA, Akure, Nigeria',
  city: 'Akure, Ondo State, Nigeria',
  participation: 'Free participation'
} as const;

export const ABOUT = {
  lead: 'How can we protect biodiversity, respond to climate change and strengthen food security at the same time?',
  paragraphs: [
    'Hosted by the Federal University of Technology, Akure (FUTA), with support from the Alexander von Humboldt Foundation, the Akure Humboldt Kolleg 2027 brings together Humboldt alumni, researchers, policymakers, practitioners and community leaders. The meeting will examine how science, innovation and community engagement can help Nigeria and the wider region respond to these connected challenges.',
    'Climate change puts pressure on ecosystems and food supplies, while biodiversity loss reduces the ability of ecosystems to cope with disruption. Decisions about conservation, climate adaptation and access to food can reinforce one another or create trade-offs for local communities. The Kolleg will examine where action on one challenge can advance progress on the others, and how communities can help shape those decisions.',
    'The five scientific sub-themes cover biodiversity conservation and sustainable natural resource management, youth-led climate-smart innovation and advocacy, Indigenous knowledge and nature-based solutions, One Health, and emerging technologies. Together, they connect evidence from different disciplines with the practical choices facing communities and policymakers.',
    'Through research presentations, workshops and discussion, the Kolleg aims to develop collaborative research agendas and practical recommendations for policy and practice. Early-career researchers and postgraduate students will have opportunities to present their work, meet potential mentors and learn about research opportunities in Germany, including Alexander von Humboldt Foundation programmes.'
  ],
  facts: [
    {value: '3', label: 'Conference days', detail: '16–18 March 2027'},
    {value: '5', label: 'Scientific sub-themes', detail: 'From conservation to new technologies'},
    {value: '₦0', label: 'Participation fee', detail: 'No registration or abstract-submission fee'}
  ]
} as const;

export const AUDIENCE = {
  intro: 'The Kolleg welcomes people working across biodiversity conservation, climate action, food security and health, with particular opportunities for early-career researchers and postgraduate students.',
  groups: [
    'Humboldt Foundation alumni',
    'Researchers, academics and early-career scientists',
    'Postgraduate students',
    'Policymakers and government officials',
    'Community leaders and civil society organisations',
    'Conservation, climate and One Health practitioners',
    'Industry professionals and technology innovators'
  ]
} as const;

export const SUBTHEMES_INTRO =
  'The planned call for abstracts covers five sub-themes on biodiversity, climate adaptation, food security, One Health and emerging technologies.';

export const SUBTHEMES = [
  {no: '01', title: 'Climate change, sustainable natural resources, biodiversity conservation and food security',
    image: {src: '/images/forest/forest-canopy-stand.webp', alt: 'Tall forest trees seen from beneath the canopy'},
    text: 'Understanding connected pressures on ecosystems, natural resources and resilient food systems.'},
  {no: '02', title: 'Youth-led innovation for climate-smart agroecological systems and environmental advocacy',
    image: {src: '/images/subthemes/youth-agroecology.webp', alt: 'Young growers examining crops together on a demonstration farm'},
    text: 'Creating space for emerging leaders, youth-driven climate solutions and transformative advocacy.'},
  {no: '03', title: 'Indigenous and nature-based solutions for the biodiversity–climate–food security nexus',
    image: {src: '/images/subthemes/agroforestry.webp', alt: 'A farmer tending crops under the shade of tall trees'},
    text: 'Connecting place-based knowledge and nature-positive approaches with scientific evidence.'},
  {no: '04', title: 'One Health approaches, human health and food security under climate change',
    image: {src: '/images/subthemes/one-health.webp', alt: 'Field workers observing goats and crops on a mixed farm'},
    text: 'Investigating how people, ecosystems, health and food systems influence one another.'},
  {no: '05', title: 'Emerging technologies and innovations for the biodiversity–climate–food nexus',
    image: {src: '/images/subthemes/precision-agriculture.webp', alt: 'A researcher with a field tablet and a survey drone above crop rows'},
    text: 'Exploring digital tools, data science and new technologies in service of sustainable solutions.'}
] as const;

export const PROGRAMME = {
  summary: 'Monday 15 March is for arrival and the pre-conference workshop on grant writing. The three conference days run from Tuesday 16 to Thursday 18 March.',
  note: 'Session times, speakers and the detailed agenda will be published when finalised.',
  caveat: 'Subject to confirmation by the organising committee.'
} as const;

export const PARTICIPATION_STEPS = [
  {title: 'Register', text: 'Participant details and institutional affiliation'},
  {title: 'Submit an abstract', text: 'Up to 300 words under one of the five sub-themes'},
  {title: 'Track your submission', text: 'Review updates through a private author portal'}
] as const;

export const VENUE = {
  intro: 'FUTA is the host institution for the Kolleg in Akure, Ondo State, south-western Nigeria. Details of the meeting hall, accommodation and travel arrangements will be published with the programme.',
  mapNote: 'The map shows the FUTA campus area. The exact conference hall, entrance and travel arrangements will be confirmed by the organising committee.',
  mapEmbed: 'https://www.openstreetmap.org/export/embed.html?bbox=5.1185%2C7.2960%2C5.1505%2C7.3122&layer=mapnik&marker=7.30409%2C5.13146',
  mapLarger: 'https://www.openstreetmap.org/?mlat=7.30409&mlon=5.13146#map=15/7.30409/5.13146',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Federal%20University%20of%20Technology%20Akure%2C%20Nigeria',
  locate: 'https://www.google.com/maps/search/?api=1&query=Federal+University+of+Technology+Akure+Nigeria',
  photo: {
    src: '/images/futa-new-main-gate.jpg',
    alt: 'New main entrance gate of the Federal University of Technology, Akure',
    credit: 'Original photograph supplied for conference use'
  },
  monument: {
    src: '/images/futa-monument-original.jpg',
    alt: 'FUTA campus monument with the university crest and Technology for Self Reliance motto',
    credit: '© ASS Photography (watermark retained in original photograph)'
  }
} as const;

// Approved institutional identities (see ASSET_SOURCES.md). Logos are self-hosted copies of
// the approved files (AvH "supported by" logo supplied by the organisers; FUTA crest resized only); a text fallback remains.
export const INSTITUTIONS = {
  host: {
    role: 'Host institution',
    name: 'Federal University of Technology, Akure',
    short: 'FUTA',
    url: 'https://futa.edu.ng/',
    logo: '/branding/futa-crest.png',
    logoAlt: 'Federal University of Technology, Akure (FUTA) crest',
    logoWidth: 88, logoHeight: 88
  },
  sponsor: {
    role: 'Sponsored by',
    name: 'Alexander von Humboldt Foundation',
    short: 'AvH',
    url: 'https://www.humboldt-foundation.de/en/',
    logo: '/branding/avh-supported-by.png',
    logoAlt: 'Supported by the Alexander von Humboldt Foundation (Alexander von Humboldt Stiftung) logo',
    logoWidth: 534, logoHeight: 240
  }
} as const;

export const CONTACT = {
  intro: 'For questions about registration, abstracts or the programme, email the conference secretariat.',
  name: 'Prof. Jonathan C. Onyekwelu',
  role: 'Conference convener',
  department: 'Department of Forestry and Wood Technology (FWT)',
  institution: 'Federal University of Technology, Akure, Nigeria',
  email: 'jconyekwelu@futa.edu.ng',
  profile: 'https://fwt.futa.edu.ng/home/profile/938',
  secretariatEmail: 'secretariat@futahumboldtkolleg.org'
} as const;

export const HERO_IMAGE = {
  src: '/images/forest/forest-tall-trunks-climbers.webp',
  alt: 'Tall tropical forest trees covered in climbing plants above dense green undergrowth',
  position: '62% 50%'
} as const;
