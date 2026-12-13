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
  {title: 'What you’ll gain', text: 'Take part in a hands-on workshop on research proposal writing, share findings across nine scientific sub-themes and meet researchers and other participants at the scientific exhibition.'},
  {title: 'What the Kolleg aims to produce', text: 'Build relationships for joint research and develop practical recommendations for policy and practice.'}
] as const;

export const SUBTHEMES_INTRO =
  'Choose the track that best fits your abstract. The examples below show the kinds of work each track covers.';

type Subtheme = {
  image: {src: string; alt: string};
  text: string;
  credit?: {author: string; source?: string};
};

export const SUBTHEMES: readonly Subtheme[] = [
  {
    image: {src: '/images/forest/forest-canopy-stand.webp', alt: 'Tall forest trees seen from beneath the canopy'},
    text: 'How do changing rainfall and land use affect crop yields, water availability and biodiversity? Studies can also assess land, water or forest management practices that sustain food production under climate stress.',
    credit: {author: 'Prof. Jonathan C. Onyekwelu'}
  },
  {
    image: {src: '/images/subthemes/soil-preparation-nigeria.webp', alt: 'A young farmer preparing soil with a hoe in Nigeria'},
    text: 'Share what young people are testing on farms, from mulching and mixed cropping to water-saving practices. This track also covers youth-led campaigns on soil conservation, habitat protection and climate adaptation.',
    credit: {author: 'NiferO', source: 'https://commons.wikimedia.org/wiki/File:Preparing_the_Soil_for_planting.jpg'}
  },
  {
    image: {src: '/images/subthemes/agroforestry.webp', alt: 'A farmer tending crops under the shade of tall trees'},
    text: 'Document practices such as local seed selection, seasonal planting calendars or protection of useful trees. Studies may assess how these practices or other nature-based solutions protect biodiversity and help communities adapt to drought or flooding.'
  },
  {
    image: {src: '/images/subthemes/one-health.webp', alt: 'Field workers observing goats and crops on a mixed farm'},
    text: 'Examine how drought, flooding or heat affects human, animal and environmental health through food systems. Examples include risks to food safety after floods, livestock diseases during drought and ways to protect access to nutritious food.'
  },
  {
    image: {src: '/images/subthemes/precision-agriculture.webp', alt: 'A researcher with a field tablet and a survey drone above crop rows'},
    text: 'Present emerging tools such as low-cost soil sensors, acoustic wildlife monitors or water-efficient irrigation. Report what the technology measures or improves, and what it costs to use in the field.'
  },
  {
    image: {src: '/images/subthemes/ai-geo-informatics.webp', alt: 'A researcher holding a crop map on a tablet as a drone surveys a maize field'},
    text: 'Use machine learning, GIS or remote sensing to forecast yields, map drought exposure or track forest loss. Studies can test how well predictions and maps match observations on the ground.'
  },
  {
    image: {src: '/images/subthemes/mixed-cropping.webp', alt: 'Groundnut and amaranth growing alongside moringa in a mixed-crop field'},
    text: 'Assess how combinations of crops, livestock and trees affect yields, soil fertility or farm incomes. This track also covers the use and domestication of lesser-known wild edible plants and animals.',
    credit: {author: 'Anniwinner', source: 'https://commons.wikimedia.org/wiki/File:Farm_03.jpg'}
  },
  {
    image: {src: '/images/subthemes/agricultural-biotechnology.webp', alt: 'A crop scientist examining seed samples in a laboratory beside food-processing equipment'},
    text: 'Report advances in breeding for heat tolerance or nutrition, producing clean planting material through tissue culture, or processing foods to improve their shelf life and value.'
  },
  {
    image: {src: '/images/subthemes/urban-farmland-nigeria.webp', alt: 'Vegetable plots near a built-up area in Nigeria'},
    text: 'Can school gardens, fruit trees or market gardens improve food access in cities? Studies can also measure their effects on shade, stormwater runoff or urban biodiversity.',
    credit: {author: 'Stephanie cheks', source: 'https://commons.wikimedia.org/wiki/File:Urban_Farmland.jpg'}
  }
];

export const VENUE = {
  mapEmbed: 'https://www.openstreetmap.org/export/embed.html?bbox=5.1320%2C7.2970%2C5.1440%2C7.3060&layer=mapnik&marker=7.30134%2C5.13805',
  mapLarger: 'https://www.openstreetmap.org/?mlat=7.30134&mlon=5.13805#map=17/7.30134/5.13805',
  googleMaps: 'https://maps.app.goo.gl/LQiNScPbWt3H2Cv5A?g_st=ac',
  gallery: 'https://gnextinitiative.com/gallery',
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
