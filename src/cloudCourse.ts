export const courses = ['breeze', 'berry', 'moon'] as const
export type Course = typeof courses[number]
export const courseNames: Record<Course, string> = {
  breeze: '海风草原', berry: '莓果糖谷', moon: '月光星河'
}
export type Gate = {
  prompt: string
  pads: string[]
  answer: number
  hint: string
  method: string
  practice: string
  stars: [number, number]
}

type Roll = (min: number, max: number) => number
type Draft = Pick<Gate, 'prompt' | 'hint' | 'method' | 'practice'> & {
  values: [correct: number, wrong: number, other: number]
}

const offset = (roll: Roll, step = 1) => roll(0, 1) ? step : -step

function breeze(roll: Roll): Draft[] {
  function multiply(a: number, b: number): Draft {
    const ones = b % 10, tens = b - ones, product = a * b
    return {
      prompt: `${a} × ${b}`,
      values: [product, product + offset(roll, 100), product + offset(roll, a)],
      hint: `${b} 里有几个十、几个一？能把这道乘法拆成两道吗？`,
      method: `把 ${b} 拆成 ${tens} 和 ${ones}，分别乘 ${a}，再把两个积相加。`,
      practice: `${a} × ${tens} = ${a * tens}，${a} × ${ones} = ${a * ones}。合起来是多少？`
    }
  }
  function divide(divisor: number, quotient: number): Draft {
    const total = divisor * quotient, tens = quotient - quotient % 10
    const part = divisor * tens, rest = total - part
    return {
      prompt: `${total} ÷ ${divisor}`,
      values: [quotient, quotient + offset(roll), quotient + offset(roll, 2)],
      hint: `每组 ${divisor} 个，${total} 个够分 10 组吗？20 组呢？`,
      method: `从整十组试起。${tens} 组用掉 ${divisor} × ${tens} = ${part} 个。`,
      practice: `还剩 ${total} − ${part} = ${rest} 个。算 ${rest} ÷ ${divisor}，再加 ${tens}。`
    }
  }
  const x = roll(132, 216), round = roll(2, 4) * 10, near = round + offset(roll)
  const adjust = near > round ? '加上' : '减去'
  return [
    multiply(roll(123, 285), roll(12, 18)),
    divide(roll(13, 32), roll(12, 19)),
    {
      prompt: `${x} × ${near}`,
      values: [x * near, x * (2 * round - near), x * near + offset(roll, 100)],
      hint: `${near} 和哪个整十数只差 1？`,
      method: `先算 ${round} 个 ${x}。要得到 ${near} 个 ${x}，该多算一个还是少算一个？`,
      practice: `${x} × ${round} = ${x * round}，再${adjust}一个 ${x}。`
    },
    divide(roll(23, 34), roll(22, 29)),
    multiply(roll(152, 243), roll(2, 3) * 10 + roll(3, 8))
  ]
}

// 比较题用千分之一，其余小数题用百分之一。只在显示时插入小数点。
const decimal = (n: number) => (n / 100).toFixed(2)
function berry(roll: Roll): Draft[] {
  const largest = !!roll(0, 1)
  const whole = roll(2, 9), base = whole * 1000 + roll(1, 8) * 100 + roll(1, 9) * 10
  const values: Draft['values'] = [base, base + offset(roll, roll(1, 4)), base + offset(roll, roll(5, 9))]
  values.sort((a, b) => largest ? b - a : a - b)
  // 加法从百分位连续进位，减法从百分位连续退位。
  const a = roll(13, 39) * 100 + roll(5, 8) * 10 + roll(6, 9)
  const b = roll(12, 36) * 100 + roll(5, 8) * 10 + roll(5, 9)
  const c = roll(51, 86) * 100 + roll(0, 3) * 10 + roll(1, 4)
  const d = roll(12, 26) * 100 + roll(5, 8) * 10 + roll(6, 9)
  const known = roll(12, 26) * 100 + roll(2, 8) * 10 + roll(1, 9)
  const next = Math.ceil(known / 100), goal = roll(4, 9) * 10
  const start = roll(52, 88) * 100 + roll(11, 89)
  const first = roll(11, 18) * 100 + roll(1, 8) * 10 + roll(1, 9)
  const second = roll(2, 3) * 1000 - first
  const choices = (n: number): Draft['values'] => [n, n + offset(roll, 10), n + offset(roll, 100)]
  return [
    {
      prompt: largest ? '哪个数最大？' : '哪个数最小？',
      values,
      hint: `整数部分都是 ${whole}，从小数点后哪一位开始比？`,
      method: '小数末尾补 0，大小不变。补到三位，依次比十分位、百分位、千分位。',
      practice: `十分位都是 ${Math.floor(base / 100) % 10}，再比百分位。相同的话，才看千分位。`
    },
    {
      prompt: `${decimal(a)} + ${decimal(b)}`,
      values: choices(a + b),
      hint: '小数点对齐后，从右边哪一位加起？留意进位。',
      method: `百分位上 ${a % 10} + ${b % 10} = ${a % 10 + b % 10}，向十分位进 1。`,
      practice: `十分位要算 ${Math.floor(a / 10) % 10} + ${Math.floor(b / 10) % 10} + 1。满十别忘了向个位进 1。`
    },
    {
      prompt: `${decimal(c)} − ${decimal(d)}`,
      values: choices(c - d),
      hint: '对齐小数点，从百分位开始减。上面的数字够减吗？',
      method: '从个位借 1 当 10 个十分之一，再借 1 个十分之一给百分位。',
      practice: `百分位算 ${10 + c % 10} − ${d % 10}，十分位算 ${9 + Math.floor(c / 10) % 10} − ${Math.floor(d / 10) % 10}。个位也少了 1。`
    },
    {
      prompt: `${decimal(known)} + □ = ${goal}`,
      values: choices(goal * 100 - known),
      hint: `从 ${decimal(known)} 到 ${goal}，中间最近的整数是几？`,
      method: `分两段补，先从 ${decimal(known)} 到 ${next}，再从 ${next} 到 ${goal}。`,
      practice: `第一段要补 ${decimal(next * 100 - known)}，再加第二段的 ${goal} − ${next}。`
    },
    {
      prompt: `${decimal(start)} − ${decimal(first)} − ${decimal(second)}`,
      values: choices(start - first - second),
      hint: '看看连续减去的两个数，它们能凑成整十数吗？',
      method: `连续减去两个数，等于减去它们的和。先算 ${decimal(first)} + ${decimal(second)}。`,
      practice: `两个小数部分刚好凑成 1。用 ${decimal(start)} 减去 ${Math.floor(first / 100)} + ${Math.floor(second / 100)} + 1 的和。`
    }
  ]
}

function moon(roll: Roll): Draft[] {
  // 同一组数加上括号，上一跳的正确结果就成了这一跳的干扰项。
  const a = roll(12, 23), b = roll(26, 38), c = roll(11, 16)
  const sum = a + b * c, product = (a + b) * c
  const divisor = roll(14, 28), q = roll(15, 24), total = divisor * q
  const x = roll(13, 22), y = roll(11, 15), mixed = q + x * y
  const d = roll(15, 28), quotient = roll(13, 24), sub = roll(123, 214)
  const [left, right] = roll(0, 1) ? [25, 4] : [125, 8]
  const n = roll(15, 63), unit = left * right, spare = roll(121, 389)
  const final = unit * n - spare
  return [
    {
      prompt: `${a} + ${b} × ${c}`,
      values: [sum, product, sum + offset(roll, 10)],
      hint: '加号排在前面，就要先算加法吗？',
      method: `没有括号，先乘除后加减。先把 ${b} × ${c} 看成一块。`,
      practice: `${b} × ${c} = ${b * c}，接下来把 ${a} 加进去。`
    },
    {
      prompt: `(${a} + ${b}) × ${c}`,
      values: [product, sum, product + offset(roll, c)],
      hint: '括号圈住了哪两个数？先算哪一步？',
      method: `先在括号里算 ${a} + ${b}，用它们的和乘 ${c}。`,
      practice: `和是 ${a + b}。把乘法拆成 ${a + b} × 10 加上 ${a + b} × ${c - 10}。`
    },
    {
      prompt: `${total} ÷ ${divisor} + ${x} × ${y}`,
      values: [mixed, mixed + offset(roll, 10), mixed + offset(roll, x)],
      hint: '加号两边各有一道算式，最后要把哪两个结果相加？',
      method: `先算左边的商 ${total} ÷ ${divisor}，再算右边的积 ${x} × ${y}。`,
      practice: `左边的商是 ${q}。右边先算 ${x} × 10，再加 ${x} × ${y - 10}，最后加 ${q}。`
    },
    {
      prompt: `(${d * quotient + sub} − ${sub}) ÷ ${d}`,
      values: [quotient, quotient + offset(roll), quotient + offset(roll, 2)],
      hint: '除号前面有一对括号，被除数是哪一部分？',
      method: `先算括号里的差，再求这个差里有几个 ${d}。`,
      practice: `差是 ${d * quotient}。先减去 10 个 ${d}，剩下 ${d * (quotient - 10)} 里还有几个 ${d}？`
    },
    {
      prompt: `${left} × ${n} × ${right} − ${spare}`,
      values: [final, final + offset(roll, unit), final + offset(roll, unit / 10)],
      hint: '先看连乘的三个数，哪两个相乘能凑整？',
      method: `连乘可以交换位置。先算 ${left} × ${right}，再乘 ${n}，最后做减法。`,
      practice: `${left} × ${right} = ${unit}，接下来算 ${unit} × ${n} − ${spare}。`
    }
  ]
}

export function makeCourse(id: Course, seed: number): Gate[] {
  let state = Math.imul(seed, 0x9e3779b9) >>> 0
  const roll: Roll = (min, max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return min + Math.floor(state / 4294967296 * (max - min + 1))
  }
  const nextLane = (lane: number) => (lane + roll(1, 2)) % 3
  // 六个位置抽五次，保证每条道至少用一次，最多用两次。
  const lanes = [0, 1, 2, 0, 1, 2]
  return { breeze, berry, moon }[id](roll).map(({ values, ...question }, i) => {
    const [answer] = lanes.splice(roll(0, lanes.length - 1), 1)
    const [correct, a, b] = values
    const pads = roll(0, 1) ? [a, b] : [b, a]
    pads.splice(answer, 0, correct)
    const first = nextLane(answer)
    return {
      ...question, answer, stars: [first, nextLane(first)],
      pads: pads.map(n => id !== 'berry' ? String(n) : i === 0 ? String(n / 1000) : decimal(n))
    }
  })
}
