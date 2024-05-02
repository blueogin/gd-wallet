import pino from "pino"

const moduleRe = /(apps|packages)\//

const logger = pino()

export const es6Name = (url: string) => {
  const { pathname } = new URL(url)

  return pathname
    .slice(pathname.search(moduleRe))
    .replace(moduleRe, "")
    .replace(/\.tsx?$/, "")
}

export default logger
