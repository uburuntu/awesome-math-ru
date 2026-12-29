// Keep the current GitHub Pages source (master, /) and its custom domain.
// Only touch our own generated files. Remove stale hashes using the manifest.
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
const files = readdirSync('dist/static').sort()
const manifest = 'static/generated.txt'
mkdirSync('static', { recursive: true })
if (existsSync(manifest)) {
  for (const name of readFileSync(manifest, 'utf8').split('\n')) {
    if (/^[\w.-]+\.(?:js|css|woff2|svg)$/.test(name) && !files.includes(name) && existsSync('static/' + name)) {
      unlinkSync('static/' + name)
    }
  }
}
for (const name of files) copyFileSync('dist/static/' + name, 'static/' + name)
writeFileSync(manifest, files.join('\n') + '\n')
for (const file of ['index.html','README.en.html']) copyFileSync('dist/' + file, file)
for (const file of ['CNAME','.nojekyll']) copyFileSync(file, 'dist/' + file)
cpSync('favicons', 'dist/favicons', {recursive:true})
for (const family of ['onest', 'lora']) {
  const license = 'node_modules/@fontsource-variable/' + family + '/LICENSE'
  const text = readFileSync(license, 'utf8').replace(/[ \t]+$/gm, '')
  for (const dir of ['static/', 'dist/static/']) writeFileSync(dir + family + '-OFL.txt', text)
}
