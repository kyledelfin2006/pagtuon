import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const files = globSync('src/**/*.css').filter((file) => !/[\\/]tokens\.css$/.test(file))

test('only the tokens hold raw colours, sizes and distances', () => {
  const raw = files.flatMap((file) =>
    readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ''))
      .split('\n')
      .map((line, index) => ({ line, place: `${file}:${index + 1} ${line.trim()}` }))
      // Media queries can't read custom properties.
      .filter(({ line }) => !line.trim().startsWith('@media'))
      .filter(({ line }) => /#[\da-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(|\d(px|rem|em|ch)\b/i.test(line))
      .map(({ place }) => place),
  )

  expect(files.length).toBeGreaterThan(0)
  expect(raw).toEqual([])
})

test('every token that is used exists', () => {
  const defined = new Set(readFileSync('src/styles/tokens.css', 'utf8').match(/--[\w-]+(?=:)/g))
  const used = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]!))

  expect(used.filter((name) => !defined.has(name))).toEqual([])
})

test('the dark theme gives every colour a value', () => {
  const [light, dark] = readFileSync('src/styles/tokens.css', 'utf8').split(":root[data-theme='dark']")
  const colours = (css: string) => css.match(/--color-[\w-]+(?=:)/g)?.sort()

  expect(colours(dark!)).toEqual(colours(light!))
})

test('the lesson page has a contrast of at least 4.5 for text in both themes, on highlights too', () => {
  const [light, dark] = readFileSync('src/styles/tokens.css', 'utf8').split(":root[data-theme='dark']")
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const tooLow = [light!, dark!].flatMap((css, theme) => {
    const colour = (name: string) => new RegExp(`--color-${name}: (#[\\da-f]{6});`).exec(css)![1]!
    const contrast = (one: string, two: string) => {
      const [high, low] = [luminance(colour(one)), luminance(colour(two))].sort((a, b) => b - a)
      return (high! + 0.05) / (low! + 0.05)
    }
    const highlights = ['highlight-yellow', 'highlight-blue', 'highlight-pink']
    const grounds = ['reading-ground', 'reading-surface', 'reading-tint', 'reading-panel']
    const roles = ['definition', 'example', 'caution', 'key-idea', 'check'].map((role) => `role-${role}`)
    return [
      ...['reading-text', 'reading-accent'].flatMap((text) => [...grounds, ...highlights].map((ground) => [text, ground])),
      ...['reading-muted', 'reading-success', 'reading-error'].flatMap((text) => grounds.map((ground) => [text, ground])),
      ...roles.map((role) => [role, 'reading-ground']),
    ]
      .filter(([text, ground]) => contrast(text!, ground!) < 4.5)
      .map((pair) => `${['light', 'dark'][theme]}: ${pair.join(' on ')} ${contrast(pair[0]!, pair[1]!).toFixed(2)}`)
  })

  expect(tooLow).toEqual([])
})
