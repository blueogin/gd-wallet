export const textColors = {
  "--color-white": "rgba(255, 255, 255, 1)",
  "--color-black": "rgba(0, 0, 0, 1)",
  "--color-grey": "rgba(153, 153, 153, 1)",
  "--color-green": "rgba(0, 211, 149, 1)",
  "--color-red": "rgba(255, 77, 79, 1)",
  "--color-purple": "rgba(105, 51, 255, 1)",
  "--color-blue": "rgba(26, 133, 255, 1)",
}

export const backgroundColors = {
  ...textColors,
  "--color-gradient":
    "linear-gradient(90deg, var(--color-purple) 0%, var(--color-blue) 100%)",
}

export const contentSizes = {
  "--max-content-width": "768px",
}

export const fontSizes = {
  "--font-size-10": "10px",
  "--font-size-12": "12px",
  "--font-size-14": "14px",
  "--font-size-20": "20px",
  "--font-size-32": "32px",
}

export const fontWeights = {
  "--font-weight-400": "400",
  "--font-weight-600": "600",
}
