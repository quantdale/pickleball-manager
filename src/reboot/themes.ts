export type ResortThemeId = 'palm-springs' | 'poolside-aqua' | 'night-stadium'

export type ResortTheme = {
  id: ResortThemeId
  name: string
  shortLabel: string
  emoji: string
  tagline: string
  heroImage: string
  swatchColors: [string, string, string]
}

export const RESORT_THEMES: ResortTheme[] = [
  {
    id: 'palm-springs',
    name: 'Palm Springs Sun',
    shortLabel: 'Palm Springs',
    emoji: '🌴',
    tagline: 'Terracotta warmth, sunlit sand & lime court pop',
    heroImage: '/art/hero_resort_court.jpg',
    swatchColors: ['#FF6B4A', '#C8F135', '#00B8A9'],
  },
  {
    id: 'poolside-aqua',
    name: 'Poolside Aqua',
    shortLabel: 'Poolside',
    emoji: '🏖️',
    tagline: 'Riviera turquoise, cabana white & mango zest',
    heroImage: '/art/hero_resort_court.jpg',
    swatchColors: ['#00B4D8', '#FF9F1C', '#2EC4B6'],
  },
  {
    id: 'night-stadium',
    name: 'Night Lights Stadium',
    shortLabel: 'Night Lights',
    emoji: '🌙',
    tagline: 'Electric floodlights, volt lime & twilight court',
    heroImage: '/art/night_stadium.jpg',
    swatchColors: ['#161B33', '#D4FF2A', '#FF4D8D'],
  },
]

export const THEME_STORAGE_KEY = 'smashclub_v2_theme'

export function getThemeById(id: ResortThemeId): ResortTheme {
  return RESORT_THEMES.find((theme) => theme.id === id) ?? RESORT_THEMES[0]
}

export function applyResortTheme(id: ResortThemeId): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', id)
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id)
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedTheme(): ResortThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (
      saved === 'palm-springs' ||
      saved === 'poolside-aqua' ||
      saved === 'night-stadium'
    ) {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'palm-springs'
}
