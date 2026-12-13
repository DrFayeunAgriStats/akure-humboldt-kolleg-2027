// Public conference content shared across pages.

export const CONFERENCE = {
  name: 'FUTA Humboldt Kolleg, 2027',
  shortName: 'FUTA Humboldt Kolleg',
  theme: 'Intersection of Biodiversity Conservation, Climate Change and Food Security: the role of science, innovation and community engagement',
  dates: '15–18 March 2027',
  datesLong: 'Monday 15 – Thursday 18 March 2027',
  venue: 'T. I. Francis Auditorium, Federal University of Technology, Akure',
  venueShort: 'T. I. Francis Auditorium, FUTA',
  city: 'Akure, Ondo State, Nigeria',
  participation: 'Free participation'
} as const;

export const ABOUT = [
  {title: 'Who should attend', text: 'Humboldt alumni, researchers, graduate students, policymakers, practitioners and community leaders working on biodiversity, climate adaptation and food security.'},
  {title: 'Why this theme matters in Nigeria and West Africa', text: 'Changing rainfall, heat and land-use pressures affect harvests, water supplies and wildlife habitats. When forests and other ecosystems lose biodiversity, they also lose some of their ability to support pollination, soil fertility and pest control. Bringing these issues together helps researchers and communities weigh how food production and adaptation measures affect the ecosystems they depend on.'},
  {title: 'Objectives', text: 'Share evidence from Nigeria and other settings, compare practical approaches to conservation and climate adaptation, and bring researchers, policymakers and communities together to shape research and policy priorities.'},
  {title: 'Expected outcomes', text: 'The organisers aim to publish a book of accepted abstracts, develop policy recommendations and connect researchers and practitioners who can build joint projects after the conference.'}
] as const;

export const SUBTHEMES_INTRO =
  'Choose the track that best fits your abstract. The examples below show the kinds of work each track covers.';

type Subtheme = {
  image: {src: string; alt: string};
  text: string;
  credit?: {author: string; source?: string};
  illustration?: true;
};

export const SUBTHEMES: readonly Subtheme[] = [
  {
    image: {src: '/images/forest/forest-canopy-stand.webp', alt: 'Tall forest trees seen from beneath the canopy'},
    text: 'How do changing rainfall and land use affect crop yields, water availability and biodiversity? Studies can also assess land, water or forest management practices that sustain food production under climate stress.',
    credit: {author: 'Prof. Jonathan C. Onyekwelu'}
  },
  {
    image: {src: '/images/subthemes/youth-tree-restoration-v2.webp', alt: 'Young volunteers spreading leaf mulch around a newly planted tree'},
    illustration: true,
    text: 'Share what young people are testing on farms, from mulching and mixed cropping to water-saving practices. This track also covers youth-led campaigns on soil conservation, habitat protection and climate adaptation.'
  },
  {
    image: {src: '/images/subthemes/traditional-agroforestry.webp', alt: 'Two people examining foliage beneath a mature tree in a layered agroforestry plot'},
    illustration: true,
    text: 'Document practices such as local seed selection, seasonal planting calendars or protection of useful trees. Studies may assess how these practices or other nature-based solutions protect biodiversity and help communities adapt to drought or flooding.'
  },
  {
    image: {src: '/images/subthemes/farm-water-sampling-v2.webp', alt: 'A field worker collecting a water sample, with goats across the water'},
    illustration: true,
    text: 'Examine how drought, flooding or heat affects human, animal and environmental health through food systems. Examples include risks to food safety after floods, livestock diseases during drought and ways to protect access to nutritious food.'
  },
  {
    image: {src: '/images/subthemes/soil-moisture-probe.webp', alt: 'A soil moisture probe inserted beside a young vegetable plant'},
    illustration: true,
    text: 'Present emerging tools such as low-cost soil sensors, acoustic wildlife monitors or water-efficient irrigation. Report what the technology measures or improves, and what it costs to use in the field.'
  },
  {
    image: {src: '/images/subthemes/forest-canopy-mapping.webp', alt: 'A researcher checking a forest canopy map at the edge of a woodland corridor'},
    illustration: true,
    text: 'Use machine learning, GIS or remote sensing to forecast yields, map drought exposure or track forest loss. Studies can test how well predictions and maps match observations on the ground.'
  },
  {
    image: {src: '/images/subthemes/mixed-cropping-cropped.webp', alt: 'Groundnut and amaranth growing alongside moringa in a mixed-crop field'},
    text: 'Assess how combinations of crops, livestock and trees affect yields, soil fertility or farm incomes. This track also covers the use and domestication of lesser-known wild edible plants and animals.',
    credit: {author: 'Anniwinner', source: 'https://commons.wikimedia.org/wiki/File:Farm_03.jpg'}
  },
  {
    image: {src: '/images/subthemes/plant-tissue-culture.webp', alt: 'Gloved hands examining plantlets in laboratory culture vessels'},
    illustration: true,
    text: 'Report advances in breeding for heat tolerance or nutrition, producing clean planting material through tissue culture, or processing foods to improve their shelf life and value.'
  },
  {
    image: {src: '/images/subthemes/urban-edible-canopy.webp', alt: 'A tree-shaded school garden with small edible beds and Akure-inspired rooftops in the distance'},
    illustration: true,
    text: 'Can school gardens, fruit trees or market gardens improve food access in cities? Studies can also measure their effects on shade, stormwater runoff or urban biodiversity.'
  }
];

export const VENUE = {
  mapEmbed: 'https://www.openstreetmap.org/export/embed.html?bbox=5.1320%2C7.2970%2C5.1440%2C7.3060&layer=mapnik&marker=7.30134%2C5.13805',
  mapLarger: 'https://www.openstreetmap.org/?mlat=7.30134&mlon=5.13805#map=17/7.30134/5.13805',
  googleMaps: 'https://maps.app.goo.gl/LQiNScPbWt3H2Cv5A?g_st=ac',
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
