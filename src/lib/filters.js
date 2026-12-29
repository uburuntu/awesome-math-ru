import { matches, normalize, bookCount, levels } from './catalog.mjs'

const $ = (selector) => document.querySelector(selector)
const catalog = $('#каталог')
const search = $('#search')
const input = search.querySelector('input')
const topic = $('#topic')
const level = $('#level')
const online = $('#online')
const saved = $('#saved')
const shelf = $('.shelf')
const status = $('.status')
const empty = $('.empty')
const more = $('.more')
const message = $('#message')
const synonyms = {
  axler: 'Акслер', treil: 'Трейл', sundstrom: 'Сундстром', riehl: 'Риль',
  hatcher: 'Хэтчер Hatcher', vakil: 'Вакил', tao: 'Тао', polya: 'Polya Pólya',
  courant: 'Courant Robbins', 'gelfand-shen': 'Gelfand Shen', feynman: 'Feynman',
}
const books = [...shelf.querySelectorAll('.book')].map(el => ({
  el,
  text: normalize([
    el.dataset.section, levels[el.dataset.level], el.id.slice(5), synonyms[el.id.slice(5)],
    el.querySelector('.entry').textContent, el.querySelector('.note').textContent,
    el.querySelector('.source')?.textContent,
  ].join(' ')),
}))
const batch = 12
let limit = batch
let savedOnly = false
let timer

function notify(text) {
  clearTimeout(timer)
  message.textContent = text
  timer = setTimeout(() => { message.textContent = '' }, 3200)
}

const storageKey = 'math-library:saved'
const bookmarks = new Set()
try {
  const ids = JSON.parse(localStorage.getItem(storageKey) || '[]')
  if (Array.isArray(ids)) {
    for (const id of ids) if (books.some(b => b.el.id === id)) bookmarks.add(id)
  }
} catch { /* In private mode the in-memory shelf still works. */ }

function mark(el) {
  const selected = bookmarks.has(el.id)
  const button = el.querySelector('.star')
  button.hidden = false
  button.setAttribute('aria-pressed', String(selected))
  button.title = selected ? 'Убрать из закладок' : 'Добавить в закладки'
  button.setAttribute('aria-label', button.title + ' «' + el.querySelector('h3').textContent + '»')
}
for (const {el} of books) mark(el)

function render() {
  let count = 0
  for (const {el, text} of books) {
    const show = (!savedOnly || bookmarks.has(el.id))
      && (!topic.value || el.dataset.topic === topic.value)
      && (!level.value || el.dataset.level === level.value)
      && (!online.checked || el.dataset.online === 'true')
      && matches(text, input.value)
    if (show) count++
    el.hidden = !show || count > limit
  }
  $('.count').textContent = bookCount(count)
  saved.querySelector('b').textContent = bookmarks.size
  saved.querySelector('b').hidden = !bookmarks.size
  saved.setAttribute('aria-pressed', String(savedOnly))
  more.hidden = count <= limit
  if (!more.hidden) more.querySelector('span').textContent = 'Показать ещё ' + Math.min(count-limit, batch)
  const filters = [
    savedOnly && 'Закладки', input.value.trim() && '«' + input.value.trim() + '»',
    topic.value && topic.selectedOptions[0].textContent,
    level.value && level.selectedOptions[0].textContent, online.checked && 'Есть онлайн',
  ].filter(Boolean)
  status.hidden = !filters.length
  status.querySelector('span').textContent = filters.join(' · ')
  empty.hidden = count !== 0
  const noSaved = savedOnly && !bookmarks.size
  empty.querySelector('h3').textContent = noSaved ? 'Пока нет закладок' : 'Книг не нашлось'
  empty.querySelector('p').textContent = noSaved
    ? 'Нажмите на закладку рядом с названием. Выбранные книги сохранятся в этом браузере.'
    : 'Проверьте написание фамилии или попробуйте убрать один из фильтров.'
}

function update() {
  const url = new URL(location.href)
  url.hash = ''
  for (const [k,v] of Object.entries({q: input.value.trim(), topic: topic.value, level: level.value, online: online.checked && '1'})) {
    if (v) url.searchParams.set(k, v)
    else url.searchParams.delete(k)
  }
  history.replaceState(null, '', url)
  limit = batch
  render()
}

function clear() {
  savedOnly = false
  input.value = topic.value = level.value = ''
  online.checked = false
}

function restore() {
  clear()
  const {searchParams, hash} = new URL(location.href)
  input.value = searchParams.get('q') || ''
  topic.value = searchParams.get('topic') || ''
  level.value = searchParams.get('level') || ''
  online.checked = searchParams.get('online') === '1'
  let target
  try { target = document.getElementById(decodeURIComponent(hash.slice(1))) }
  catch { /* Ignore malformed external fragments. */ }
  if (target instanceof HTMLDetailsElement) target.open = true
  const item = target?.closest('.book')
  limit = batch
  if (item) {
    clear()
    limit = Math.ceil((books.findIndex(book => book.el === item) + 1) / batch) * batch
  }
  render()
  if (target) requestAnimationFrame(() => target.scrollIntoView())
}

shelf.addEventListener('click', async event => {
  const el = event.target.closest('.book')
  if (!el) return
  if (event.target.closest('.star')) {
    if (bookmarks.has(el.id)) bookmarks.delete(el.id)
    else bookmarks.add(el.id)
    mark(el)
    render()
    try { localStorage.setItem(storageKey, JSON.stringify([...bookmarks])) }
    catch { notify('Закладки доступны до закрытия страницы') }
  }
  if (event.target.closest('.permalink') && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    event.preventDefault()
    const url = new URL('/#' + el.id, location.href)
    try {
      await navigator.clipboard.writeText(url.href)
      notify('Ссылка на книгу скопирована')
    } catch {
      location.href = url.href
    }
  }
})
search.addEventListener('submit', event => {
  event.preventDefault()
  update()
  input.blur()
  catalog.scrollIntoView()
})
input.addEventListener('input', update)
$('.filters').addEventListener('change', update)
$('#reset').onclick = () => { clear(); update() }
saved.onclick = () => {
  const next = !savedOnly
  clear()
  savedOnly = next
  update()
  catalog.scrollIntoView()
}
more.onclick = () => {
  const oldLimit = limit
  limit += batch
  render()
  shelf.querySelectorAll('.book:not([hidden]) h3 a')[oldLimit]?.focus({ preventScroll: true })
}
for (const id of ['grid', 'list']) {
  $('#' + id).onclick = () => {
    shelf.classList.toggle('compact', id === 'list')
    $('#grid').setAttribute('aria-pressed', String(id === 'grid'))
    $('#list').setAttribute('aria-pressed', String(id === 'list'))
  }
}
document.addEventListener('keydown', e => {
  if (e.key === '/' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.matches('input, select, textarea')) {
    e.preventDefault()
    input.focus()
    input.select()
  }
})
for (const el of [saved, search, $('.filters')]) el.hidden = false
window.addEventListener('hashchange', restore)
window.addEventListener('popstate', restore)
restore()
