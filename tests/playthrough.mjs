// Run against the local dev server or the production preview, in fresh Chromium contexts.
// node tests/playthrough.mjs http://127.0.0.1:5182/
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { ids, makeQuestion } from '../src/math.ts'
import { key } from '../src/progress.ts'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:5182/')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use a local server')
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined
})

async function save(page) {
  const data = await page.evaluate(k => localStorage.getItem(k), key)
  assert.ok(data, 'Progress is missing from localStorage')
  return JSON.parse(data)
}

async function checkArt(page, label) {
  const graphic = page.locator('svg.math-art:visible')
  await graphic.waitFor()
  const errors = await graphic.evaluate(svg => {
    const errors = []
    const bounds = svg.getBoundingClientRect()
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > width + 1) errors.push('page wider than viewport')
    if (bounds.width < 1 || bounds.height < 1 || bounds.left < -1 || bounds.right > width + 1) {
      errors.push('graphic outside viewport')
    }
    // Oversized motion effects need not fit, but every label must be legible.
    for (const text of svg.querySelectorAll('text')) {
      const b = text.getBoundingClientRect()
      if (b.width && (b.left < bounds.left - 2 || b.right > bounds.right + 2 ||
        b.top < bounds.top - 2 || b.bottom > bounds.bottom + 2)) {
        errors.push('clipped label ' + text.textContent)
      }
    }
    for (const el of document.querySelectorAll('[data-choice]')) {
      const b = el.getBoundingClientRect()
      if (b.width && (b.left < -1 || b.right > width + 1 || el.scrollWidth > el.clientWidth + 2)) {
        errors.push('choice too wide ' + el.textContent)
      }
    }
    return errors
  })
  assert.deepEqual(errors, [], label + ' layout: ' + errors.join(', '))
}

async function run(width, height, touch = false) {
  const name = width + '×' + height
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'zh-CN',
    reducedMotion: 'reduce', serviceWorkers: 'block'
  })
  const page = await context.newPage()
  const errors = []
  page.setDefaultTimeout(15_000)
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', res => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url())
  })
  await context.route('**/*', route => {
    const dest = new URL(route.request().url())
    return dest.origin === url.origin || ['blob:', 'data:'].includes(dest.protocol)
      ? route.continue() : route.abort()
  })
  const click = selector => touch ? page.locator(selector).tap() : page.locator(selector).click()
  let checkpoint = 'start'

  async function solve(place, seen, review = false) {
    // Exclude the preceding task until Vue has updated the question and all choices.
    const exclusions = [...seen].map(k => ':not([data-kind="' + k + '"])').join('')
    const panel = page.locator(`[data-question][data-location="${place}"]${exclusions}:visible`)
    await panel.waitFor()
    const { question, kind } = await panel.evaluate(el => ({ ...el.dataset }))
    assert.match(question, /^\d+$/)
    assert.match(kind, place === 'power' ? /^[456]$/ : /^[012]$/)
    seen.add(Number(kind))
    const q = makeQuestion(place, Number(kind), Number(question))
    checkpoint = `${place}/${kind} seed=${question}`
    const choices = await page.locator('[data-choice]:visible').evaluateAll(els => els.map(el => el.dataset.choice))
    assert.deepEqual(choices.sort(), [...q.choices].sort(), 'Visual choices differ from generated question')
    await checkArt(page, checkpoint)
    if (!review && place === 'shop' && kind === '0') {
      const wrong = q.choices.find(c => c !== q.answer)
      await click(`[data-choice="${wrong}"]`)
      assert.ok(!await page.locator('[data-next]').isEnabled({ timeout: 500 }).catch(() => false),
        'The wrong answer should not advance the task')
    }
    await click(`[data-choice="${q.answer}"]`)
    await page.locator('[data-next]').waitFor()
    await checkArt(page, checkpoint + ' result')
    await click('[data-next]')
    return q
  }

  try {
    await page.goto(url.href)
    await page.locator('[data-place="shop"]').waitFor()
    const route = touch ? ['power'] : ['shop', ...ids.filter(id => id !== 'shop')]
    for (const place of route) {
      checkpoint = 'travel to ' + place
      await click(`[data-place="${place}"]`)
      const seen = new Set()
      for (let i = 0; i < 3; i++) await solve(place, seen)
      assert.equal(seen.size, 3)
      await click('[data-return]')
      console.log('PASS', name, place)
    }
    await page.reload()
    await page.locator('[data-place="power"]:enabled').waitFor()
    const s = await save(page)
    assert.deepEqual([...s.badges].sort(), [...route].sort())
    assert.equal(s.count, 3 * route.length)
    assert.equal(s.records.length, s.count)
    assert.equal(s.cleared, route.length)
    assert.equal(s.correct, s.count - (touch ? 0 : 1))
    assert.equal(s.mistakes.length, touch ? 0 : 1)
    assert.ok(s.coins > 0 && s.xp > 0)
    if (!touch) {
      checkpoint = 'review'
      const [mistake] = s.mistakes
      assert.equal(mistake.place, 'shop')
      assert.equal(mistake.kind, 0)
      assert.notEqual(mistake.first, mistake.answer)
      const attempt = s.records.find(a => a.place === 'shop' && a.kind === 0)
      assert.equal(attempt.tries, 2)
      assert.equal(attempt.ok, false)
      await click('[data-reviews]')
      await click('[data-retry]')
      const q = await solve('shop', new Set(), true)
      assert.equal(q.kind, mistake.kind)
      assert.notEqual(q.text, mistake.text)
      assert.notEqual(q.answer, mistake.answer)
      await page.locator('[data-question]').waitFor({ state: 'hidden' })
      await click('[data-close]')
      const reviewed = await save(page)
      assert.deepEqual(reviewed.mistakes, [])
      assert.deepEqual(reviewed.badges, s.badges)
      assert.equal(reviewed.correct, 24)
      assert.equal(reviewed.count, 25)
      assert.equal(reviewed.records[0].review, true)
    }
    assert.deepEqual(errors, [])
    console.log('PASS', name, 'layout, save and reload' + (touch ? '' : ', correction and review'))
  } catch (cause) {
    console.error('FAIL', name, checkpoint, ...errors)
    console.error((await page.locator('body').innerText().catch(() => '')).slice(-700))
    throw cause
  } finally {
    await context.close()
  }
}

try {
  await run(1440, 900)
  await run(390, 844, true)
  await run(844, 390, true)
} finally {
  await browser.close()
}
