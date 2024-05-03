"use client"

export const isDeltaMobile = () => {
  return (window as any).ReactNativeWebView ? true : false
}
