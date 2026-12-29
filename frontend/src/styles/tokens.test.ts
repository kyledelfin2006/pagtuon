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

test('the dark theme is one quiet ink, without a vivid blue', () => {
  const dark = readFileSync('src/styles/tokens.css', 'utf8').split(":root[data-theme='dark']")[1]!
  const ink = ['page', 'surface', 'ground', 'tint', 'text', 'muted', 'line', 'control', 'accent', 'accent-hover', 'fill', 'panel-line']
  const vivid = ink.filter((name) => {
    const hex = new RegExp(`--color-${name}: #([\\da-f]{6});`).exec(dark)?.[1] ?? 'ff0000'
    const parts = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16))
    return Math.max(...parts) - Math.min(...parts) > 45
  })

  expect(vivid).toEqual([])
})

test('no two meanings share a colour', () => {
  const [light, dark] = readFileSync('src/styles/tokens.css', 'utf8').split(":root[data-theme='dark']")
  for (const css of [light!, dark!]) {
    const colours = ['accent', 'success', 'error', 'role-definition', 'role-example', 'role-caution', 'role-key-idea'].map(
      (name) => new RegExp(`--color-${name}: (#[\\da-f]{6});`).exec(css)?.[1],
    )
    expect(colours).not.toContain(undefined)
    expect(new Set(colours).size).toBe(colours.length)
  }
})

test('text has a contrast of at least 4.5 in both themes, on highlights and filled buttons too', () => {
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
    const grounds = ['ground', 'surface', 'tint']
    const roles = ['definition', 'example', 'caution', 'key-idea'].map((role) => `role-${role}`)
    return [
      ...['text', 'accent'].flatMap((text) => [...grounds, ...highlights].map((ground) => [text, ground])),
      ...['muted', 'success', 'error', ...roles].flatMap((text) => grounds.map((ground) => [text, ground])),
      ['on-panel', 'panel'],
      ['on-fill', 'fill'],
      ['surface', 'accent-hover'],
    ]
      .filter(([text, ground]) => contrast(text!, ground!) < 4.5)
      .map((pair) => `${['light', 'dark'][theme]}: ${pair.join(' on ')} ${contrast(pair[0]!, pair[1]!).toFixed(2)}`)
  })

  expect(tooLow).toEqual([])
})
