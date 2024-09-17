"use client"

export const isDeltaMobile = () => {
  return (window as any).ReactNativeWebView ? true : false
}

export const isPasskeyEnabled = () => {
  return (window as any).PublicKeyCredential ? true : false
}
