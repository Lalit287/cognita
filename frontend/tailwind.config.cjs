/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "ui-sans-serif", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
        data: ["IBM Plex Mono", "ui-monospace", "monospace"]
      },
      colors: {
        paper: "var(--color-paper)",
        ink: "var(--color-ink)",
        surface: "var(--color-surface)",
        foreground: "var(--color-foreground)",
        muted: "var(--color-muted)",
        "ledger-line": "var(--color-ledger-line)",
        "grade-crimson": "var(--color-grade-crimson)",
        moss: "var(--color-moss)",
        brass: "var(--color-brass)",
        border: "var(--color-ledger-line)",
        card: {
          DEFAULT: "var(--color-surface)",
          foreground: "var(--color-foreground)"
        },
        primary: {
          DEFAULT: "var(--color-ink)",
          foreground: "var(--color-paper)"
        },
        destructive: {
          DEFAULT: "var(--color-grade-crimson)",
          foreground: "var(--color-paper)"
        }
      },
      boxShadow: {
        lift: "0 1px 0 0 var(--color-ledger-line), 0 2px 4px rgba(27, 31, 35, 0.06)"
      },
      borderRadius: {
        "2xl": "0.5rem",
        "3xl": "0.75rem"
      }
    }
  },
  plugins: []
};
