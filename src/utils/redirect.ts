import { destination } from './external-links'

const main = document.querySelector('main')!
const brand = document.querySelector<HTMLAnchorElement>('.brand')!
const home = new URL(location.protocol === 'file:' ? 'index.html' : './', brand.href).href
brand.href = home
main.querySelector('a')!.href = home

const panel = main.querySelector<HTMLElement>('.destination')!
const address = panel.querySelector('p')!
const copy = panel.querySelector<HTMLButtonElement>('#copy')
const status = main.querySelector<HTMLElement>('[role=status]')!
const timer = main.querySelector<HTMLElement>('.timer')!
const progress = timer.querySelector('progress')!
const pause = timer.querySelector('button')!
const allowed = new Set<string>(JSON.parse(main.dataset.allowed ?? '[]'))
let tick: number | undefined
let feedback: number | undefined

function display() {
  clearInterval(tick)
  clearTimeout(feedback)
  timer.hidden = true
  status.textContent = ''
  copy?.classList.remove('copied')
  const url = destination(location.hash, main.dataset.site!, location.href)
  main.querySelector('h1')!.textContent = url ? '即将离开本站，前往外部网站' : '链接无效或不受支持'
  main.querySelector<HTMLElement>('.error')!.hidden = !!url
  panel.hidden = main.querySelector<HTMLElement>('.notice')!.hidden =
    main.querySelector<HTMLElement>('.actions')!.hidden = !url
  if (!url) return

  panel.querySelector('strong')!.textContent = url.host
  address.textContent = url.href
  address.scrollTop = 0
  const visit = () => location.replace(url.href)
  main.querySelector<HTMLButtonElement>('#continue')!.onclick = visit

  let paused = false
  let seconds = Number(main.dataset.countdown)
  function update() {
    progress.value = seconds
    timer.querySelector('span')!.textContent = paused ? '已暂停' : seconds + ' 秒后自动跳转'
    pause.textContent = paused ? '继续倒计时' : '暂停'
  }
  if (allowed.has(url.href) && Number.isSafeInteger(seconds) && seconds > 0) {
    timer.hidden = false
    progress.max = seconds
    update()
    pause.onclick = () => {
      paused = !paused
      update()
    }
    tick = window.setInterval(() => {
      if (paused || document.hidden) return
      seconds--
      update()
      if (!seconds) {
        clearInterval(tick)
        visit()
      }
    }, 1000)
  }
  if (copy) copy.onclick = async () => {
    if (!timer.hidden && !paused) pause.click()
    try {
      await navigator.clipboard.writeText(url.href)
      copy.classList.add('copied')
      status.textContent = '网址已复制'
    } catch {
      window.getSelection()?.selectAllChildren(address)
      status.textContent = '请手动复制选中的网址'
    }
    clearTimeout(feedback)
    feedback = window.setTimeout(() => {
      copy.classList.remove('copied')
      status.textContent = ''
    }, 2400)
  }
}

main.querySelector<HTMLButtonElement>('#cancel')!.onclick = () => {
  clearInterval(tick)
  if (main.dataset.newTab === 'false' && history.length > 1) return history.back()
  window.close()
  // Browsers may refuse to close a tab the user opened manually.
  window.setTimeout(() => location.replace(home), 150)
}
window.addEventListener('hashchange', display)
display()
