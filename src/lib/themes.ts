/** Seasonal looks the store can wear. Names match the backend. */
export const THEMES = ['winter', 'christmas', 'dashain', 'tihar', 'holi', 'new-year'] as const
export type ThemeName = (typeof THEMES)[number]
export const isTheme = (value: unknown): value is ThemeName => THEMES.includes(value as ThemeName)
