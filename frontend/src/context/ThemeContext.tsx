import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export type AccentColor = 'Emerald' | 'Blue' | 'Teal' | 'Cyan' | 'Green' | 'Orange' | 'Rose' | 'Amber';
export type FontSize = 'Compact' | 'Default' | 'Large';

export const ACCENT_PALETTES: Record<AccentColor, Record<string, string>> = {
  Emerald: {
    '50': '#ecfdf5', '100': '#d1fae5', '200': '#a7f3d0', '300': '#6ee7b7',
    '400': '#34d399', '500': '#10b981', '600': '#059669', '700': '#047857',
    '800': '#065f46', '900': '#064e3b', '950': '#022c22'
  },
  Blue: {
    '50': '#eff6ff', '100': '#dbeafe', '200': '#bfdbfe', '300': '#93c5fd',
    '400': '#60a5fa', '500': '#3b82f6', '600': '#2563eb', '700': '#1d4ed8',
    '800': '#1e40af', '900': '#1e3a8a', '950': '#172554'
  },
  Teal: {
    '50': '#f0fdfa', '100': '#ccfbf1', '200': '#99f6e4', '300': '#5eead4',
    '400': '#2dd4bf', '500': '#14b8a6', '600': '#0d9488', '700': '#0f766e',
    '800': '#115e59', '900': '#134e4a', '950': '#042f2e'
  },
  Cyan: {
    '50': '#ecfeff', '100': '#cffafe', '200': '#a5f3fc', '300': '#67e8f9',
    '400': '#22d3ee', '500': '#06b6d4', '600': '#0891b2', '700': '#0e7490',
    '800': '#155e75', '900': '#164e63', '950': '#083344'
  },
  Green: {
    '50': '#f0fdf4', '100': '#dcfce7', '200': '#bbf7d0', '300': '#86efac',
    '400': '#4ade80', '500': '#22c55e', '600': '#16a34a', '700': '#15803d',
    '800': '#166534', '900': '#14532d', '950': '#052e16'
  },
  Orange: {
    '50': '#fff7ed', '100': '#ffedd5', '200': '#fed7aa', '300': '#fdba74',
    '400': '#fb923c', '500': '#f97316', '600': '#ea580c', '700': '#c2410c',
    '800': '#9a3412', '900': '#7c2d12', '950': '#431407'
  },
  Rose: {
    '50': '#fff1f2', '100': '#ffe4e6', '200': '#fecdd3', '300': '#fda4af',
    '400': '#fb7185', '500': '#f43f5e', '600': '#e11d48', '700': '#be123c',
    '800': '#9f1239', '900': '#881337', '950': '#4c0519'
  },
  Amber: {
    '50': '#fffbeb', '100': '#fef3c7', '200': '#fde68a', '300': '#fcd34d',
    '400': '#fbbf24', '500': '#f59e0b', '600': '#d97706', '700': '#b45309',
    '800': '#92400e', '900': '#78350f', '950': '#451a03'
  }
};

interface ThemeContextValue {
  theme: Theme;
  accentColor: AccentColor;
  fontSize: FontSize;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
  setAccentColor: (c: AccentColor) => void;
  setFontSize: (f: FontSize) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('myml-theme');
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored as Theme;
  return 'dark';
}

function getInitialAccent(): AccentColor {
  if (typeof window === 'undefined') return 'Emerald';
  const stored = localStorage.getItem('myml-accent') as AccentColor;
  if (stored && ACCENT_PALETTES[stored]) return stored;
  return 'Emerald';
}

function getInitialFontSize(): FontSize {
  if (typeof window === 'undefined') return 'Default';
  const stored = localStorage.getItem('myml-fontSize') as FontSize;
  if (stored === 'Compact' || stored === 'Default' || stored === 'Large') return stored;
  return 'Default';
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [accentColor, setAccentColorState] = useState<AccentColor>(getInitialAccent);
  const [fontSize, setFontSizeState] = useState<FontSize>(getInitialFontSize);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (t: Theme) => {
      let isDark = t === 'dark';
      if (t === 'system') {
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      root.classList.toggle('dark', isDark);
    };

    applyTheme(theme);
    localStorage.setItem('myml-theme', theme);

    if (theme === 'system') {
      const listener = (e: MediaQueryListEvent) => {
        root.classList.toggle('dark', e.matches);
      };
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const palette = ACCENT_PALETTES[accentColor] || ACCENT_PALETTES.Emerald;
    Object.entries(palette).forEach(([shade, hex]) => {
      root.style.setProperty(`--primary-${shade}`, hexToRgb(hex));
    });
    localStorage.setItem('myml-accent', accentColor);
  }, [accentColor]);

  useEffect(() => {
    const root = document.documentElement;
    if (fontSize === 'Compact') root.style.fontSize = '14px';
    else if (fontSize === 'Large') root.style.fontSize = '18px';
    else root.style.fontSize = '16px';
    localStorage.setItem('myml-fontSize', fontSize);
  }, [fontSize]);

  const setTheme = (t: Theme) => setThemeState(t);
  const setAccentColor = (c: AccentColor) => setAccentColorState(c);
  const setFontSize = (f: FontSize) => setFontSizeState(f);
  const toggleTheme = () => setThemeState((p) => (p === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, accentColor, fontSize, toggleTheme, setTheme, setAccentColor, setFontSize }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
