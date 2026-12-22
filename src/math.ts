/** 按岛屿地点组织的四年级数学题。每次出题仅依赖地点、题型和种子。 */
export const ids = ['station', 'power', 'mill', 'shop', 'cake', 'build', 'dock', 'star'] as const
export type Place = typeof ids[number]
export type Visual = {
  type: Place | 'sprint'
  values: number[]
  labels: string[]
  formula?: string
}
export type Question = {
  place: Place
  kind: number
  skill: string
  text: string
  unit: string
  answer: string
  choices: string[]
  hint: string
  explanation: string
  visual: Visual
}

type Random = (low: number, high: number) => number
type Draft = Omit<Question, 'place' | 'kind' | 'choices' | 'answer' | 'visual'> & {
  correct: number
  distractors: number[]
  values: number[]
  labels?: string[]
  formula?: string
}
type Template = (random: Random) => Draft

// Mulberry32。保存题目种子，可以在中途退出后重建同一题和同一组选项。
function seeded(seed: number): Random {
  let state = seed >>> 0
  return (lo, hi) => {
    state = (state + 0x6D2B79F5) >>> 0
    let x = Math.imul(state ^ (state >>> 15), state | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    const fraction = ((x ^ (x >>> 14)) >>> 0) / 4294967296
    return lo + Math.floor(fraction * (hi - lo + 1))
  }
}

function shuffled<T>(items: T[], random: Random): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = random(0, i)
    const temp = copy[i]
    copy[i] = copy[j]
    copy[j] = temp
  }
  return copy
}

const clock = (minutes: number) => [Math.floor(minutes / 60), minutes % 60]
  .map(x => String(x).padStart(2, '0')).join(':')
// 货币题内部以整数分计算，只在展示时转成元。
const yuan = (cents: number) => (cents / 100).toFixed(2)

const station: Template[] = [
  r => {
    const h = r(7, 17), m = r(6, 11) * 5, n = r(1, 5) * 5
    const start = 60 * h + m, end = 60 * (h + 1) + n
    return {
      skill: '经过时间', text: `小火车 ${clock(start)} 出发，${clock(end)} 到达海边。路上用了多少分钟？`,
      unit: '分钟', correct: end - start, distractors: [100 - m + n, 60 - m, m + n, 60 - n],
      values: [start, end], labels: [clock(start), clock(end)],
      hint: '先算离下一个整点还差几分钟，再加上整点后经过的分钟数。',
      explanation: `到 ${h + 1} 点还有 ${60 - m} 分钟，再过 ${n} 分钟到站，共 ${60 - m} + ${n} = ${end - start} 分钟。`
    }
  },
  r => {
    const speed = r(32, 85), hours = r(2, 7), distance = speed * hours
    return {
      skill: '行程求路程', text: `环岛列车每小时行 ${speed} 千米，行驶 ${hours} 小时，一共走了多少千米？`,
      unit: '千米', correct: distance, distractors: [distance - speed, distance + speed, speed + hours],
      values: [speed, hours], labels: [`${speed} 千米/时`, `${hours} 小时`],
      hint: '每小时行驶的路程相同，路程等于速度乘时间。',
      explanation: `${hours} 小时就是 ${hours} 个 ${speed} 千米，${speed} × ${hours} = ${distance} 千米。`
    }
  },
  r => {
    const speed = r(24, 76), hours = r(3, 9), distance = speed * hours
    return {
      skill: '行程求时间', text: `到灯塔全程 ${distance} 千米，快车每小时行 ${speed} 千米。中途不停，几小时能到？`,
      unit: '小时', correct: hours, distractors: [hours - 1, hours + 2, hours - 2],
      values: [distance, speed], labels: [`${distance} 千米`, `${speed} 千米/时`],
      hint: '看总路程里有几个每小时走的路程。',
      explanation: `用路程除以速度，${distance} ÷ ${speed} = ${hours} 小时。`
    }
  }
]

const power: Template[] = [
  r => {
    const a = r(16, 79), b = r(3, 9), c = r(4, 9), total = a + b * c
    return {
      skill: '混合运算', text: `灯塔已有 ${a} 格电，${b} 台风机又各送来 ${c} 格。现在共有多少格电？`,
      unit: '格', correct: total, distractors: [(a + b) * c, a + b + c, total - c],
      values: [a, b, c], formula: `${a} + ${b} × ${c}`,
      hint: '先用乘法算出所有风机送来的电量，再加上原来的电量。',
      explanation: `先算 ${b} × ${c} = ${b * c} 格，再算 ${a} + ${b * c} = ${total} 格。`
    }
  },
  r => {
    const a = r(12, 48), b = 100 - a, c = r(3, 9)
    return {
      skill: '乘法分配律', text: `东区装了 ${a} 组灯，西区装了 ${b} 组灯。每组都有 ${c} 盏，共装了几盏灯？`,
      unit: '盏', correct: (a + b) * c, distractors: [a + b * c, a * c + b, 90 * c],
      values: [a, c, b], formula: `${a} × ${c} + ${b} × ${c}`,
      hint: '每组盏数相同，先把东西两区的组数凑成整百。',
      explanation: `合起来算更快，(${a} + ${b}) × ${c} = 100 × ${c} = ${100 * c} 盏。`
    }
  },
  r => {
    const a = r(0, 1) ? 25 : 125, b = r(3, 9), c = a === 25 ? 4 : 8
    const total = a * b * c
    return {
      skill: '乘法交换与结合', text: `电站每排铺 ${a} 块太阳能板，每区有 ${b} 排。${c} 个区共铺多少块？`,
      unit: '块', correct: total, distractors: [total / 10, total - a * c, a * (b + c)],
      values: [a, b, c], formula: `${a} × ${b} × ${c}`,
      hint: '连乘时可以换顺序。找两个乘起来正好是整百或整千的数。',
      explanation: `先算首尾两个数，${a} × ${c} = ${a * c}，再算 ${a * c} × ${b} = ${total} 块。`
    }
  }
]

const mill: Template[] = [
  r => {
    const a = r(112, 397), tens = r(1, 3) * 10, ones = r(2, 9), b = tens + ones
    return {
      skill: '三位数乘两位数', text: `风车每天磨出 ${a} 千克面粉，连续工作 ${b} 天，能磨出多少千克？`,
      unit: '千克', correct: a * b, distractors: [a * tens + ones, a * (ones + tens / 10), a * b - 100],
      values: [a, b], formula: `${a} × ${b}`,
      hint: `把 ${b} 拆成 ${tens} 和 ${ones}，分别乘 ${a}，再把两个积相加。`,
      explanation: `${a} × ${tens} = ${a * tens}，${a} × ${ones} = ${a * ones}。两部分相加得 ${a * b} 千克。`
    }
  },
  r => {
    const size = r(12, 45), count = r(10, 22), total = size * count
    return {
      skill: '除数是两位数', text: `把 ${total} 千克大米平均分给 ${size} 家店，每家能分到多少千克？`,
      unit: '千克', correct: count, distractors: [count - 2, count + 1, count + 10],
      values: [total, size], formula: `${total} ÷ ${size}`,
      hint: `先给每家分 10 千克，还剩多少？再把剩余的大米平均分。`,
      explanation: `${total} ÷ ${size} = ${count} 千克。用乘法验算，${count} × ${size} = ${total} 千克。`
    }
  },
  r => {
    const a = r(11, 48), b = r(2, 9), total = a * b * 100
    return {
      skill: '因数末尾有零的乘法', text: `每车能装 ${a * 10} 袋小麦，${b * 10} 辆这样的车能装多少袋？`,
      unit: '袋', correct: total, distractors: [total / 10, total * 10, total - 100],
      values: [a * 10, b * 10], formula: `${a * 10} × ${b * 10}`,
      hint: '把两个因数末尾的零各去掉一个，算完再把积扩大到原来的 100 倍。',
      explanation: `先算 ${a} × ${b} = ${a * b}，再算 ${a * b} × 100 = ${total} 袋。`
    }
  }
]

const shop: Template[] = [
  r => {
    const a = r(301, 985), b = r(146, 679), total = a + b
    return {
      skill: '小数加法', text: `一袋苹果 ${yuan(a)} 元，一袋梨 ${yuan(b)} 元。各买一袋共付多少元？`,
      unit: '元', correct: total, distractors: [total - 10, total - 100, total + 10],
      values: [a / 100, b / 100], labels: [`${yuan(a)} 元`, `${yuan(b)} 元`],
      hint: '将小数点对齐。从分开始加，满 10 分进 1 角。',
      explanation: `${a} + ${b} = ${total} 分，换成元就是 ${yuan(total)} 元。`
    }
  },
  r => {
    const pay = 2000, price = r(12, 47) * 10, count = r(2, 4), change = pay - price * count
    return {
      skill: '购物找零', text: `橙子每个 ${yuan(price)} 元，买 ${count} 个，付 20 元。该找回多少元？`,
      unit: '元', correct: change, distractors: [pay - price, change + 100, price * count],
      values: [20, price / 100, count], labels: ['20 元', `${yuan(price)} 元`, `${count} 个`],
      hint: '先用加法合计每个橙子的钱，再用付出的钱减去总价。',
      explanation: `${count} 个橙子共 ${price * count / 10} 角，200 − ${price * count / 10} = ${change / 10} 角，找回 ${yuan(change)} 元。`
    }
  },
  r => {
    const whole = r(3, 15) * 100, jiao = r(2, 8) * 10
    const best = whole + jiao + r(1, 4)
    const prices = shuffled([best, whole + jiao + r(5, 9), whole + jiao + 10], r)
    const labels = prices.map(x => `${yuan(x)} 元`)
    return {
      skill: '小数大小比较', text: `三家店同样一盒葡萄分别卖 ${labels.join('、')}。最便宜的一盒要多少元？`,
      unit: '元', correct: best, distractors: [...prices, whole + jiao],
      values: prices.map(n => n / 100), labels,
      hint: '先看元，再比角。元和角都相同，就比较分。',
      explanation: `按价格从低到高排，${[...prices].sort((a, b) => a - b).map(yuan).join(' ＜ ')}，最低是 ${yuan(best)} 元。`
    }
  }
]

const cake: Template[] = [
  r => {
    const kg = r(1, 9), g = r(2, 89) * 10
    return {
      skill: '千克和克', text: `烤蛋糕要用 ${kg} 千克 ${g} 克面粉。把秤调到“克”，应称多少克？`,
      unit: '克', correct: kg * 1000 + g, distractors: [kg * 100 + g, kg * 1000 + g / 10, kg * 1000 - g],
      values: [kg, g], labels: [`${kg} 千克`, `${g} 克`],
      hint: '1 千克等于 1000 克，先将千克换成克。',
      explanation: `${kg} 千克是 ${kg * 1000} 克，${kg * 1000} + ${g} = ${kg * 1000 + g} 克。`
    }
  },
  r => {
    const g = r(3, 15) * 5, packs = r(4, 12), total = g * packs
    return {
      skill: '按质量分装', text: `${total} 克饼干，每袋装 ${g} 克，正好能装满几袋？`,
      unit: '袋', correct: packs, distractors: [packs + 2, packs - 1, packs + 1],
      values: [total, g], labels: [`${total} 克`, `${g} 克/袋`],
      hint: '用总质量除以每袋的质量，得到需要的袋数。',
      explanation: `${total} ÷ ${g} = ${packs} 袋。每袋 ${g} 克，合起来正好 ${total} 克。`
    }
  },
  r => {
    const m = r(1, 8), cm = r(1, 89)
    return {
      skill: '米和厘米', text: `装饰蛋糕盒的彩带长 ${m} 米 ${cm} 厘米。这条彩带一共长多少厘米？`,
      unit: '厘米', correct: m * 100 + cm, distractors: [m * 10 + cm, m * 1000 + cm, m * 100 - cm],
      values: [m, cm], labels: [`${m} 米`, `${cm} 厘米`],
      hint: '1 米等于 100 厘米，换成同一单位后再相加。',
      explanation: `${m} 米是 ${m * 100} 厘米，再加 ${cm} 厘米，一共 ${m * 100 + cm} 厘米。`
    }
  }
]

function rectangle(area: boolean): Template {
  return r => {
    const a = r(10, 17), b = r(5, 9)
    const values = [a, b], labels = [`${a} 米`, `${b} 米`]
    return area ? {
      skill: '长方形面积', text: `木屋地板长 ${a} 米，宽 ${b} 米。铺满这块长方形地面需多少平方米木板？`,
      unit: '平方米', correct: a * b, distractors: [2 * (a + b), a + b, a * (b - 1)], values, labels,
      hint: '把地面看成许多 1 平方米的方格。数一数有几排，每排有几格。',
      explanation: `面积等于长乘宽，${a} × ${b} = ${a * b} 平方米。`
    } : {
      skill: '长方形周长', text: `给长 ${a} 米、宽 ${b} 米的长方形花圃围一圈篱笆，不留缺口。需要多少米？`,
      unit: '米', correct: (a + b) * 2, distractors: [a * b, a + b, a * 2 + b], values, labels,
      hint: '长方形有两条长、两条宽，围一圈要把四条边都加上。',
      explanation: `两长加两宽，(${a} + ${b}) × 2 = ${(a + b) * 2} 米。`
    }
  }
}

const build: Template[] = [
  rectangle(false),
  r => {
    const a = r(7, 15) * 5, b = r(8, 15) * 5, c = 180 - a - b
    return {
      skill: '三角形内角和', text: `三角形屋架的两个内角分别是 ${a}° 和 ${b}°，第三个内角是多少度？`,
      unit: '°', correct: c, distractors: [a + b, 180 - a, c + 10, c - 5],
      values: [a, b], labels: [`${a}°`, `${b}°`],
      hint: '三角形的三个内角合起来是 180°，从中减去两个已知角。',
      explanation: `180° − ${a}° − ${b}° = ${c}°。三个角相加正好是 180°。`
    }
  },
  rectangle(true)
]

function packing(kind: number): Template {
  return r => {
    // 保证有余数，使进一、去尾和求余数三种问题的区别在图上可见。
    const size = r(4, 8), full = r(3, 7), extra = r(1, size - 1), total = size * full + extra
    const intro = `码头有 ${total} 节电池，`
    const divide = `${total} ÷ ${size} = ${full}（箱）……${extra}（节）。`
    return {
      skill: ['进一法装箱', '整箱发货', '有余数的除法'][kind],
      text: intro + [
        `每箱最多装 ${size} 节。要全部运走，至少要几箱？`,
        `每箱装 ${size} 节，只发满箱。最多能发几箱？`,
        `每箱装 ${size} 节，装完所有能装满的箱子后，还剩几节？`
      ][kind],
      unit: kind === 2 ? '节' : '箱', correct: [full + 1, full, extra][kind],
      distractors: kind === 2 ? [extra - 1, extra + 1, full, size, 0] : [full, full + 1, full - 1, full + 2],
      values: [total, size], labels: [`${total} 节`, `${size} 节/箱`],
      hint: [
        '先算能装满几箱。剩下的电池也要运走，别把它们留在码头。',
        '只发满箱，最后不够装一箱的电池要留在码头。',
        '算出满箱能装走多少节，再用总数减去它。剩下的数一定小于每箱容量。'
      ][kind],
      explanation: divide + [
        `余下 ${extra} 节还要一箱，至少要 ${full + 1} 箱。`,
        `余下 ${extra} 节不够装满一箱，只能发 ${full} 箱。`,
        `余数就是还剩的 ${extra} 节。`
      ][kind]
    }
  }
}

const star: Template[] = [
  r => {
    const low = r(5, 14), high = r(24, 35), mid = r(low + 1, high - 1)
    const values = shuffled([low, mid, high], r)
    return {
      skill: '条形统计图', text: `三晚分别记录了 ${values.join('、')} 颗流星。最多的一晚比最少的一晚多几颗？`,
      unit: '颗', correct: high - low, distractors: [high - mid, mid - low, high, high + low],
      values, labels: ['周一', '周二', '周三'],
      hint: '找到最高和最低的两根柱，用较大的数减去较小的数。',
      explanation: `最多 ${high} 颗，最少 ${low} 颗，${high} − ${low} = ${high - low} 颗。`
    }
  },
  r => {
    const mean = r(12, 28), a = r(2, 7), b = r(2, 7)
    const values = shuffled([mean - a, mean + b, mean + a - b], r)
    return {
      skill: '平均数', text: `三晚分别看到 ${values.join('、')} 颗流星。平均每晚看到几颗？`,
      unit: '颗', correct: mean, distractors: [...values, mean + 1, mean - 1],
      values, labels: ['周一', '周二', '周三'],
      hint: '先算三晚一共看到多少颗，再把总数平均分成三份。',
      explanation: `一共 ${values.join(' + ')} = ${mean * 3} 颗，平均每晚 ${mean * 3} ÷ 3 = ${mean} 颗。`
    }
  },
  r => {
    const w = r(12, 95), n = r(1, 999), total = w * 10000 + n
    return {
      skill: '大数的组成', text: `星图收录的星星数量由 ${w} 个万和 ${n} 个一组成。星图里共有多少颗星？`,
      unit: '颗', correct: total, distractors: [w * 1000 + n, w * 10000 + 10 * n, total + 1000],
      values: [w, n], labels: [`${w} 个万`, `${n} 个一`],
      hint: '从右往左每四位一级。万级写好后，个级要留足四位，不够的用 0 补。',
      explanation: `${w} 个万是 ${w * 10000}，个级写成 ${String(n).padStart(4, '0')}，合在一起就是 ${total}。`
    }
  }
]

const templates: Record<Place, Template[]> = {
  station, power, mill, shop, cake, build, dock: [packing(0), packing(1), packing(2)], star
}

function finish(place: Place, kind: number, d: Draft, r: Random): Question {
  const { correct, distractors, values, labels = [], formula, ...fields } = d
  const pool = new Set([correct])
  for (const candidate of distractors) {
    if (pool.size === 4) break
    if (candidate >= 0) pool.add(candidate)
  }
  for (let diff = 1; pool.size < 4; diff++) pool.add(correct + diff)
  const format = place === 'shop' ? yuan : String
  return {
    place, kind, ...fields, answer: format(correct), choices: shuffled([...pool].map(format), r),
    visual: { type: kind === 3 ? 'sprint' : place, values, labels, ...(formula ? { formula } : {}) }
  }
}

export function makeQuestion(place: Place, kind: number, seed: number): Question {
  const template = templates[place]?.[kind]
  if (!template) throw new RangeError('未知数学题型')
  const r = seeded(seed + 1009 * ids.indexOf(place) + 37 * kind)
  return finish(place, kind, template(r), r)
}

export function sprint(seed: number): Question {
  const r = seeded(seed)
  const op = r(0, 3)
  const a = op < 2 ? r(10, 60) : r(2, 9), b = op < 2 ? r(3, 29) : r(2, 9)
  const left = [a, a + b, a, a * b][op], correct = [a + b, a, a * b, a][op]
  const formula = `${left} ${['+', '−', '×', '÷'][op]} ${b}`
  return finish('power', 3, {
    skill: '口算护盾', text: `算出 ${formula} 的结果，开启护盾！`, unit: '', correct,
    distractors: [correct + 1, correct - 1, op < 2 ? correct + 10 : correct + 2],
    values: [left, b], formula,
    hint: ['把第二个数拆成整十数和个位数再相加。', '用你选的数加上减去的数，看能不能回到原数。', '想一想这两个数的乘法口诀。', '想一想，几乘除数等于被除数？'][op],
    explanation: `${formula} = ${correct}，护盾开启！`
  }, r)
}

export function feedback(q: Question, choice: string): string {
  if (choice === q.answer) return q.explanation
  const n = Number(choice)
  const [a, b] = q.visual.values
  if (q.place === 'dock') {
    if (q.kind === 2) return n >= b ? '余数不能装满一箱。再看看每箱能装几节。' : '去掉你算的余数后，剩下的电池能刚好装满每个箱子吗？'
    const gap = a - n * b
    if (q.kind === 0) return gap > 0 ? `${n} 箱装完，码头还剩 ${gap} 节没运走。` : '有箱子是空的，试试再少带一箱。'
    return gap < 0 ? `装满 ${n} 箱还差 ${-gap} 节，能发的箱数要少一点。` : `还有 ${gap} 节没装，够再装一箱吗？`
  }
  if (q.place === 'build' && q.kind !== 1 && n === (q.kind === 0 ? a * b : (a + b) * 2)) {
    return q.kind === 0 ? '你算出了面积，篱笆只围在四条边上。' : '你算出了周长，铺地板要看里面能放几排方格。'
  }
  if (q.place === 'station') {
    if (q.kind === 0 && n === b - a + 40) return '钟表里 1 小时是 60 分钟，跨整点时要按 60 进位。'
    if (q.kind === 2) return `按这个时间，快车能开 ${b * n} 千米。和实际路程比一比。`
  }
  if (q.place === 'power' && q.kind === 0 && n === (a + b) * q.visual.values[2]) return '先加后乘会把灯塔原来的电量也重复计算，先看看风机送了多少电。'
  if (q.place === 'mill' && q.kind === 1) return `每家分 ${n} 千克，${b} 家店就要 ${n * b} 千克。和总量一样吗？`
  if (q.place === 'cake' && q.kind === 1) return `${n} 袋一共能装 ${n * b} 克饼干。再和总质量比一比。`
  if (q.place === 'star' && q.kind === 1) return `平均每晚 ${n} 颗，三晚就该有 ${3 * n} 颗。图上的总数是多少？`
  if (q.place === 'shop' && q.kind === 1 && Math.round(n * 100) === Math.round((a - b) * 100)) return '这只扣了一个橙子的钱，别漏掉其余的橙子。'
  return q.hint
}
