import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'
import { normalize, matches, parseCatalog, bookCount } from '../src/lib/catalog.mjs'
import { paths } from '../src/lib/paths.mjs'

const read = file => readFileSync(file, 'utf8')
const markdown = read('README.md')
const { books, resources } = parseCatalog(markdown)
const bookById = id => books.find(b => b.id === id)

test('every annotated entry and resource reaches the catalog exactly once', () => {
  assert.equal(books.length, markdown.match(/^\* \*\*/gm).length)
  assert.equal(new Set(books.map(book => book.id)).size, books.length)
  assert.equal(resources.flatMap(group => group.links).length, markdown.match(/^\* \[.+?\]\(https:/gm).length)
  assert.ok(books.length >= 157)
  assert.ok(books.filter(b => b.online).length >= 34)
  assert.equal(bookById('treil').online, true)
  assert.equal(bookById('courant').online, false)
  assert.equal(bookById('jackson').subject, 'Электродинамика')
})

test('reject malformed books, reused permalinks and missing online sources', () => {
  const readme = withChange => parseCatalog('<!-- END_TOC -->\n# Базовая математика\n## Алгебра\n' + withChange)
  const book = '* **Курс** · Автор — Описание. <!-- course -->'
  assert.throws(() => readme(book.replace('**Курс**', 'Курс')))
  assert.throws(() => readme(book + '\n' + book))
  assert.throws(() => readme(book.replace('course', 'course online')))
})

test('query tokens are independent of case, punctuation, е/ё and order', () => {
  const text = normalize('Геометрия в картинках. А. В. Акопян')
  assert.equal(matches(text, 'АкОпЯн    геометрия'), true)
  assert.equal(matches(text, 'АкОпЯн анализ'), false)
  assert.equal(matches(normalize('В. В. Терёшин'), 'терешин'), true)
  assert.equal(matches(text, ''), true)
})

test('all reading paths refer to books with open texts or source notes', () => {
  for (const {steps} of paths) for (const [id] of steps) assert.ok(bookById(id)?.href, id)
})

test('preserve the old section anchors, including duplicate course names', () => {
  for (const [id, anchor] of [
    ['courant', 'математика-для-самых-маленьких'],
    ['tao', 'математический-анализ'],
    ['lvovsky-complex', 'математический-анализ-1'],
    ['arnold-advanced', 'дифференциальные-уравнения-1'],
    ['fomenko', 'топология-1'],
  ]) assert.ok(bookById(id).anchors.includes(anchor), id)
})

for (const file of ['index.html', 'README.en.html']) {
  test('all internal links resolve in ' + file, () => {
    const html = read(file)
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
    assert.equal(ids.length, new Set(ids).size)
    const links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1])
    if (file === 'index.html') {
      for (const book of books) assert.ok(ids.includes('book-' + book.id), book.id)
      for (const [, anchor] of markdown.matchAll(/\]\(#([^)]+)\)/g)) assert.ok(ids.includes(anchor), anchor)
    }
    for (const url of links) {
      if (url.startsWith('#')) assert.ok(ids.includes(decodeURIComponent(url.slice(1))), url)
      else if (url.startsWith('/')) assert.ok(existsSync('.' + url), url)
      else assert.equal(new URL(url).protocol, 'https:', url)
    }
  })
}

test('book count reflects Russian plurals when the filters change', () => {
  assert.deepEqual([0, 1, 11, 21, 34, 157].map(bookCount),
    ['0 книг', '1 книга', '11 книг', '21 книга', '34 книги', '157 книг'])
})
