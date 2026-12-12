const theme = document.querySelector('#theme')
const media = matchMedia('(prefers-color-scheme: dark)')
const themes = ['system', 'light', 'dark']
const themeLabels = JSON.parse(theme.dataset.themes)
function applyTheme() {
  const preference = document.documentElement.dataset.preference
  document.documentElement.dataset.theme =
    preference === 'system' ? (media.matches ? 'dark' : 'light') : preference
  const label = `${theme.dataset.label}: ${themeLabels[themes.indexOf(preference)]}`
  theme.setAttribute('aria-label', label)
  theme.title = label
  document.querySelectorAll('[data-theme-choice]').forEach((item) => {
    item.setAttribute('aria-checked', String(item.dataset.themeChoice === preference))
  })
}
applyTheme()
const dropdowns = [...document.querySelectorAll('.preference-dropdown')]
function syncLanguageLinks() {
  for (const link of document.querySelectorAll('#language-menu a')) {
    link.hash = document.getElementById(location.hash.slice(1)) ? location.hash : ''
  }
}
syncLanguageLinks()
window.addEventListener('hashchange', syncLanguageLinks)
function closePreferences() {
  dropdowns.forEach((dropdown) => {
    dropdown.querySelector('[aria-haspopup]').setAttribute('aria-expanded', 'false')
    dropdown.querySelector('[role="menu"]').hidden = true
  })
}
dropdowns.forEach((dropdown) => {
  const trigger = dropdown.querySelector('[aria-haspopup]')
  const popup = dropdown.querySelector('[role="menu"]')
  const items = [...popup.querySelectorAll('[role="menuitemradio"]')]
  function open(last = false) {
    closePreferences()
    popup.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    const selected = items.find((item) => item.getAttribute('aria-checked') === 'true')
    const target = last ? items.at(-1) : (selected ?? items[0])
    target.focus()
  }
  trigger.addEventListener('click', () => {
    if (popup.hidden) open()
    else closePreferences()
  })
  trigger.addEventListener('keydown', (event) => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      open(event.key === 'ArrowUp')
    }
  })
  popup.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement)
    let next
    if (event.key === 'ArrowDown') next = (index + 1) % items.length
    if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = items.length - 1
    if (next !== undefined) {
      event.preventDefault()
      items[next].focus()
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closePreferences()
      trigger.focus()
    }
    if (event.key === 'Tab') {
      closePreferences()
      trigger.focus()
    }
    if (event.key === ' ' && document.activeElement.tagName === 'A') {
      event.preventDefault()
      document.activeElement.click()
    }
  })
  popup.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-theme-choice]')
    if (!choice) return
    const preference = choice.dataset.themeChoice
    document.documentElement.dataset.preference = preference
    applyTheme()
    try {
      localStorage.setItem('flow-learn-theme', preference)
    } catch {}
    closePreferences()
    trigger.focus()
  })
})
document.addEventListener('click', (event) => {
  if (!event.target.closest('.preference-dropdown')) closePreferences()
})
document.addEventListener('focusin', (event) => {
  if (!event.target.closest('.preference-dropdown')) closePreferences()
})
media.addEventListener('change', applyTheme)
const menu = document.querySelector('.menu-button')
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false')
  document.body.classList.remove('menu-open')
}
document.addEventListener('click', (event) => {
  if (!event.target.closest('#sidebar, .menu-button, dialog')) closeMenu()
})
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true'
  menu.setAttribute('aria-expanded', String(open))
  document.body.classList.toggle('menu-open', open)
})
const dialog = document.querySelector('dialog')
const input = document.querySelector('#search-input')
const results = document.querySelector('#search-results')
const status = document.querySelector('#search-status')
let pending
const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
async function search() {
  let entries
  if (!pending)
    pending = fetch('../search.json')
      .then((r) => {
        if (!r.ok) throw new Error('search')
        return r.json()
      })
      .catch(() => {
        pending = undefined
        throw new Error('search')
      })
  try {
    entries = await pending
  } catch {
    status.textContent =
      document.body.dataset.locale === 'en'
        ? 'Search could not load. Close and try again.'
        : 'Não foi possível carregar a busca. Feche e tente novamente.'
    return
  }
  if (!dialog.open) return
  const words = normalize(input.value).trim().split(/\s+/).filter(Boolean)
  const found = entries.filter((e) =>
    words.every((w) => normalize(e.title + ' ' + e.description + ' ' + e.text).includes(w)),
  )
  results.replaceChildren()
  status.textContent = found.length ? '' : status.dataset.empty
  for (const entry of found) {
    const a = document.createElement('a')
    a.href = '../' + entry.url
    const title = document.createElement('strong')
    title.textContent = entry.title
    const description = document.createElement('span')
    description.textContent = entry.description
    a.append(title, description)
    results.append(a)
  }
}
function openSearch() {
  dialog.showModal()
  input.focus()
  void search()
}
document.querySelector('.search-trigger').addEventListener('click', openSearch)
document.querySelector('.close-search').addEventListener('click', () => dialog.close())
dialog.addEventListener('close', () => {
  input.value = ''
  results.replaceChildren()
  status.textContent = ''
})
input.addEventListener('input', search)
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close()
  }
})
document.addEventListener('keydown', (e) => {
  if (
    (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) ||
    ((e.metaKey || e.ctrlKey) && e.key === 'k')
  ) {
    e.preventDefault()
    if (!dialog.open) openSearch()
  }
  if (e.key === 'Escape' && !dialog.open && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu()
    menu.focus()
  }
})
