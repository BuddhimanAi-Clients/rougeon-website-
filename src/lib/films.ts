/**
 * The brand films. The hero plays a 720p cut of the campaign film (with its
 * soundtrack, streamed); the 1080p film loads only when someone opens the player.
 */
export const FILMS = {
  hero: { webm: '/media/film/hero-film.webm', mp4: '/media/film/hero-film.mp4', webm540: '/media/film/hero-film-540.webm', mp4540: '/media/film/hero-film-540.mp4', poster: '/media/film/hero-film.jpg', ambient: '/media/film/hero-ambient.jpg' },
  full: { mp4: '/media/film/campaign-film.mp4', poster: '/media/film/campaign-film.jpg', length: '0:22' },
}

/** "Medium" sound: loud enough to feel cinematic, quiet enough not to startle. */
export const HERO_VOLUME = 0.45
