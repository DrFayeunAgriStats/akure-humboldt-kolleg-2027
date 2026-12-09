export const THEMES = [
  "Climate change, sustainable natural resources, biodiversity conservation and food security",
  "Youth-led innovation for climate-smart agroecological systems and environmental advocacy",
  "Traditional Ecological Knowledge (TEK) and nature-based solutions in agriculture, biodiversity conservation and climate change adaptation",
  "One Health approaches and food security under climate change",
  "Emerging technologies and innovations for the biodiversity–climate–food nexus",
  "Application of artificial intelligence and geo-informatics in food production, climate change and natural resources management",
  "Integrated farming and agroforestry systems in production; utilization and domestication of lesser-known wild edible plant and animal species",
  "Biotechnology, novel breeding techniques, and modern food processing along the agro-value chain",
  "Urban environmental sustainability, climate change and edible landscapes"
] as const;

export function isThemeTrack(track: number) {
  return Number.isInteger(track) && track >= 1 && track <= THEMES.length;
}

export const EVENT_START=process.env.NEXT_PUBLIC_EVENT_START||'2027-03-15T00:00:00+01:00';
