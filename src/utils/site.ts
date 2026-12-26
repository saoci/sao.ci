import { OverlayScrollbars } from 'overlayscrollbars'
import { localPage } from './browser-links'

const root = document.documentElement
const themeButton = document.querySelector<HTMLButtonElement>('.theme')!

if (root.hasAttribute('data-overlayscrollbars-initialize')) {
  OverlayScrollbars(document.body, {
    scrollbars: {
      theme: 'os-site',
      autoHide: 'move',
      autoHideDelay: 500,
      clickScroll: 'instant',
    },
  })
}

// Keep native links and history, including when the static site is opened offline.
if (location.protocol === 'file:') {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    link.href = localPage(link.getAttribute('href')!)
  }
} else if (location.pathname === '/index.html') {
  history.replaceState(history.state, '', '/' + location.search + location.hash)
}
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]')
  if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return
  if (!/(?:\.html|\/|\/[^/.]+)$/.test(link.pathname) || (link.pathname === location.pathname && link.hash)) return
  root.dataset.page = 'leaving'
})

function setTheme(dark: boolean) {
  root.dataset.theme = dark ? 'dark' : 'light'
  themeButton.setAttribute('aria-pressed', String(dark))
  return root.dataset.theme
}

setTheme(root.dataset.theme === 'dark')
themeButton.addEventListener('click', () => {
  const theme = setTheme(root.dataset.theme !== 'dark')
  try { localStorage.setItem('theme', theme) } catch {}
})
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    root.dataset.page = 'entering'
    try { setTheme(localStorage.getItem('theme') === 'dark') } catch {}
  }
})

const subscribe = document.querySelector<HTMLDialogElement>('#subscribe')!
document.querySelectorAll('[data-rss]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault()
    subscribe.showModal()
  })
})

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('[data-close]')?.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
})

const toast = document.querySelector<HTMLElement>('.toast')!
let toastTimer: number
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    const text = button.dataset.copy!
    const label = button.dataset.copyLabel
    try {
      await navigator.clipboard.writeText(text)
      if (subscribe.open) subscribe.close()
      toast.textContent = (label ?? (button.closest('dialog') ? '订阅地址' : '主页链接')) + '已复制'
      clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => { toast.textContent = '' }, 2200)
    } catch {
      const manual = document.querySelector<HTMLDialogElement>('#copy-details')
      if (subscribe.open) subscribe.querySelector('input')?.select()
      else if (manual && label) {
        const field = manual.querySelector('textarea')!
        field.value = text
        manual.showModal()
        field.focus()
        field.select()
      } else window.prompt('请复制主页链接', text)
    }
  })
})

const prose = document.querySelector<HTMLElement>('article .prose')
if (prose) {
  for (const heading of prose.querySelectorAll<HTMLElement>('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]')) {
    if (heading.closest('.footnotes')) continue
    const anchor = document.createElement('a')
    anchor.className = 'heading-anchor'
    anchor.href = '#' + encodeURIComponent(heading.id)
    anchor.setAttribute('aria-label', '定位到' + heading.textContent)
    anchor.textContent = '#'
    heading.append(anchor)
  }
  const toc = document.querySelector<HTMLDetailsElement>('.toc details')
  if (toc) {
    const wide = matchMedia('(min-width: 1220px)')
    toc.open = wide.matches
    wide.addEventListener('change', () => { toc.open = wide.matches })
    const items = [...toc.querySelectorAll('a')].map(a => ({ a, heading: document.getElementById(decodeURIComponent(a.hash.slice(1)))! }))
    let current: HTMLAnchorElement | undefined
    function highlight() {
      const active = items.findLast(item => item.heading?.getBoundingClientRect().top <= 90)?.a ?? items[0].a
      if (current === active) return
      current?.removeAttribute('aria-current')
      current = active
      active.setAttribute('aria-current', 'location')
      if (toc?.open && wide.matches) toc.scrollTop = Math.max(0, active.offsetTop - toc.clientHeight / 2)
    }
    window.addEventListener('scroll', highlight, { passive: true })
    highlight()
  }

  const languages: Record<string, string> = {
    text: '纯文本', ts: 'TypeScript', js: 'JavaScript', py: 'Python', python: 'Python', html: 'HTML',
    css: 'CSS', md: 'Markdown', json: 'JSON', yaml: 'YAML', bash: 'Bash', sh: 'Shell', go: 'Go', rust: 'Rust',
  }
  for (const pre of prose.querySelectorAll<HTMLPreElement>('pre.astro-code')) {
    const code = pre.querySelector('code')!
    const lang = pre.dataset.language || 'text'
    const frame = document.createElement('div')
    frame.className = 'code-frame'
    frame.dataset.lang = lang
    const toolbar = document.createElement('div')
    toolbar.className = 'code-toolbar'
    const label = document.createElement('span')
    label.textContent = languages[lang] ?? lang
    toolbar.append(label)
    if (pre.dataset.title) {
      const filename = document.createElement('strong')
      filename.textContent = pre.dataset.title
      toolbar.append(filename)
    }
    const lines = code.querySelectorAll('.line').length
    if (lines > 1 && !['md','text','plaintext'].includes(lang)) pre.classList.add('numbered')
    if (lines > 1) {
      const fold = document.createElement('button')
      const toggle = (open: boolean) => {
        pre.hidden = !open
        fold.textContent = open ? '折叠' : '展开 ' + lines + ' 行'
        fold.setAttribute('aria-expanded', String(open))
      }
      toggle(!pre.dataset.collapse)
      fold.onclick = () => toggle(pre.hidden)
      toolbar.append(fold)
    }
    const copy = document.createElement('button')
    copy.textContent = '复制'
    let reset: number
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent ?? '')
        copy.textContent = '已复制'
        clearTimeout(reset)
        reset = window.setTimeout(() => { copy.textContent = '复制' }, 1800)
      } catch {
        window.prompt('复制代码', code.textContent ?? '')
      }
    }
    toolbar.append(copy)
    pre.replaceWith(frame)
    frame.append(toolbar, pre)
  }
}
