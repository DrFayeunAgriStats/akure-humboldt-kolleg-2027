import {THEMES} from './themes';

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
    'The nine scientific sub-themes span conservation, climate adaptation, One Health, emerging technologies, sustainable production and urban food systems. Together, they connect evidence from different disciplines with the practical choices facing communities and policymakers.',
    'Through research presentations, workshops and discussion, the Kolleg aims to develop collaborative research agendas and practical recommendations for policy and practice. Early-career researchers and postgraduate students will have opportunities to present their work, meet potential mentors and learn about research opportunities in Germany, including Alexander von Humboldt Foundation programmes.'
  ],
  facts: [
    {value: '3', label: 'Conference days', detail: '16–18 March 2027'},
    {value: String(THEMES.length), label: 'Scientific sub-themes', detail: 'From conservation to new technologies'},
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
  'Explore the nine research tracks on biodiversity, climate change and food security.';

export const SUBTHEMES = [
  {
    image: {src: '/images/forest/forest-canopy-stand.webp', alt: 'Tall forest trees seen from beneath the canopy'},
    text: 'Understanding connected pressures on ecosystems, natural resources and resilient food systems.'},
  {
    image: {src: '/images/subthemes/youth-agroecology.webp', alt: 'Young growers examining crops together on a demonstration farm'},
    text: 'Creating space for emerging leaders, youth-driven climate solutions and transformative advocacy.'},
  {
    image: {src: '/images/subthemes/agroforestry.webp', alt: 'A farmer tending crops under the shade of tall trees'},
    text: 'Connecting place-based knowledge and nature-positive approaches with scientific evidence.'},
  {
    image: {src: '/images/subthemes/one-health.webp', alt: 'Field workers observing goats and crops on a mixed farm'},
    text: 'Investigating how people, ecosystems, health and food systems influence one another.'},
  {
    image: {src: '/images/subthemes/precision-agriculture.webp', alt: 'A researcher with a field tablet and a survey drone above crop rows'},
    text: 'Exploring digital tools, data science and new technologies in service of sustainable solutions.'},
  {image: {src: '/images/subthemes/ai-geo-informatics.webp', alt: 'A researcher holding a crop map on a tablet as a drone surveys a maize field'}, text: 'Using AI and spatial data to support food production, climate analysis and natural resource management.'},
  {image: {src: '/images/subthemes/integrated-agroforestry.webp', alt: 'A farmer inspecting crops beneath trees on a mixed farm with goats'}, text: 'Integrating crops, trees and animals and exploring the use of lesser-known edible species.'},
  {image: {src: '/images/subthemes/agricultural-biotechnology.webp', alt: 'A crop scientist examining seed samples in a laboratory beside food-processing equipment'}, text: 'Applying advances in breeding, biotechnology and food processing across agricultural value chains.'},
  {image: {src: '/images/subthemes/urban-edible-landscapes.webp', alt: 'Raised beds of leafy vegetables and fruit trees in an urban garden'}, text: 'Exploring how edible landscapes and urban food production can support climate resilience.'}
] as const;

export const PARTICIPATION_STEPS = [
  {title: 'Register', text: 'Participant details and institutional affiliation'},
  {title: 'Submit an abstract', text: 'Up to 300 words under one of the nine sub-themes'},
  {title: 'Track your submission', text: 'Review updates through a private author portal'}
] as const;

export const VENUE = {
  intro: 'FUTA is the host institution for the Kolleg in Akure, Ondo State, south-western Nigeria.',
  mapNote: 'The map shows the FUTA campus area in Akure.',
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
