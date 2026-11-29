/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // NOCTURNE art tokens: warm ink, bone, umber, ember — driven by CSS vars for Dark & Light themes.
        ink: {
          DEFAULT: 'rgb(var(--c-ink) / <alpha-value>)',
          raised: 'rgb(var(--c-ink-raised) / <alpha-value>)',
          deep: 'rgb(var(--c-ink-deep) / <alpha-value>)',
        },
        bone: {
          DEFAULT: 'rgb(var(--c-bone) / <alpha-value>)',
          dim: 'rgb(var(--c-bone-dim) / <alpha-value>)',
          muted: 'rgb(var(--c-bone-muted) / <alpha-value>)',
        },
        umber: {
          DEFAULT: 'rgb(var(--c-umber) / <alpha-value>)',
          line: 'rgb(var(--c-umber-line) / <alpha-value>)',
          glow: 'rgb(var(--c-umber-glow) / <alpha-value>)',
        },
        ember: {
          DEFAULT: 'rgb(var(--c-ember) / <alpha-value>)',
          soft: 'rgb(var(--c-ember-soft) / <alpha-value>)',
          deep: 'rgb(var(--c-ember-deep) / <alpha-value>)',
        },
        verdigris: 'rgb(var(--c-verdigris) / <alpha-value>)',
        // Legacy names kept so older call sites resolve to the active theme palette.
        obsidian: 'rgb(var(--c-ink) / <alpha-value>)',
        charcoal: 'rgb(var(--c-ink-raised) / <alpha-value>)',
        slate: 'rgb(var(--c-umber-line) / <alpha-value>)',
        pewter: 'rgb(var(--c-bone-muted) / <alpha-value>)',
        gold: 'rgb(var(--c-ember) / <alpha-value>)',
        'gold-dim': 'rgb(var(--c-ember-deep) / <alpha-value>)',
        crimson: 'rgb(var(--c-crimson) / <alpha-value>)',
        sage: 'rgb(var(--c-sage) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['"Cormorant Garamond Variable"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        ritual: ['"Cormorant Garamond Variable"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        brand: '0.34em',
        ritual: '0.24em',
      },
    },
  },
  plugins: [],
}
