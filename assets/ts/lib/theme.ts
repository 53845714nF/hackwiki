// Dark-Mode-Zustand. Die Erstinitialisierung (vor dem ersten Paint) passiert
// inline in layouts/partials/head/theme-init.html, mit demselben Schlüssel.

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'hackwiki-theme';
const DARK_CLASS = 'dark-mode';
export const THEME_CHANGE = 'hackwiki:theme-change';

// Bilder mit eigener Dark-Variante
const DARK_IMAGES: Record<string, string> = {
  '/images/hackwiki_klein.png': '/images/hackwiki_klein_dark.png',
  '/images/hackwiki_404_klein.png': '/images/hackwiki_404_klein_dark.png',
};

export function currentTheme(): Theme {
  return document.documentElement.classList.contains(DARK_CLASS) ? 'dark' : 'light';
}

function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

export function applyTheme(theme: Theme, persist = true): void {
  document.documentElement.classList.toggle(DARK_CLASS, theme === 'dark');
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* z. B. privater Modus: Theme gilt dann nur für diese Seite */
    }
  }
  swapImages(theme);
  document.dispatchEvent(new CustomEvent<Theme>(THEME_CHANGE, { detail: theme }));
}

export function toggleTheme(): void {
  applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}

function swapImages(theme: Theme): void {
  document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    let light = img.dataset.lightSrc;
    if (!light) {
      const src = img.getAttribute('src');
      if (!src) return;
      const path = new URL(src, location.href).pathname;
      const dark = DARK_IMAGES[path];
      if (!dark) return;
      light = img.dataset.lightSrc = src;
      img.dataset.darkSrc = src.replace(path, dark);
    }
    const want = theme === 'dark' ? img.dataset.darkSrc! : light;
    if (img.getAttribute('src') !== want) img.setAttribute('src', want);
  });
}

/** Einmal beim Start: Bilder angleichen und der Systemeinstellung folgen, solange nichts gespeichert ist. */
export function initTheme(): void {
  swapImages(currentTheme());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light', false);
  });
}
