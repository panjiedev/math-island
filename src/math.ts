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
  guide?: [string, string, string]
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
    const h = r(7, 15), m = r(6, 11) * 5, n = r(1, 5) * 5, stops = r(2, 5) * 5
    const start = 60 * h + m, end = 60 * (h + r(2, 4)) + n
    const elapsed = end - start
    return {
      skill: '实际行驶时间', text: `列车 ${clock(start)} 出发，${clock(end)} 到站，中途共停了 ${stops} 分钟。实际行驶了几分钟？`,
      unit: '分钟', correct: elapsed - stops, distractors: [elapsed, elapsed + stops, elapsed - stops - 60, elapsed - stops + 40],
      values: [start, end, stops], labels: [clock(start), clock(end), `中停 ${stops} 分钟`],
      hint: '把时刻都换成从零点起的分钟数，相减后再扣除停车时间。',
      explanation: `从出发到到站共 ${Math.floor(elapsed/60)} 小时 ${elapsed%60} 分，合 ${elapsed} 分钟。行驶了 ${elapsed} − ${stops} = ${elapsed - stops} 分钟。`
    }
  },
  r => {
    const v = r(62, 97), first = r(2, 4), change = r(8, 22), last = r(2, 5)
    const d = v * first + (v - change) * last
    return {
      skill: '分段求路程', text: `列车以每小时 ${v} 千米行驶 ${first} 小时，再减速到每小时 ${v-change} 千米行驶 ${last} 小时。共行多少千米？`,
      unit: '千米', correct: d, distractors: [v * (first + last), (v - change) * (first + last), v * (first + last) - change],
      values: [v, first, v - change, last], labels: [`前 ${first} 小时 · ${v} 千米/时`, `后 ${last} 小时 · ${v-change} 千米/时`],
      hint: '每一段的路程都等于这段的速度乘时间。分别算完再合起来。',
      explanation: `前段 ${v} × ${first} = ${v * first} 千米，后段 ${v-change} × ${last} = ${(v-change)*last} 千米。两段共 ${d} 千米。`
    }
  },
  r => {
    const v = r(54, 79), t = r(2, 4), next = r(38, 52), hours = r(3, 9)
    const distance = v * t + hours * next
    return {
      skill: '剩余行程', text: `全程 ${distance} 千米，已按每小时 ${v} 千米行驶 ${t} 小时。余程每小时行 ${next} 千米，还要几小时？`,
      unit: '小时', correct: hours, distractors: [hours + t, hours + 1, hours - 1],
      values: [distance, v, t, next], labels: [`全程 ${distance} 千米`, `已行 ${t} 小时 · ${v} 千米/时`, `余程 ${next} 千米/时`],
      hint: '先用总路程减去已行路程，再用剩余路程除以新的速度。',
      explanation: `还剩 ${distance} − ${v} × ${t} = ${next * hours} 千米，还要 ${next * hours} ÷ ${next} = ${hours} 小时。`
    }
  }
]

// 保留灯塔原有的 0–2 号题，旧存档和错题本仍能按原来的种子重建。
const power: Template[] = [
  r => {
    const a = r(150, 420), b = r(12, 28), c = r(8, 17), total = a + b * c
    return {
      skill: '混合运算', text: `灯塔已有 ${a} 格电，${b} 台风机又各送来 ${c} 格。现在共有多少格电？`,
      unit: '格', correct: total, distractors: [(a + b) * c, total - 100, total - c],
      values: [a, b, c], formula: `${a} + ${b} × ${c}`,
      hint: '先用乘法算出所有风机送来的电量，再加上原来的电量。',
      explanation: `先算 ${b} × ${c} = ${b * c} 格，再算 ${a} + ${b * c} = ${total} 格。`
    }
  },
  r => {
    const a = r(12, 48), b = 100 - a, c = r(12, 47)
    return {
      skill: '乘法分配律', text: `东区装了 ${a} 组灯，西区装了 ${b} 组灯。每组都有 ${c} 盏，共装了几盏灯？`,
      unit: '盏', correct: (a + b) * c, distractors: [a + b * c, 100 * (c + 1), 90 * c],
      values: [a, c, b], formula: `${a} × ${c} + ${b} × ${c}`,
      hint: '每组盏数相同，先把东西两区的组数凑成整百。',
      explanation: `合起来算更快，(${a} + ${b}) × ${c} = 100 × ${c} = ${100 * c} 盏。`
    }
  },
  r => {
    const a = r(0, 1) ? 25 : 125, b = r(11, 25), c = a === 25 ? 4 : 8, spare = r(121, 395)
    const total = a * b * c
    return {
      skill: '乘法交换与结合', text: `每排 ${a} 块太阳能板，每区 ${b} 排，共 ${c} 区。其中 ${spare} 块检修，还能用多少块？`,
      unit: '块', correct: total - spare, distractors: [total, total + spare, total - spare - 100],
      values: [a, b, c, spare], formula: `${a} × ${b} × ${c} − ${spare}`,
      hint: '连乘时可以换顺序。先凑整百或整千，算出总数后再减去检修的数量。',
      explanation: `(${a} × ${c}) × ${b} = ${total} 块。扣除检修的板，还能用 ${total} − ${spare} = ${total - spare} 块。`
    }
  }
]

export const shortcutStart = 4 // 3 留给影怪口算
const shortcuts: Template[] = [
  r => {
    const pair = r(4,9)*100, a = r(111,pair-111), b = r(127,385), c = pair-a
    const formula = `${a} + ${b} + ${c}`, total = pair+b
    const guide: Draft['guide'] = [
      '三个加数里，哪两个数的个位加起来是 10 或 0？再看看十位，能不能凑成整百？',
      '用加法交换律换一换位置，再用结合律把好算的两个数放进括号。三个加数都要保留。',
      `先算首尾，${a} + ${c} = ${pair}。再加上中间的 ${b}，是多少？`
    ]
    return {
      skill:'加法凑整', text:`巧算 ${formula}，灯塔能收到多少格电？`, unit:'格',
      correct:total, distractors:[total-10,total+100,pair,total+10], values:[a,b,c], formula,
      labels:[`(${a} + ${c}) + ${b}`,`${pair} + ${b}`],
      guide, hint:guide[0], explanation:`交换、结合，把首尾凑成整百。(${a} + ${c}) + ${b} = ${pair} + ${b} = ${total} 格。`
    }
  },
  r => {
    const a = r(735,998), spent = r(3,6)*100, b = r(102,spent-103), c = spent-b
    const formula = `${a} − ${b} − ${c}`, total = a-spent
    const guide: Draft['guide'] = [
      `从 ${a} 格电里先后用掉两笔。能不能把两笔合在一起，只减一次？`,
      '连续减去两个数，等于减去它们的和。把两个减数放进括号，里面要用加号。',
      `两次共用掉 ${b} + ${c} = ${spent} 格。想想 ${a} 里面要去掉几个百？`
    ]
    return {
      skill:'连减巧算', text:`巧算 ${formula}，灯塔还剩多少格电？`, unit:'格',
      correct:total, distractors:[total+10,total+100,a-b+c,total-10], values:[a,b,c], formula,
      labels:[`${a} − (${b} + ${c})`,`${a} − ${spent}`],
      guide, hint:guide[0], explanation:`把两次用电合起来减。${a} − (${b} + ${c}) = ${a} − ${spent} = ${total} 格。`
    }
  },
  r => {
    const a = r(22,89), diff = r(1,3), more = r(0,1) === 1, op = more ? '+' : '−'
    const b = 100 + (more ? diff : -diff), total = a*b, formula = `${a} × ${b}`
    const guide: Draft['guide'] = [
      `${b} 离 100 差几？先想想算 ${a} × 100 会多算还是少算。`,
      `乘法分配律让两个部分都乘 ${a}。把 ${b} 写成 100 ${op} ${diff}，就能把一道乘法拆成两道。`,
      `先算 ${a} × 100 = ${a*100}，再${more?'加上少算':'减去多算'}的 ${diff} 个 ${a}。试试 ${a*100} ${op} ${a*diff}。`
    ]
    return {
      skill:'乘法拆整', text:`巧算 ${formula}，灯塔能收到多少格电？`, unit:'格',
      correct:total,distractors:[a*(200-b),a*100+(b-100),total+10,total-10],values:[a,b],formula,
      labels:[`${a} × (100 ${op} ${diff})`,`${a*100} ${op} ${a*diff}`],
      guide,hint:guide[0],explanation:`${a} × (100 ${op} ${diff}) = ${a} × 100 ${op} ${a} × ${diff} = ${a*100} ${op} ${a*diff} = ${total} 格。`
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
    const daily = r(112, 359), days = r(12, 26), shipped = r(345, 1199)
    const total = daily * days
    return {
      skill: '产量与库存', text: `工坊每天生产 ${daily} 袋面粉，连续生产 ${days} 天。这批面粉运走 ${shipped} 袋后，还剩几袋？`,
      unit: '袋', correct: total - shipped, distractors: [total, total + shipped, total - shipped + 100],
      values: [daily, days, shipped], formula: `${daily} × ${days} − ${shipped}`,
      hint: '先算每天的产量乘天数，得出总产量。已经运走的部分要扣掉。',
      explanation: `共生产 ${daily} × ${days} = ${total} 袋。还剩 ${total} − ${shipped} = ${total - shipped} 袋。`
    }
  }
]

const shop: Template[] = [
  r => {
    // 分位相加一定进位，避免只需对齐整数位的题。
    const a = r(131, 329) * 10 + r(6, 9), b = r(87, 196) * 10 + r(5, 9), total = a + b
    return {
      skill: '小数进位加法', text: `一袋苹果 ${yuan(a)} 元，一袋梨 ${yuan(b)} 元。各买一袋共付多少元？`,
      unit: '元', correct: total, distractors: [total - 10, total - 100, total + 10],
      values: [a / 100, b / 100], labels: [`${yuan(a)} 元`, `${yuan(b)} 元`],
      hint: '将小数点对齐。从分开始加，满 10 分进 1 角。',
      explanation: `${yuan(a)} + ${yuan(b)} = ${yuan(total)} 元。分位相加得 ${a % 10 + b % 10} 分，要向角位进 1。`
    }
  },
  r => {
    const pay = 5000, oranges = r(1021, 2389), melon = r(811, 1946)
    const price = oranges + melon, change = pay - price
    return {
      skill: '购物找零', text: `买橙子花了 ${yuan(oranges)} 元，又买了 ${yuan(melon)} 元的西瓜。付 50 元，应找回多少元？`,
      unit: '元', correct: change, distractors: [pay - oranges, change + 100, price, change - 10],
      values: [50, oranges / 100, melon / 100], labels: ['50 元', `${yuan(oranges)} 元`, `${yuan(melon)} 元`],
      hint: '先合计橙子和西瓜的价格，再从 50.00 元中减去总价。',
      explanation: `共花 ${yuan(oranges)} + ${yuan(melon)} = ${yuan(price)} 元，应找回 50.00 − ${yuan(price)} = ${yuan(change)} 元。`
    }
  },
  r => {
    const base = r(13, 29) * 100
    const a = base + r(2, 39), b = base + r(40, 79), c = base + r(80, 118)
    const prices = shuffled([a, b, c], r)
    const labels = prices.map(x => `${yuan(x)} 元`)
    return {
      skill: '小数比较与选购', text: `三家店各剩一盒葡萄，分别卖 ${labels.join('、')}。买两盒最少要多少元？`,
      unit: '元', correct: a + b, distractors: [a + c, b + c, a + a],
      values: prices.map(n => n / 100), labels,
      hint: '每家只有一盒。先比较三个价格，排除最贵的那盒，再将另两个价格相加。',
      explanation: `${yuan(a)} ＜ ${yuan(b)} ＜ ${yuan(c)}，选最便宜的两盒，共 ${yuan(a)} + ${yuan(b)} = ${yuan(a + b)} 元。`
    }
  }
]

const cake: Template[] = [
  r => {
    const flour = r(105, 398) * 10, extra = r(135, 849)
    return {
      skill: '小数质量换算', text: `烘焙屋原有 ${(flour / 1000).toFixed(2)} 千克面粉，又补了 ${extra} 克。现在共有多少克？`,
      unit: '克', correct: flour + extra, distractors: [flour / 10 + extra, flour - extra, flour + extra + 100],
      values: [flour / 1000, extra], labels: [`${(flour / 1000).toFixed(2)} 千克`, `${extra} 克`],
      hint: '1 千克等于 1000 克，把千克数的小数点向右移三位后再加。',
      explanation: `${(flour / 1000).toFixed(2)} 千克是 ${flour} 克，合计 ${flour} + ${extra} = ${flour + extra} 克。`
    }
  },
  r => {
    const g = r(24, 45), packs = r(12, 22), reserve = r(51, 198), total = g * packs + reserve
    return {
      skill: '预留后分装', text: `烤了 ${total} 克饼干，留出 ${reserve} 克试吃，其余每袋装 ${g} 克。正好能装满几袋？`,
      unit: '袋', correct: packs, distractors: [Math.floor(total / g), packs - 1, packs + 2, packs - 2],
      values: [total, reserve, g], labels: [`${total} 克`, `预留 ${reserve} 克`, `${g} 克/袋`],
      hint: '先扣除留作试吃的部分，再用可以装袋的质量除以每袋的质量。',
      explanation: `可分装 ${total} − ${reserve} = ${g * packs} 克，${g * packs} ÷ ${g} = ${packs} 袋。`
    }
  },
  r => {
    const per = r(24, 49), boxes = r(11, 18), used = per * boxes, left = r(57, 239), length = used + left
    return {
      skill: '长度换算与应用', text: `一卷彩带长 ${(length / 100).toFixed(2)} 米。每盒用 ${per} 厘米，包了 ${boxes} 盒后还剩多少厘米？`,
      unit: '厘米', correct: left, distractors: [used, length - per, left + per, left - per],
      values: [length / 100, per, boxes], labels: [`${(length / 100).toFixed(2)} 米`, `${per} 厘米/盒`, `${boxes} 盒`],
      hint: '先把米换成厘米，再算所有盒子一共用掉多少厘米，最后求差。',
      explanation: `原长 ${length} 厘米，用掉 ${per} × ${boxes} = ${used} 厘米，还剩 ${length} − ${used} = ${left} 厘米。`
    }
  }
]

const build: Template[] = [
  r => {
    const a = r(21, 38), b = r(11, 19), gate = r(2, 6)
    return {
      skill: '周长与门宽', text: `长方形花圃长 ${a} 米，宽 ${b} 米。四周围篱笆，留出 ${gate} 米宽的入口。要用多少米篱笆？`,
      unit: '米', correct: 2 * (a + b) - gate, distractors: [2 * (a + b), 2 * (a + b - gate), a + b - gate],
      values: [a, b, gate], labels: [`${a} 米`, `${b} 米`, `入口 ${gate} 米`],
      hint: '先算出完整的周长。入口只在一条边上，从周长里扣除一次。',
      explanation: `完整周长是 (${a} + ${b}) × 2 = ${2 * (a + b)} 米。留出入口后需 ${2 * (a + b)} − ${gate} = ${2 * (a + b) - gate} 米。`
    }
  },
  r => {
    const a = r(35, 55), diff = r(8, 20), b = a + diff, c = 180 - a - b
    return {
      skill: '三角形内角和', text: `三角形屋架的左下角是 ${a}°，右下角比左下角大 ${diff}°。顶角是多少度？`,
      unit: '°', correct: c, distractors: [180 - a - diff, 180 - 2 * a, c + 2 * diff, b],
      values: [a, diff], labels: [`左角 ${a}°`, `右角大 ${diff}°`],
      hint: '先把相差的度数加到左下角上，得到右下角，再用 180° 减去两个角。',
      explanation: `右下角是 ${a}° + ${diff}° = ${b}°，顶角是 180° − ${a}° − ${b}° = ${c}°。`
    }
  },
  r => {
    const length = r(20, 35), width = r(11, 19), perimeter = 2 * (length + width)
    return {
      skill: '已知周长求面积', text: `长方形木料场的周长为 ${perimeter} 米，宽 ${width} 米。木料场的面积是多少平方米？`,
      unit: '平方米', correct: length * width, distractors: [perimeter * width, perimeter / 2 * width, (length - 1) * width],
      values: [perimeter, width], labels: [`周长 ${perimeter} 米`, `${width} 米`],
      hint: '周长的一半等于一条长加一条宽。先求长，再求面积。',
      explanation: `长是 ${perimeter} ÷ 2 − ${width} = ${length} 米。面积是 ${length} × ${width} = ${length * width} 平方米。`
    }
  }
]

function packing(kind: number): Template {
  return r => {
    // 第三题由两批货组成，运完满箱后求余数。操作区可点选 0–10。
    const size = r(18, 36), full = r(4, 8), extra = r(1, kind === 2 ? 9 : size - 1)
    const total = size * full + extra
    const reserve = r(18, 43), bags = r(3, 5), per = r(8, 12)
    const initial = [total, total + reserve, total - bags * per][kind]
    const divide = `${total} ÷ ${size} = ${full}（箱）……${extra}（节）。`
    const values = [[total, size], [initial, size, reserve], [initial, size, bags, per]][kind]
    const label = [`${total} 节`, `${initial} − ${reserve} 节`, `${initial} + ${bags} × ${per} 节`][kind]
    return {
      skill: ['进一法装箱', '预留后整箱发货', '合并后求余数'][kind],
      text: `码头有 ${initial} 节电池，` + [
        `每箱最多装 ${size} 节。要全部运走，至少要几箱？`,
        `先留出 ${reserve} 节，其余每箱装 ${size} 节，只发满箱。最多能发几箱？`,
        `又运来 ${bags} 包，每包 ${per} 节。合起来每 ${size} 节装满一箱，尽量装满后剩几节？`
      ][kind],
      unit: kind === 2 ? '节' : '箱', correct: [full + 1, full, extra][kind],
      distractors: kind === 2 ? [extra - 1, extra + 1, full, 5, 0] : [full, full + 1, full - 1, full + 2],
      values, labels: [label, `${size} 节/箱`],
      hint: [
        '用总数除以每箱容量。剩下的电池也要运走，别把它们留在码头。',
        '先从总数中减去预留数量，再除以每箱容量。不能装满的部分要留在码头。',
        '先算新运来的数量，再加上原有的数量。求这些电池装完满箱后剩下的节数。'
      ][kind],
      explanation: [
        divide + `余下 ${extra} 节还要一箱，至少要 ${full + 1} 箱。`,
        `可发 ${initial} − ${reserve} = ${total} 节。` + divide + `只发 ${full} 个满箱。`,
        `共 ${initial} + ${bags} × ${per} = ${total} 节。` + divide + `剩 ${extra} 节。`
      ][kind]
    }
  }
}

// 数字题、码头操作和错题提示共用同一份可装货物量。
export function cargo(q: Question) {
  const [initial, cap, adjust, per] = q.visual.values
  const total = q.kind === 0 ? initial : q.kind === 1 ? initial - adjust : initial + adjust * per
  return { total, cap }
}

const star: Template[] = [
  r => {
    const low = r(53, 115), high = r(211, 337), mid = r(low + 1, high - 1)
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
    const mean = r(126, 273), a = r(24, 68), b = r(15, 65)
    const values = shuffled([mean - a, mean + b, mean + a - b], r)
    return {
      skill: '平均数', text: `三晚分别看到 ${values.join('、')} 颗流星。平均每晚看到几颗？`,
      unit: '颗', correct: mean, distractors: [...values, mean + 10, mean - 10],
      values, labels: ['周一', '周二', '周三'],
      hint: '先算三晚一共看到多少颗，再把总数平均分成三份。',
      explanation: `一共 ${values.join(' + ')} = ${mean * 3} 颗，平均每晚 ${mean * 3} ÷ 3 = ${mean} 颗。`
    }
  },
  r => {
    const w = r(12, 95), n = r(1, 999), extra = r(9113, 9846)
    const old = w * 10000 + n, total = old + extra
    return {
      skill: '大数的组成与更新', text: `星星原来的数量由 ${w} 个万和 ${n} 个一组成。星图又收录 ${extra} 颗。现在共有几颗星？`,
      unit: '颗', correct: total, distractors: [w * 1000 + n + extra, old, total - 10000, total + 1000],
      values: [w, n, extra], labels: [`${w} 个万`, `${n} 个一`, `新增 ${extra} 颗`],
      hint: '先按数位写出原来的数量。个级要写满四位，不够的用 0 补，再加上新增数量。',
      explanation: `原有 ${w} 个万和 ${n} 个一，合起来是 ${old}。更新后是 ${old} + ${extra} = ${total} 颗。`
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
  const template = place==='power' && kind>=shortcutStart ? shortcuts[kind-shortcutStart] : templates[place]?.[kind]
  if (!template) throw new RangeError('未知数学题型')
  const r = seeded(seed + 1009 * ids.indexOf(place) + 37 * kind)
  return finish(place, kind, template(r), r)
}

export function sprint(seed: number): Question {
  const r = seeded(seed)
  const op = r(0, 3)
  const n = r(223, 796), near = r(0, 1) ? 99 : 101
  const x = r(11, 38), y = r(2, 9), divisor = r(2, 9) * 10, quotient = r(3, 11)
  const [a, b, correct] = [
    [n, near, n + near],
    [n, near, n - near],
    [x, y * 10, x * y * 10],
    [divisor * quotient, divisor, quotient]
  ][op]
  const formula = `${a} ${['+', '−', '×', '÷'][op]} ${b}`
  const gap = [1, 1, 10, 1][op]
  return finish('power', 3, {
    skill: '巧算护盾', text: `算出 ${formula} 的结果，开启护盾！`, unit: '', correct,
    distractors: [correct + gap, correct - gap, correct + 2 * gap],
    values: [a, b], formula,
    hint: ['先加 100，多加了要减回，少加了要补上。', '先减 100，多减了要加回，少减了再减。', '先把整十数末尾的零去掉，算完后给积添一个零。', '被除数和除数同时除以 10，商不变。'][op],
    explanation: [
      `${n} + 100 ${near === 99 ? '−' : '+'} 1 = ${correct}`,
      `${n} − 100 ${near === 99 ? '+' : '−'} 1 = ${correct}`,
      `${x} × ${y} = ${x*y}，积再乘 10，得到 ${correct}`,
      `${a/10} ÷ ${b/10} = ${correct}，商不变`
    ][op] + '，护盾开启！'
  }, r)
}

export function feedback(q: Question, choice: string): string {
  if (choice === q.answer) return q.explanation
  const n = Number(choice)
  const [a, b, c, d] = q.visual.values
  if (q.place === 'dock') {
    const { total, cap } = cargo(q)
    if (q.kind === 2) return n >= cap ? '余数不能装满一箱。再看看每箱能装几节。' : `留下 ${n} 节，船上要装 ${total - n} 节。每个箱子都能装满吗？`
    const gap = total - n * cap
    if (q.kind === 0) return gap > 0 ? `${n} 箱装完，码头还剩 ${gap} 节没运走。` : '有箱子是空的，试试再少带一箱。'
    return gap < 0 ? `装满 ${n} 箱还差 ${-gap} 节，能发的箱数要少一点。` : `还有 ${gap} 节没装，够再装一箱吗？`
  }
  if (q.place === 'build') {
    if (q.kind === 0 && n === 2 * (a + b)) return '你算出了完整周长，入口不需要篱笆。'
    if (q.kind === 1) return '右下角比左下角大，题目给的是相差的度数。'
    if (q.kind === 2 && n === a * b / 2) return '周长的一半还包括一条宽，先把它减掉。'
  }
  if (q.place === 'station') {
    if (q.kind === 0 && n === b - a) return '这是从出发到到站的总时间，停车时列车没有行驶。'
    if (q.kind === 1 && n === a * (b + d)) return '后半程已经减速，两段要分别计算。'
    if (q.kind === 2) return `按这个时间，加上前一段，共行 ${b * c + d * n} 千米。和全程比一比。`
  }
  if (q.place === 'power' && q.kind === 0 && n === (a + b) * c) return '先加后乘会把灯塔原来的电量也重复计算，先看看风机送了多少电。'
  if (q.place === 'power' && q.kind === 4 && n === a+c) return '首尾已经凑整啦！中间的加数还没加进去。'
  if (q.place === 'power' && q.kind === 5 && n === a-b+c) return '两次都是用掉电量。算完第一笔后，第二笔也要减掉。'
  if (q.place === 'power' && q.kind === 6 && n === a*(200-b)) return `${b} 比 100 ${b>100?'大':'小'}，积也要比 ${a} × 100 ${b>100?'大':'小'}。`
  if (q.place === 'mill' && q.kind === 1) return `每家分 ${n} 千克，${b} 家店就要 ${n * b} 千克。和总量一样吗？`
  if (q.place === 'cake' && q.kind === 1) return `${n} 袋加上试吃的饼干，共 ${n * c + b} 克。再和总质量比一比。`
  if (q.place === 'star' && q.kind === 1) return `平均每晚 ${n} 颗，三晚就该有 ${3 * n} 颗。图上的总数是多少？`
  if (q.place === 'shop' && q.kind === 1 && Math.round(n * 100) === Math.round((a - b) * 100)) return '这只扣了橙子的钱，还要减去西瓜的钱。'
  return q.hint
}
