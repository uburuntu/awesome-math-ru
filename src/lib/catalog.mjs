// The Markdown lists double as a readable fallback on GitHub. The small HTML
// comments keep book links stable even after a title or an author is corrected.
export const topics = {
  general: 'Общие курсы',
  algebra: 'Алгебра',
  linear: 'Линейная алгебра',
  geometry: 'Геометрия',
  analysis: 'Анализ',
  ode: 'Дифференциальные уравнения',
  topology: 'Топология',
  logic: 'Логика и множества',
  probability: 'Вероятность',
  numbers: 'Теория чисел',
  categories: 'Теория категорий',
  history: 'История математики',
  physics: 'Физика',
}
export const levels = { start: 'Начальный', basic: 'Базовый', advanced: 'Продвинутый' }
const sectionLevels = {
  'Школьная математика': 'start',
  'Базовая математика': 'basic',
  'Курсы для продвинутых математиков': 'advanced',
  'История математики': 'start',
}
const sections = {
  'Общие курсы': 'general', 'Алгебра': 'algebra', 'Общая алгебра': 'algebra',
  'Линейная алгебра': 'linear', 'Геометрия': 'geometry', 'Тригонометрия': 'geometry',
  'Дифференциальная геометрия': 'geometry', 'Алгебраическая геометрия': 'geometry',
  'Начала анализа': 'analysis', 'Математический анализ': 'analysis',
  'Вариационное исчисление': 'analysis', 'Функциональный анализ': 'analysis',
  'Дифференциальные уравнения': 'ode', 'Топология': 'topology', 'Логика': 'logic',
  'Вероятность': 'probability', 'Теория категорий': 'categories',
  'История математики': 'history', 'Общая физика': 'physics', 'Теоретическая физика': 'physics',
}
const bookPattern = /^\* \*\*(.+?)\*\* · (.+?) — (.+?)(?: \[([^\]]+)\]\((https:\/\/[^\s)]+)\))? <!-- ([a-z0-9-]+)(?: ([a-z]+) ([a-z]+))?( online)? -->$/
const linkPattern = /^\* \[(.+?)\]\((https:\/\/[^\s)]+)\) — (.+)$/

export function parseCatalog(markdown) {
  const [, body] = markdown.split('<!-- END_TOC -->')
  const anchors = new Set()
  const books = []
  const resources = []
  let group, section, subject, pending = []
  for (const line of body.split('\n')) {
    if (!line || line.startsWith('[↑')) continue
    if (line.startsWith('<a id="')) {
      pending.push(line.split('"')[1])
      continue
    }
    if (line.startsWith('#')) {
      subject = line.replace(/^#+ /, '')
      if (!line.startsWith('### ')) section = subject
      if (line.startsWith('# ')) group = section
      const base = subject.toLowerCase().replaceAll(' ', '-')
      let anchor = base
      for (let n = 1; anchors.has(anchor); n++) anchor = base + '-' + n
      anchors.add(anchor)
      if (group === 'Математичные ссылки') {
        if (group !== section) resources.push({ name: section, anchor, links: [] })
      } else pending.push(anchor)
      continue
    }
    if (group === 'Математичные ссылки') {
      const link = line.match(linkPattern)
      if (!link) throw new Error('Проверьте ссылку в README.md — ' + line)
      const [, name, href, note] = link
      resources.at(-1).links.push({ name, href, note })
      continue
    }
    const match = line.match(bookPattern)
    if (!match) throw new Error('Проверьте запись в README.md — ' + line)
    const [, title, author, note, label, href, id, topic = sections[section], level = sectionLevels[group]
      ?? ({ 'Общая физика': 'basic', 'Теоретическая физика': 'advanced' })[section], read] = match
    if (!topics[topic] || !levels[level] || books.some(b => b.id === id)) {
      throw new Error('Проверьте тему, уровень и идентификатор книги — ' + id)
    }
    const online = Boolean(read)
    if (online && !href) throw Error('Для открытого текста нужна ссылка — ' + id)
    books.push({ id, section, subject, title, author, note, label, href, online, topic, level, anchors: pending })
    pending = []
  }
  return { books, resources }
}

export function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{Letter}\d]+/gu, ' ').trim()
}

export function matches(text, query) {
  return normalize(query).split(' ').every(word => text.includes(word))
}

const plural = new Intl.PluralRules('ru')
export function bookCount(count) {
  const ending = { one: 'книга', few: 'книги', many: 'книг' }[plural.select(count)]
  return count + ' ' + ending
}
