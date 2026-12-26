// Only forward the blog's appearance. The cross-origin iframe cannot inherit CSS variables.
const properties = ['--paper', '--ink', '--secondary', '--line', '--accent', '--active', '--han']

export function blogThemeUrl(
  mode: 'light' | 'dark',
  style: Pick<CSSStyleDeclaration, 'getPropertyValue'>,
  rules: string,
) {
  const palette = properties.map(name => `${name}:${style.getPropertyValue(name).trim()}`).join(';')
  // Keep Giscus's own code highlighting and status colors. A data URL also works
  // on static hosts without CORS headers and needs no per-color stylesheet endpoint.
  const css = `@import "https://giscus.app/themes/${mode}.css";
:root {color-scheme:${mode};${palette}}
${rules}`
  return 'data:text/css;charset=utf-8,' + encodeURIComponent(css)
}
