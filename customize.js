const find = selector => document.querySelector(selector)
const panel = find('dialog')
const postcard = find('.scene > img')
const scenes = [...panel.querySelectorAll('[data-choice]')]
const times = [...panel.querySelectorAll('[data-time]')]
const styles = [...panel.querySelectorAll('.styles:not([hidden]) [data-art]')]
// Painted bounds are measured separately for every illustration, in source pixels.
function bounds(width, left, right, top, equator, foot, pedestalBottom) {
  return {width, left, right, top, equator, foot, pedestalBottom}
}
const cards = {
  village: {image:'/village-card.jpg', night:bounds(627,24,594,255,562,792,1000), morning:bounds(627,22,596,254,567,792,1000)},
  snowman: {image:'/snowman-card.jpg', night:bounds(627,29,597,267,563,791,987), morning:bounds(627,26,599,267,564,795,994)},
  santa: {image:'/santa-card.jpg', night:bounds(627,18,602,253,548,792,1040), morning:bounds(627,16,602,247,545,790,1046)}
}
const carouselBounds = {
  night:bounds(899,70,824,425,798,1077,1348),
  morning:bounds(959,73,877,418,811,1106,1385)
}
// Shared destination coordinates match the original rendered Night Carousel.
const frame = {cx:447,cy:822,scale:377/397}
const destinationX = [0,70,824,899]
const destinationY = [0,425,822,1099,1370,1750]
const painting = find('.painting')
function renderCard() {
  if (style !== 'storybook' || !postcard.naturalWidth) return
  const {width,left,right,top,equator,foot,pedestalBottom} = (cards[scene] || carouselBounds)[theme]
  const sourceX = [0,left,right,width]
  const sourceY = [0,top,equator,foot,pedestalBottom,postcard.naturalHeight]
  const ctx = painting.getContext('2d')
  for (let row=0; row<sourceY.length-1; row++) {
    for (let col=0; col<sourceX.length-1; col++) {
      ctx.drawImage(postcard,
        sourceX[col],sourceY[row],sourceX[col+1]-sourceX[col],sourceY[row+1]-sourceY[row],
        destinationX[col],destinationY[row],destinationX[col+1]-destinationX[col],destinationY[row+1]-destinationY[row])
    }
  }
}
postcard.onload = renderCard
const artwork = {
  oil: {night:'/christmas.jpg', morning:'/morning.jpg', cx:444, cy:850, scale:1},
  storybook: {night:'/story-night.jpg', morning:'/day-carousel.jpg', ...frame}
}
let style = 'storybook'
export let art = artwork[style]
let scene = 'carousel'
let theme = 'night'

try {
  if (styles.length && localStorage.getItem('globe-art') === 'oil') style = 'oil'
  const previous = localStorage.getItem('globe-scene')
  const saved = previous === 'chalet' ? 'village' : previous
  if (scenes.some(b => b.dataset.choice === saved)) scene = saved
  if (localStorage.getItem('globe-time') === 'morning') theme = 'morning'
} catch { /* Preferences are optional in private browsing. */ }

const shared = new URLSearchParams(location.search)
const sharedScene = shared.get('scene')
const sharedTime = shared.get('time')
if (scenes.some(button => button.dataset.choice === sharedScene)) scene = sharedScene
if (times.some(button => button.dataset.time === sharedTime)) theme = sharedTime

function show() {
  document.body.dataset.theme = theme
  document.body.dataset.scene = scene
  const morning = theme === 'morning'
  const card = style === 'storybook' && cards[scene]
  art = artwork[style]
  postcard.classList.toggle('paired', Boolean(card))
  document.body.dataset.art = style
  const carousel = artwork[style][theme]
  const image = card ? (morning ? '/day-' + scene + '.jpg' : card.image) : carousel
  document.body.style.setProperty('--carousel','url(' + carousel + ')')
  document.body.style.setProperty('--postcard','url(' + image + ')')
  for (const b of styles) {
    const name = b.dataset.art
    b.setAttribute('aria-pressed',name === style)
    b.style.setProperty('--sample','url(' + artwork[name][theme] + ')')
  }
  if (postcard.getAttribute('src') !== image) postcard.src = image
  if (postcard.complete) renderCard()
  find('meta[name="theme-color"]').content = morning ? '#fbd7cf' : '#07134a'
  const subject = scene === 'santa' ? 'Santa Claus' : 'a ' + scene
  postcard.alt = 'Merry Christmas! A ' + theme + ' snow globe with ' + subject + ' inside.'
  for (const button of scenes) {
    const choice = button.dataset.choice
    button.setAttribute('aria-pressed', choice === scene)
    if (cards[choice]) {
      const preview = morning ? '/day-' + choice + '.jpg' : cards[choice].image
      button.style.setProperty('--preview', 'url(' + preview + ')')
    }
  }
  for (const b of times) b.setAttribute('aria-pressed', b.dataset.time === theme)
  try {
    localStorage.setItem('globe-scene',scene)
    localStorage.setItem('globe-time',theme)
    if (styles.length) localStorage.setItem('globe-art',style)
  } catch { /* Still allow live previews without storage. */ }
}
show()

find('#customize').onclick = () => panel.showModal()
find('#done').onclick = () => panel.close()
panel.onclick = e => {
  if (e.target !== panel) return
  const {top,left,right,bottom} = panel.getBoundingClientRect()
  if (e.clientY < top || e.clientY > bottom || e.clientX < left || e.clientX > right) panel.close()
}
for (const b of styles) b.onclick = () => {
  style = b.dataset.art
  show()
}
for (const b of times) b.onclick = () => {
  theme = b.dataset.time
  show()
}
for (const b of scenes) b.onclick = () => {
  scene = b.dataset.choice
  show()
}

const shareDialog = find('#share-link')
const shareStatus = find('#share-status')
let shareNoticeTimer
find('#share').onclick = async () => {
  const url = new URL(location.pathname,location.origin)
  url.searchParams.set('scene',scene)
  url.searchParams.set('time',theme)

  if (navigator.share) {
    try {
      await navigator.share({title:'Merry Christmas · Snow Globe',url:url.href})
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }

  try {
    await navigator.clipboard.writeText(url.href)
    shareStatus.textContent = 'Link copied'
    clearTimeout(shareNoticeTimer)
    shareNoticeTimer = setTimeout(() => { shareStatus.textContent = '' },2400)
  } catch {
    const link = find('#globe-link')
    link.value = url.href
    shareDialog.showModal()
    link.select()
  }
}
