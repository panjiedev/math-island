<script setup lang="ts">
import { computed, useId } from 'vue'
import { cargo, type Question } from './math'

const props = defineProps<{ q: Question; choice: string | null; preview?: boolean; canPack?: boolean; hintLevel?:number }>()
const emit = defineEmits<{pack:[n:number]}>()
const uid = 'diagram-' + useId().replace(/[^a-z0-9-]/gi, '')
const refId = (name: string) => '#' + uid + name
const paint = (name: string) => 'url(' + refId(name) + ')'
const visual = computed(() => props.q.visual)
const kind = computed(() => props.q.kind)
const v = computed(() => visual.value.values)
const labels = computed(() => visual.value.labels)
const picked = computed(() => props.choice !== null)
const right = computed(() => !props.preview && props.choice === props.q.answer)
const amount = computed(() => Number(props.choice))
const accent = computed(() => !picked.value || props.preview ? '#287a99' : right.value ? '#0c9278' : '#ce632a')
const fillRatio = computed(() => picked.value ? Math.min(1, amount.value / Math.max(1, Number(props.q.answer))) : 0)
const formulaSize = computed(() => Math.min(22, 255 / (visual.value.formula?.length || 1)))
const arc = (minutes: number) => 'rotate(' + (minutes * 6) + ')'

// Draw to scale. The vertex is the intersection of the two rays from the base.
const triangle = computed(() => {
  const [a, diff] = v.value
  const b = a + diff
  const rad = Math.PI / 180
  const dx = 1 / Math.tan(a * rad)
  const dy = 1 / Math.tan(b * rad)
  const h = Math.min(83, 156 / (dx + dy))
  const left = 180 - (dx + dy) * h / 2
  const right = 360 - left
  const x = left + dx * h
  const y = 108 - h
  const sector = (cx: number, cy: number, start: number, stop: number) => {
    const pt = (angle: number) => [cx + 18 * Math.cos(angle * rad), cy + 18 * Math.sin(angle * rad)].join(' ')
    return 'M' + cx + ' ' + cy + ' L' + pt(start) + ' A18 18 0 0 1 ' + pt(stop) + ' Z'
  }
  return {
    left, right, x, y,
    path: 'M' + left + ' 108L' + x + ' ' + y + 'L' + right + ' 108Z',
    sectors: [sector(left, 108, -a, 0), sector(right, 108, 180, 180 + b), sector(x, y, b, 180 - a)]
  }
})
const board = computed(() => {
  const [a, h, gate] = v.value
  const w = kind.value === 0 ? a : a/2-h
  const unit = Math.min(172 / w, 78 / h)
  return { w: w * unit, h: h * unit, gap: gate * unit, cols: w, unit }
})

const crates = computed(() => {
  const {total,cap}=cargo(props.q)
  const n = Math.min(10,Math.max(0,amount.value))
  const remainder = kind.value === 2
  const count = !picked.value ? 0 : remainder ? Math.ceil((total - n) / cap) : n
  const shipped = !picked.value ? 0 : remainder ? total - n : Math.min(total, count * cap)
  return { count, cap, shipped, left: total - shipped }
})
const chartY = (value: number) => 116 - value * .256
const digits = computed(() => (props.choice ?? '').padStart(6, props.choice ? '0' : '·'))
const rewrite = computed(() => {
  if (visual.value.type!=='power' || !props.q.guide) return ''
  if (right.value || props.hintLevel===3) return labels.value[1]
  return props.hintLevel===2 ? labels.value[0] : ''
})
const ariaLabels = computed(() => {
  if (visual.value.type==='power') return [rewrite.value]
  return visual.value.type === 'star' && kind.value !== 2
    ? labels.value.map((day, i) => day + v.value[i] + '颗') : labels.value
})
const fruit = computed(() => kind.value === 0 ? ['苹果','梨'] : kind.value === 1 ? ['付款','橙子','西瓜'] : ['甲店','乙店','丙店'])
const pricePair = computed(() => v.value.map((p,i) => picked.value && v.value.some((n,j) =>
  j!==i && Math.round(100*(n+p)) === Math.round(100*amount.value))))
const shadow = '#183c56'
const interactive = computed(() => {
  if (!picked.value) return ''
  if (visual.value.type === 'dock') return '船上 ' + crates.value.shipped + '，码头剩余 ' + crates.value.left
  return '试算 ' + props.choice + props.q.unit
})
</script>

<template>
  <svg class="math-art" viewBox="0 0 360 144" :role="canPack?'group':'img'"
    :aria-label="[visual.formula, ...ariaLabels, interactive].filter(Boolean).join('，')">
    <defs>
      <linearGradient :id="uid+'sky'" x2="0" y2="1">
        <stop stop-color="#c2f0ff"/><stop offset="1" stop-color="#fff5ce"/>
      </linearGradient>
      <linearGradient :id="uid+'night'" x2="0" y2="1">
        <stop stop-color="#244474"/><stop offset="1" stop-color="#32668b"/>
      </linearGradient>
      <g :id="uid+'cloud'" fill="#fffdf5">
        <path d="M0 16Q0 5 12 9C15 -4 31 -3 34 7Q46 4 46 13Q55 10 54 16Z"/>
      </g>
      <g :id="uid+'tree'">
        <path d="M0 4l-1 24" stroke="#996038" stroke-width="4"/>
        <path d="M-4 -10C-8 -4 -17 8 -12 15S8 21 12 14S5 -17 -4 -10" fill="#37b492"/>
        <path d="M-4 -10Q-15 6 -10 9T1 5Q7 -12 -4 -10" fill="#8ed479"/>
      </g>
      <g :id="uid+'train'" stroke="#24526b" stroke-width="1.6">
        <path d="M-31 -8H28L34 -1H-35Z" fill="#355478"/>
        <path d="M-30 -8V-31H-7V-23H20V-9Z" fill="#f96a47"/>
        <path d="M-33 -29L-32 -34H-6L-4 -29ZM4 -23V-30H2V-33H15V-30H13V-23Z" fill="#318b98"/>
        <rect x="-25" y="-25" width="13" height="11" rx="2" fill="#fff8d7"/>
        <path d="M-7 -21H19V-10H-7Z" fill="#ffbb43"/>
        <circle cx="19" cy="-16" r="5" fill="#fff8d7"/>
        <g v-for="x in [-22,-7,9,24]" :key="x">
          <circle :cx="x" cy="-4" r="5" fill="#425979"/>
          <circle :cx="x" cy="-4" r="2" fill="#fff6cf" stroke="none"/>
        </g>
        <path d="M-22 -4H9" stroke="#fee7b3" stroke-width="2"/>
        <g fill="white" stroke="none"><circle cx="8" cy="-40" r="3"/><circle cx="0" cy="-47" r="5"/><circle cx="-12" cy="-52" r="6"/></g>
      </g>
      <g :id="uid+'spark'" fill="#ffe397"><path d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7"/></g>
      <g :id="uid+'berry'">
        <path d="M-6 -5C-13 -3 -11 8 -2 13Q0 15 3 13C15 1 9 -9 4 -6Z" fill="#eb5355" stroke="#b34d42"/>
        <path d="M-9 -8L-4 -7L-3 -12L0 -8L6 -11L5 -7L10 -7L3 -4L0 0L-2 -4Z" fill="#309571"/>
        <path d="M-5 0v1m8 0v1m-4 4v1" stroke="#ffe590" stroke-width="2"/>
      </g>
    </defs>

    <!-- The landscape is shared by the journey, market, engineering and harbour tasks. -->
    <rect width="360" height="144" rx="17" :fill="paint(visual.type==='star'?'night':'sky')"/>
    <g v-if="visual.type!=='star'">
      <circle cx="312" cy="31" r="20" fill="#ffe59e"/>
      <circle cx="312" cy="31" r="14" fill="#ffcb69"/>
      <use :href="refId('cloud')" x="9" y="18" opacity=".9"/>
      <use :href="refId('cloud')" x="301" y="33"/>
      <use :href="refId('cloud')" x="121" y="10" opacity=".64"/>
      <path d="M0 98Q34 47 83 86Q121 48 168 80Q224 45 269 83Q321 56 360 88V123H0Z" fill="#9cd9c1"/>
      <path d="M0 103Q39 75 91 98T180 100Q229 65 285 93Q319 69 360 100V126Q360 144 342 144H18Q0 144 0 126Z" fill="#a8dd85"/>
      <path d="M0 117Q42 101 136 115T291 116L360 103V128Q360 144 342 144H18Q0 144 0 126Z" fill="#7dcd90"/>
      <use :href="refId('tree')" transform="translate(14 75) scale(.83)"/>
      <use :href="refId('tree')" transform="translate(336 77) scale(1.15)"/>
      <use :href="refId('tree')" transform="translate(352 86) scale(.56)"/>
      <path d="M12 119h5m297 11h8m13 -12h4m-310 7h7" stroke="#e7f999" stroke-width="3"/>
    </g>
    <g v-else>
      <path d="M325 14C303 14 302 43 324 44Q337 43 338 30C322 42 313 22 325 14" fill="#ffe69f"/>
      <use v-for="([x,y,s],i) in [[16,20,.8],[26,45,.5],[15,97,1],[67,11,.55],[148,14,.5],[341,59,.7],[328,103,.6],[65,127,.55],[225,6,.6]]"
           :key="i" :href="refId('spark')" :transform="'translate('+x+' '+y+') scale('+s+')'"/>
    </g>

    <g v-if="visual.type==='station'">
      <g stroke="#8b613a">
        <path d="M0 110H360" stroke-dasharray="4 6" stroke-width="11"/>
        <path d="M0 106H360M0 114H360" stroke-width="2" :stroke="shadow"/>
      </g>
      <g v-if="kind===0">
        <g v-for="(minutes,i) in v.slice(0,2)" :key="i" :transform="'translate('+(62+236*i)+' 54)'">
          <circle r="40" fill="#206578"/>
          <circle r="35.5" fill="#fffaf0" stroke="#ffc15d" stroke-width="3"/>
          <path v-for="tick in 12" :key="tick" d="M0 -32V-29" stroke="#517583" stroke-width="2" :transform="'rotate('+tick*30+')'"/>
          <path d="M0 0V-18" :stroke="shadow" stroke-width="4" :transform="arc(minutes / 12)"/>
          <path d="M0 0V-26" stroke="#e76342" stroke-width="2.5" :transform="arc(minutes)"/>
          <circle r="3.6" :fill="shadow"/>
          <rect x="-34" y="44" width="68" height="25" rx="11" fill="#fff8d6" stroke="#cb9954" stroke-width="1.5"/>
          <text y="61">{{ labels[i] }}</text>
          <text y="81" class="sm">{{ i===0?'出发':'到达' }}</text>
        </g>
        <text x="180" y="22">{{labels[2]}}</text>
        <text x="180" y="42" :fill="accent">行驶 {{choice ?? '？'}} 分钟</text>
        <use class="moving" :href="refId('train')" :style="{transform:'translate('+(146+67*fillRatio)+'px, 103px)'}"/>
      </g>
      <g v-else>
        <rect x="18" y="6" width="324" height="38" rx="12" fill="#fff9e2" stroke="#c79e62" stroke-width="1.5"/>
        <text x="180" y="29" class="sm">{{ labels.slice(kind===1?0:1).join('　｜　') }}</text>
        <path d="M30 51V101M330 51V101" stroke="#715845" stroke-width="4"/>
        <path d="M30 51h22l-5 8 5 8H30ZM330 51h-22l5 8-5 8h22Z" fill="#e96942"/>
        <path d="M30 122H330" stroke="#fffbda" stroke-width="3"/>
        <path v-if="picked" class="moving" :d="'M30 122h'+(300*fillRatio)" :stroke="accent" stroke-width="5"/>
        <path :transform="'translate('+(30+300*(kind===1?v[0]*v[1]/Number(q.answer):v[1]*v[2]/v[0]))+' 0)'" d="M0 115v12" stroke="#375e65" stroke-width="3"/>
        <use class="moving" :href="refId('train')" :style="{transform:'translate('+(72+216*fillRatio)+'px, 103px)'}"/>
        <text x="180" y="137" class="sm">{{ kind===1 ? '共行 '+(choice ?? '？')+' 千米' : labels[0]+' · 还要 '+(choice ?? '？')+' 小时' }}</text>
      </g>
    </g>

    <g v-else-if="['power','mill','sprint'].includes(visual.type)">
      <g v-if="visual.type==='power'">
        <path d="M65 100Q187 128 284 104" stroke="#357888" stroke-width="5" fill="none"/>
        <g transform="translate(43 74)">
          <rect x="-9" y="-21" width="18" height="7" rx="2" fill="#285769"/>
          <rect x="-21" y="-17" width="42" height="54" rx="7" fill="#f6fffd" stroke="#264962" stroke-width="3"/>
          <rect x="-17" :y="33-46*fillRatio" width="34" :height="46*fillRatio" rx="4" :fill="accent"/>
          <path d="M5 -10L-11 11H-3L-6 29L11 4H3Z" fill="#ffda4d" stroke="#be8223" stroke-width="1.4"/>
        </g>
        <g transform="translate(309 79)">
          <path d="M-12 -14H11L18 36H-19Z" fill="#fffdf4" stroke="#39556a" stroke-width="2"/>
          <path d="M-15 14V2L12 -7L14 5ZM-18 34L-16 22L15 12L17 25Z" fill="#f16c50"/>
          <path d="M-4 36V28Q0 21 5 28V36" fill="#3a595e"/>
          <path d="M-18 -13H17M-11 -17V-34H11V-17Z" stroke="#385273" stroke-width="3" :fill="right?'#ffda56':'#d4eeff'"/>
          <path d="M-16 -35L0 -49L16 -35Z" fill="#ed6858" stroke="#404e6f" stroke-width="2"/>
          <path v-if="right" d="M0 -28L-151 -18V16L0 -22Z" fill="#fff398" opacity=".8"/>
        </g>
      </g>
      <g v-else-if="visual.type==='mill'">
        <path d="M39 73L57 73L65 117H29Z" fill="#fff4d5" stroke="#956339" stroke-width="2"/>
        <path d="M22 77L47 51L73 77Z" fill="#f68452" stroke="#8f5737" stroke-width="2"/>
        <path d="M41 117V108Q47 99 53 108V117Z" fill="#895837"/>
        <g transform="translate(47 75)">
          <g class="blades" :class="{fast:right}">
            <path v-for="b in 4" :key="b" d="M0 0V-34H10V-10H0Z" :transform="'rotate('+(90*b+24)+')'" fill="#fffdf0" stroke="#91673f" stroke-width="1.7"/>
          </g>
          <circle r="5" fill="#ffad38" stroke="#784f34" stroke-width="2"/>
        </g>
        <g v-for="(xy,i) in [[291,94],[324,94],[307,68]]" :key="i" :transform="'translate('+xy.join(' ')+')'">
          <path d="M0 3L-9 -4H8L4 3C26 26 10 27 0 27S-21 24 0 3" :fill="right?'#ffce66':'#f2c181'" stroke="#965b32" stroke-width="1.5"/>
          <path d="M-4 3H5M0 10v12m-4-9 4 4 4-4M-4 18l4 4 4-4" stroke="#9e6332" stroke-width="2" fill="none"/>
        </g>
      </g>
      <g v-else>
        <path v-for="x in [42,318]" :key="x" :transform="'translate('+x+' 73)'" d="M7 -24L-16 3H-4L-9 23L15 -6H4Z" fill="#ffe664" stroke="#d48827" stroke-width="2"/>
      </g>
      <g transform="translate(180 66)">
        <path d="M-63 -28V-54M63 -28V-54" stroke="#785533" stroke-width="3"/>
        <rect x="-93" y="-39" width="186" height="71" rx="14" fill="#a86639"/>
        <rect x="-93" y="-43" width="186" height="71" rx="14" fill="#f6b55b" stroke="#94552e" stroke-width="2"/>
        <rect x="-86" y="-36" width="172" height="57" rx="10" fill="#fff8d8"/>
        <circle v-for="x in [-63,63]" :key="x" :cx="x" cy="-38" r="2.8" fill="#875631"/>
        <text :y="rewrite?-13:1" :style="{fontSize:(rewrite?16:formulaSize)+'px'}">{{ visual.formula }}</text>
        <text v-if="rewrite" data-rewrite y="11" fill="#007266" style="font-size:15px">= {{rewrite}}</text>
        <rect x="-55" y="35" width="110" height="28" rx="14" :fill="accent"/>
        <text y="55" fill="white" style="font-size:17px">= {{ choice ?? '？' }}</text>
      </g>
    </g>

    <g v-else-if="visual.type==='shop'">
      <path d="M39 21V123M321 21V123" stroke="#8a5534" stroke-width="8"/>
      <rect x="22" y="90" width="316" height="35" rx="7" fill="#f9bc69" stroke="#9e6138" stroke-width="2"/>
      <g v-for="(name,i) in fruit" :key="i" :transform="'translate('+(180+(i-(fruit.length-1)/2)*(kind===0?129:92))+' 65)'">
        <ellipse cy="21" rx="28" ry="5" fill="#9a692f" opacity=".24"/>
        <g v-if="kind===0">
          <path v-if="i===0" d="M0 -10C-27 -20 -22 25 -5 19Q0 17 6 19C25 22 24 -23 0 -10" fill="#ff7050" stroke="#ae4431" stroke-width="2"/>
          <path v-else d="M0 -16C-10 -16 -6 -7 -14 2C-29 24 19 27 16 9C14 2 7 -16 0 -16" fill="#f7df5e" stroke="#ac8f27" stroke-width="2"/>
          <path d="M0 -10Q2 -18 -3 -23" stroke="#7f572e" stroke-width="3" fill="none"/>
          <path d="M1 -16Q16 -15 14 -24Q3 -25 1 -16" fill="#2f9863"/>
          <ellipse cx="-9" cy="2" rx="3" ry="4" fill="#fff5cc" opacity=".8"/>
        </g>
        <g v-else-if="kind===1">
          <g v-if="i===0">
            <rect x="-25" y="-12" width="50" height="32" rx="4" fill="#4fbd87" stroke="#366760" stroke-width="2"/>
            <rect x="-20" y="-7" width="40" height="22" rx="3" fill="#d9f6ae"/>
            <text y="10" fill="#246650">¥</text>
          </g>
          <g v-else-if="i===1">
            <circle cy="3" r="17" fill="#ffac31" stroke="#cc6f28" stroke-width="2"/>
            <path d="M0 -13Q-14 -9 -12 -20Q-1 -22 0 -13" fill="#269479"/>
            <path d="M-9 2Q-8 -3 -5 -4" stroke="#fff7cd" stroke-width="3" fill="none"/>
          </g>
          <g v-else>
            <ellipse cy="3" rx="22" ry="18" fill="#7fcb63" stroke="#397746" stroke-width="2"/>
            <path d="M-9 -13Q-22 3 -9 19M0 -14Q-6 3 0 20M8 -14Q21 4 8 19" fill="none" stroke="#398557" stroke-width="3"/>
          </g>
        </g>
        <g v-else>
          <path d="M0 -11Q-4 -20 11 -19L15 -13Q5 -8 0 -11" fill="#419661"/>
          <circle v-for="(pt,j) in [[-10,-4],[0,-6],[10,-4],[-5,5],[5,5],[0,14]]" :key="j" :cx="pt[0]" :cy="pt[1]" r="6" :fill="j%2?'#9a72bd':'#b88dd7'" stroke="#6c4892"/>
        </g>
        <rect x="-42" y="29" width="84" height="27" rx="6" fill="#fff6d8" :stroke="kind===2 && pricePair[i]?accent:'#ad6b3b'" :stroke-width="kind===2 && pricePair[i]?3:1"/>
        <text y="47" class="sm">{{ labels[i] }}</text>
        <text y="74" class="sm">{{ name }}</text>
      </g>
      <g v-for="n in 10" :key="n" :transform="'translate('+(20+(n-1)*32)+' 0)'">
        <path d="M0 9H32V23Q16 37 0 23Z" :fill="n%2?'#f5684f':'#fff8dd'"/>
        <path d="M0 9H32V16H0Z" fill="#f5ac67" opacity=".3"/>
      </g>
      <g v-if="picked">
        <rect x="114" y="5" width="132" height="29" rx="12" :fill="accent"/>
        <text x="180" y="25" fill="#fff" class="sm">{{ ['合计','找回','两盒共'][kind] }} {{ choice }} 元</text>
      </g>
    </g>

    <g v-else-if="visual.type==='cake'">
      <g v-if="kind===2">
        <g fill="#ff93a2" stroke="#ad4f65" stroke-width="2">
          <path d="M57 76Q-13 19 35 23Q53 28 57 76M55 76Q96 8 101 37Q105 50 55 76"/>
          <path d="M57 76H312L298 86L313 97H60Z"/>
          <circle cx="55" cy="77" r="9"/>
        </g>
        <path d="M66 86H295" stroke="#fff0cb" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="M68 105V111H304V105M197 105V111" fill="none" stroke="#244662" stroke-width="2"/>
        <text x="130" y="128">{{ labels[0] }}</text><text x="250" y="128" class="sm">{{ labels[1] }} × {{labels[2]}}</text>
        <rect x="110" y="20" width="174" height="34" rx="15" fill="#fff4e3"/>
        <text x="197" y="42" :fill="accent">剩 {{ choice ?? '？' }} 厘米</text>
      </g>
      <g v-else>
        <path d="M79 66L85 44H123L132 66L134 109H73Z" fill="#f9ebc2" stroke="#a6794f" stroke-width="2"/>
        <path d="M78 73H131M76 96H132M82 46H126" stroke="#ff8c6e" stroke-width="6"/>
        <use :href="refId('berry')" transform="translate(104 83) scale(.77)"/>
        <path d="M45 109H163" stroke="#ab6942" stroke-width="6"/>
        <rect x="59" y="106" width="91" height="30" rx="9" fill="#fffcdf" stroke="#ae6939" stroke-width="2"/>
        <text x="104" y="126">{{ labels[0] }}</text>
        <text v-if="kind===0" x="182" y="81" style="font-size:24px" :fill="accent">+</text>
        <text v-else x="182" y="65" class="sm">{{ labels[1] }}</text>
        <g :transform="kind===0?'translate(258 87)':'translate(258 94) scale(.75)'">
          <path d="M-27 -15L-18 -34H18L27 -15L30 20H-30Z" fill="#ffeeac" stroke="#bb6e32" stroke-width="2.4"/>
          <path d="M-24 -12H24M-21 -33H21" stroke="#ef8267" stroke-width="6"/>
          <use :href="refId('berry')" y="1"/>
        </g>
        <rect x="212" y="106" width="94" height="30" rx="9" fill="#fffcdf" stroke="#ae6939" stroke-width="2"/>
        <text x="259" y="126">{{ labels[kind===0?1:2] }}</text>
        <rect x="93" y="6" width="175" height="29" rx="12" fill="#fff7dd"/>
        <text x="180" y="26" :fill="accent">{{ kind===0?'合计':'分成' }} {{ choice ?? '？' }} {{ q.unit }}</text>
      </g>
    </g>

    <g v-else-if="visual.type==='build'">
      <rect x="30" y="5" width="300" height="134" rx="13" fill="#fcd79b" stroke="#a86635" stroke-width="2"/>
      <rect x="36" y="11" width="288" height="122" rx="9" fill="#fff9e5"/>
      <g v-if="kind===1">
        <path :d="triangle.path" fill="#b5e3e0" stroke="#316a88" stroke-width="2.5"/>
        <path v-for="(d,i) in triangle.sectors" :key="i" :d="d" :fill="i===2?accent:'#ffc554'" stroke="#316a88" stroke-width="1.3"/>
        <text :x="triangle.left-21" y="103">{{ v[0] }}°</text>
        <text :x="triangle.right+32" y="103" class="sm">大 {{ v[1] }}°</text>
        <text :x="triangle.x" :y="Math.max(24,triangle.y-5)" :fill="accent">{{ choice ?? '？' }}°</text>
        <text x="180" y="126" class="sm" :fill="accent">{{ picked ? '三个角合计 '+(v[0]*2+v[1]+amount)+'°' : '三角形的内角' }}</text>
      </g>
      <g v-else :transform="'translate('+(159-board.w/2)+' '+(71-board.h/2)+')'">
        <rect :width="board.w" :height="board.h" fill="#d3ede8"/>
        <rect v-if="kind===2 && picked" :width="board.w*fillRatio" :height="board.h" :fill="accent" opacity=".6"/>
        <g v-if="kind===2" stroke="#74b4b3" stroke-width=".8">
          <path v-for="x in board.cols-1" :key="'x'+x" :d="'M'+x*board.unit+' 0v'+board.h"/>
          <path v-for="y in v[1]-1" :key="'y'+y" :d="'M0 '+y*board.unit+'h'+board.w"/>
        </g>
        <rect :width="board.w" :height="board.h" fill="none" stroke="#317590" stroke-width="2"/>
        <rect v-if="kind===0" :width="board.w" :height="board.h" fill="none" :stroke="picked?accent:'#f3a02c'" stroke-width="4"
              pathLength="100" :stroke-dasharray="picked?(100*fillRatio)+' 100':'2 2'"/>
        <path v-if="kind===0" :d="'M'+(board.w-board.gap)/2+' '+board.h+'h'+board.gap" stroke-width="5" stroke="#fff9e5" style="stroke-linecap:butt"/>
        <text :x="board.w/2" y="-5">{{kind===0?labels[0]:right?(v[0]/2-v[1])+' 米':'长 ？'}}</text>
        <text :x="board.w/2" :y="board.h+17" class="sm">{{kind===0?labels[2]:labels[0]}}</text>
        <text :x="board.w+6" :y="board.h/2+4" style="text-anchor:start">{{ labels[1] }}</text>
      </g>
    </g>

    <g v-else-if="visual.type==='dock'">
      <path d="M0 91Q51 87 126 94T254 93L360 90V126Q360 144 342 144H18Q0 144 0 126Z" fill="#33b7d0"/>
      <path d="M0 122Q43 115 89 124T200 122T360 126V129Q360 144 342 144H18Q0 144 0 126Z" fill="#2698bd"/>
      <path d="M277 77H360V90H277ZM290 90H304V113H290ZM335 90H349V108H335Z" fill="#d39859" stroke="#805037" stroke-width="2"/>
      <path d="M290 83h1m22 0h1m23 0h1" stroke="#805037" stroke-width="3"/>
      <rect x="255" y="15" width="99" height="55" rx="8" fill="#fff3cb" stroke="#996033" stroke-width="2"/>
      <text x="304" y="35" class="sm">{{ kind===1?'可发余货':'码头余货' }}</text><text x="304" y="59" :fill="accent" style="font-size:20px">{{ picked ? crates.left : '？' }}</text>
      <g class="moving" :style="{transform:right?'translateX(-10px)':'translateX(0)'}">
        <path d="M23 87V48H51V87Z" fill="#fff8d6" stroke="#356183" stroke-width="2"/>
        <path d="M19 49V43H55V49ZM26 42V30H35V42Z" fill="#ef7250" stroke="#8a4531" stroke-width="1.5"/>
        <path d="M27 54H47V66H27Z" fill="#428da0"/>
        <path d="M15 86H227L237 79H258L238 106Q235 111 228 111H35Q28 111 24 104Z" fill="#215679" stroke="#24425a" stroke-width="2"/>
        <path d="M25 103H240L232 111H34Z" fill="#f17452"/>
        <path d="M45 95H209" stroke="#fff7d3" stroke-width="2.5" stroke-dasharray="4 10"/>
        <!-- Show the actual count in each crate. A battery per pixel would be unreadable at this capacity. -->
        <g v-if="!canPack">
          <g v-for="box in picked ? crates.count : 1" :key="box" :transform="'translate('+(56+(box-1)%5*35)+' '+(60-Math.floor((box-1)/5)*28)+')'">
            <rect width="32" height="25" rx="4" fill="#ffd283" stroke="#8c572a" stroke-width="1.5"/>
            <rect x="2" width="28" height="3" rx="1" :fill="box*crates.cap<=crates.shipped?'#168277':'#ff853d'"/>
            <text x="16" y="18">{{ picked ? Math.min(crates.cap, Math.max(0, crates.shipped - (box-1)*crates.cap)) : crates.cap }}</text>
          </g>
        </g>
        <g v-else>
          <g v-for="n in 10" :key="n" :transform="'translate('+(55+(n-1)%5*37)+' '+(27+Math.floor((n-1)/5)*30)+')'"
             class="pack" role="button" tabindex="0" :aria-pressed="n===amount" :aria-label="(kind===2?'剩下':'装入')+n+q.unit"
             @click.stop="emit('pack',n)" @keydown.enter.stop.prevent="emit('pack',n)" @keydown.space.stop.prevent="emit('pack',n)">
            <rect width="37" height="30" fill="transparent"/>
            <rect x="1.5" y="1" width="34" height="27" rx="5" :fill="n===amount?'#14617c':n<amount?'#ffd283':'#fff8dc'" stroke="#835235" stroke-width="1.5"/>
            <text x="18.5" y="20" :fill="n===amount?'white':shadow">{{ n }}</text>
          </g>
        </g>
      </g>
      <path d="M5 114h53m6 0h12m119 0h50m28 12h54m7 0h14" stroke="#ddffff" stroke-width="2.5"/>
      <rect x="31" y="3" width="210" height="24" rx="10" fill="#fff9df"/>
      <text x="136" y="20" class="sm">{{ labels.join('　·　') }}</text>
      <text x="133" y="136" fill="white" class="sm">{{ picked?'已装 '+crates.shipped+' 节　·　用了 '+crates.count+' 箱':'样箱容量 '+crates.cap+' 节' }}</text>
    </g>

    <g v-else-if="visual.type==='star' && kind!==2">
      <g v-for="n in [0,100,200,300]" :key="n">
        <path :d="'M51 '+chartY(n)+'h254'" stroke="#d4f1ff" stroke-width=".8" :opacity="n===0?1:.39"/>
        <text x="37" :y="chartY(n)+4" class="sm" fill="#f3f5f7">{{ n }}</text>
      </g>
      <text x="45" y="22" fill="#fcf6d2" class="sm">颗</text>
      <g v-for="(n,i) in v" :key="i">
        <rect :x="70+i*85" :y="chartY(n)" width="42" :height="116-chartY(n)" rx="4" :fill="['#67e1d5','#ffbd74','#d2b7fd'][i]"/>
        <text :x="91+i*85" :y="chartY(n)-5" fill="#fff7de">{{ n }}</text>
        <text :x="91+i*85" y="134" fill="#ffffff" class="sm">{{ labels[i] }}</text>
      </g>
      <path v-if="picked && kind===1" :d="'M51 '+chartY(Math.min(400,amount))+'h254'" stroke="#fff6b2" stroke-dasharray="6 4" stroke-width="2"/>
      <path v-if="picked && kind===0" :d="'M301 '+chartY(Math.min(...v))+'h9v-'+(Math.min(amount,390-Math.min(...v))*.256)+'h-9'" fill="none" stroke="#fff3a9" stroke-width="2.2"/>
      <text v-if="picked && kind===0 && amount+Math.min(...v)>390" x="332" y="74" class="sm" fill="#ffefc4">超出</text>
    </g>
    <g v-else>
      <rect x="45" y="38" width="86" height="79" rx="9" fill="#24516f" stroke="#7ce7db" stroke-width="1.7"/>
      <rect x="142" y="38" width="173" height="79" rx="9" fill="#3d4e74" stroke="#ffe4a7" stroke-width="1.7"/>
      <text x="88" y="29" fill="#91f3e3">万级</text>
      <text x="228" y="29" fill="#ffdea1">个级</text>
      <g v-for="(n,i) in ['十万','万','千','百','十','个']" :key="i" :transform="'translate('+(67+i*43+(i>1?11:0))+' 0)'">
        <text y="61" fill="#fff9df" class="sm">{{ n }}</text>
        <rect x="-17" y="70" width="34" height="39" fill="#fff9e9" rx="6" />
        <text y="98" style="font-size:21px" :fill="picked?accent:'#6f8596'">{{ digits[i] }}</text>
      </g>
      <text x="180" y="136" class="sm" fill="#ffefc4">{{ labels.join('　+　') }}</text>
    </g>
  </svg>
</template>

<style scoped>
.math-art{display:block;width:100%;height:100%;max-height:190px;min-width:0;overflow:visible;font-size:14px;font-weight:800;text-anchor:middle;stroke-linecap:round;stroke-linejoin:round;fill:#183c56;font-variant-numeric:tabular-nums}
.math-art .sm{font-size:12.5px}
.pack{cursor:pointer;touch-action:manipulation}
.pack:hover rect:last-of-type,.pack:focus-visible rect:last-of-type{stroke:#0a4979;stroke-width:2.5}
.moving{transition:transform .55s cubic-bezier(.2,.6,.4,1)}
.blades{animation:spin 18s linear infinite}
.blades.fast{animation-duration:3.5s}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.moving{transition:none}.blades{animation:none}}
</style>
