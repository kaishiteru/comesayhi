// Bundles the browser-only preview (preview/src) into one self-contained file: preview/index.html.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const work = mkdtempSync(join(tmpdir(), 'comesayhi-preview-'))

try {
  const cssFile = join(work, 'app.css')
  execFileSync(
    join(root, 'node_modules/.bin/tailwindcss'),
    ['-i', join(root, 'app/globals.css'), '-o', cssFile, '--minify'],
    { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
  )

  const result = await build({
    entryPoints: [join(root, 'preview/src/main.tsx')],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    tsconfig: join(root, 'tsconfig.json'),
    define: { 'process.env.NODE_ENV': '"production"' },
    legalComments: 'none',
    logLevel: 'warning',
  })

  const css = readFileSync(cssFile, 'utf8')
  // A closing script tag inside the bundle would end the inline script early.
  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const searchMeta = readFileSync(join(root, 'preview/src/search-meta.txt'), 'utf8').trim()

  const html = `<!DOCTYPE html>
<html lang="en" class="light" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Come Say Hi demo</title>
${searchMeta}
<style>${css}</style>
</head>
<body class="bg-background text-foreground">
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`
  writeFileSync(join(root, 'preview/index.html'), html)
  console.log(`preview/index.html written (${Math.round(html.length / 1024)} KB)`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
