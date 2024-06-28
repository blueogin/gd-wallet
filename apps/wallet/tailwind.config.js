/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx}",
    "./sections/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "goodwallet-gradient-from": "var(--color-goodwallet-gradient-from)",
        "goodwallet-gradient-to": "var(--color-goodwallet-gradient-to)",
        "goodwallet-error": "var(--color-goodwallet-error)",
        "gray-2": "#242424",
        "gray-3": "#4d4d4d",
        "gray-4": "#666666",
        "gray-5": "#808080",
        "gray-7": "#cccccc",
        "gray-8": "#1f1f1f",
        "dark-1": "#111111",
        "etoro-green-from": "#13C636",
        "etoro-green-to": "#6BF5C0",
        "blue-1": "#1884FF",
        "goodwallet-pnl-red": "#F0162F",
        "goodwallet-pnl-green": "#34D96C",
      },
    },
    fontFamily: {
      sans: [
        "Public Sans",
        "-apple-system",
        "BlinkMacSystemFont",
        "San Francisco",
        "Segoe UI",
        "Helvetica Neue",
        "Lucida Grande",
        "sans-serif",
      ],
    },
  },
  plugins: [],
}
