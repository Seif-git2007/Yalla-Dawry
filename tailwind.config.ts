import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas-rgb) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--bg-surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
          muted: 'rgb(var(--bg-muted-rgb) / <alpha-value>)',
          ticket: 'rgb(var(--bg-ticket-rgb) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink-primary-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--ink-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
          inverse: 'rgb(var(--ink-inverse-rgb) / <alpha-value>)',
        },
        /* Chalk primary action (clean off-white on dark, charcoal on light) */
        primary: {
          DEFAULT: 'rgb(var(--action-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--action-primary-hover-rgb) / <alpha-value>)',
          ink: 'rgb(var(--action-primary-ink-rgb) / <alpha-value>)',
        },
        /* Restrained Volt Lime accent */
        volt: {
          DEFAULT: 'rgb(var(--accent-volt-rgb) / <alpha-value>)',
          hover: 'rgb(var(--accent-volt-hover-rgb) / <alpha-value>)',
          soft: 'var(--accent-volt-soft)',
          ink: 'rgb(var(--accent-volt-ink-rgb) / <alpha-value>)',
        },
        turf: {
          DEFAULT: 'rgb(var(--brand-turf-rgb) / <alpha-value>)',
          deep: 'rgb(var(--brand-turf-deep-rgb) / <alpha-value>)',
          light: 'rgb(var(--brand-turf-light-rgb) / <alpha-value>)',
        },
        signal: {
          rec: 'rgb(var(--signal-rec-rgb) / <alpha-value>)',
          recSoft: 'var(--signal-rec-soft)',
          success: 'rgb(var(--signal-success-rgb) / <alpha-value>)',
          successSoft: 'var(--signal-success-soft)',
          warning: 'rgb(var(--signal-warning-rgb) / <alpha-value>)',
          warningSoft: 'var(--signal-warning-soft)',
          error: 'rgb(var(--signal-error-rgb) / <alpha-value>)',
          errorSoft: 'var(--signal-error-soft)',
        },
        line: {
          DEFAULT: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
          pitch: 'var(--border-pitch)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        board: '6px',
        control: '8px',
        card: '12px',
        pill: '9999px',
      },
      transitionTimingFunction: {
        pitch: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
