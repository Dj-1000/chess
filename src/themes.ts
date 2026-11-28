export type ThemeId = 'hall' | 'paper' | 'walnut'

export type Theme = {
  name: string
  light: string // light square color
  dark: string // dark square color
  pieceSet: string // folder name inside public/pieces
}

// To add a theme later: add it here, add its colors in index.css,
// and drop its piece images in public/pieces/<folder>.
export const THEMES: Record<ThemeId, Theme> = {
  hall: { name: 'Tournament', light: '#ece3d0', dark: '#5f7d6c', pieceSet: 'jupiter' },
  paper: { name: 'Paper', light: '#ebe5d6', dark: '#7d907f', pieceSet: 'jupiter' },
  walnut: { name: 'Walnut', light: '#d9b98c', dark: '#9a6a47', pieceSet: 'juno' },
}