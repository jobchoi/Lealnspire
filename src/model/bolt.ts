// BOLT1 로봇 볼트 길찾기: 절대 방향(위·아래·왼쪽·오른쪽)으로 움직이는 미로. 퍼즐 실행기(앞으로·회전)와 분리한다.
export const boltDirections = ['up', 'down', 'left', 'right'] as const
export type BoltDirection = typeof boltDirections[number]
export type BoltMove = { id: number; type: BoltDirection }
export type BoltRepeat = { id: number; type: 'repeat'; count: number; body: BoltBlock[] }
export type BoltBlock = BoltMove | BoltRepeat
export type BoltLevel = { map: string[]; best: number; repeat?: true }
export type BoltPos = { row: number; col: number }
export type BoltFrame = { pos: BoltPos; facingLeft: boolean; batteries: string[]; blockId: number; parents: number[]; event: 'move' | 'battery' | 'locked' | 'crash' | 'goal' }
export type BoltRun = { start: BoltPos; batteries: string[]; frames: BoltFrame[]; result: 'success' | 'crash' | 'batteries' | 'notThere' | 'tooLong' }
export type BoltRecord = { version: 1; last: number; stars: Record<string, number>; programs: Record<string, BoltBlock[]>; code: boolean; lang: 'py' | 'js'; fast: boolean }

export const boltLimits = { blocks: 40, depth: 2, minCount: 2, maxCount: 9, steps: 1000 }

// # 상자, S 출발, G 기지, B 배터리(모두 모아야 기지 문이 열림)
export const boltLevels: BoltLevel[] = [
  { map: ['#######', '#S...G#', '#######'], best: 4 },
  { map: ['######', '#S####', '#.####', '#...G#', '######'], best: 5 },
  { map: ['#######', '#...###', '#.#.###', '#S#..G#', '#######'], best: 8 },
  { map: ['#######', '#G.####', '##.####', '##...S#', '#######'], best: 6 },
  { map: ['######', '#S..G#', '#.####', '#B####', '######'], best: 7 },
  { map: ['#######', '#B...B#', '#.#.#.#', '#.#S#.#', '#G#####'], best: 11 },
  { map: ['##########', '#S......G#', '##########'], best: 2, repeat: true },
  { map: ['######', '#S####', '#..###', '##..##', '###..#', '####G#', '######'], best: 4, repeat: true },
  { map: ['#######', '#B...B#', '#.###.#', '#.###.#', '#S###G#', '#######'], best: 6, repeat: true },
  { map: ['#########', '#S.B.B.B#', '#######.#', '#G.B.B..#', '#########'], best: 6, repeat: true },
]
const delta: Record<BoltDirection, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }
const cellKey = (row: number, col: number) => `${row},${col}`

export function countBolt(program: BoltBlock[]): number {
  return program.reduce((sum, block) => sum + 1 + (block.type === 'repeat' ? countBolt(block.body) : 0), 0)
}
export function boltStars(blocks: number, best: number): number { return blocks <= best ? 3 : blocks <= best + 3 ? 2 : 1 }

/** 블록이 들어 있는 목록과 자리, 감싼 반복들(바깥부터) */
export function locateBolt(program: BoltBlock[], id: number, parents: number[] = []): { list: BoltBlock[]; index: number; parents: number[] } | undefined {
  const index = program.findIndex(block => block.id === id)
  if (index >= 0) return { list: program, index, parents }
  for (const block of program) {
    if (block.type !== 'repeat') continue
    const found = locateBolt(block.body, id, [...parents, block.id])
    if (found) return found
  }
  return undefined
}
export function nextBoltId(program: BoltBlock[]): number {
  return program.reduce((max, block) => Math.max(max, block.id, block.type === 'repeat' ? nextBoltId(block.body) - 1 : 0), 0) + 1
}

export function scanBolt(level: BoltLevel): { start: BoltPos; batteries: string[] } {
  let start: BoltPos = { row: 0, col: 0 }
  const batteries: string[] = []
  level.map.forEach((line, row) => Array.from(line).forEach((cell, col) => {
    if (cell === 'S') start = { row, col }
    if (cell === 'B') batteries.push(cellKey(row, col))
  }))
  return { start, batteries }
}

export function runBolt(level: BoltLevel, program: BoltBlock[]): BoltRun {
  const { start, batteries } = scanBolt(level)
  const frames: BoltFrame[] = []
  let pos = start, facingLeft = false, left = batteries
  let result: BoltRun['result'] | undefined
  const walk = (list: BoltBlock[], parents: number[]): void => {
    for (const block of list) {
      if (block.type === 'repeat') {
        for (let i = 0; i < block.count && !result; i++) walk(block.body, [...parents, block.id])
      } else {
        const [dr, dc] = delta[block.type]
        const row = pos.row + dr, col = pos.col + dc
        const cell = level.map[row]?.[col]
        if (block.type === 'left') facingLeft = true
        if (block.type === 'right') facingLeft = false
        let event: BoltFrame['event'] = 'move'
        if (cell === undefined || cell === '#') { event = 'crash'; result = 'crash' }
        else {
          pos = { row, col }
          if (left.includes(cellKey(row, col))) { left = left.filter(key => key !== cellKey(row, col)); event = 'battery' }
          if (cell === 'G') {
            event = left.length ? 'locked' : 'goal'
            if (!left.length) result = 'success'
          }
        }
        frames.push({ pos, facingLeft, batteries: left, blockId: block.id, parents, event })
        if (!result && frames.length >= boltLimits.steps) result = 'tooLong'
      }
      if (result) return
    }
  }
  walk(program, [])
  return { start, batteries, frames, result: result ?? (left.length ? 'batteries' : 'notThere') }
}

export type BoltCodeToken = { text: string; kind?: 'keyword' | 'call' | 'number' }
export type BoltCodeLine = { id: number; tokens: BoltCodeToken[] }
const calls: Record<BoltDirection, string> = { up: 'moveUp', down: 'moveDown', left: 'moveLeft', right: 'moveRight' }
export function boltCode(program: BoltBlock[], lang: 'py' | 'js', depth = 0): BoltCodeLine[] {
  const pad = '    '.repeat(depth), py = lang === 'py'
  return program.flatMap((block): BoltCodeLine[] => {
    const { id } = block
    if (block.type !== 'repeat') return [{ id, tokens: [{ text: `${pad}hero.` }, { text: calls[block.type], kind: 'call' }, { text: py ? '()' : '();' }] }]
    const count: BoltCodeToken = { text: String(block.count), kind: 'number' }
    const name = 'ijk'[depth] ?? 'n'
    const head: BoltCodeToken[] = py
      ? [{ text: pad }, { text: 'for', kind: 'keyword' }, { text: ` ${name} ` }, { text: 'in', kind: 'keyword' }, { text: ' ' }, { text: 'range', kind: 'call' }, { text: '(' }, count, { text: '):' }]
      : [{ text: pad }, { text: 'for', kind: 'keyword' }, { text: ' (' }, { text: 'let', kind: 'keyword' }, { text: ` ${name} = 0; ${name} < ` }, count, { text: `; ${name}++) {` }]
    const body = block.body.length ? boltCode(block.body, lang, depth + 1) : py ? [{ id, tokens: [{ text: `${pad}    ` }, { text: 'pass', kind: 'keyword' as const }] }] : []
    return [{ id, tokens: head }, ...body, ...(py ? [] : [{ id, tokens: [{ text: `${pad}}` }] }])]
  })
}

export const emptyBoltRecord = (): BoltRecord => ({ version: 1, last: 0, stars: {}, programs: {}, code: true, lang: 'py', fast: false })
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
export function validBoltProgram(value: unknown): value is BoltBlock[] {
  const ids = new Set<number>()
  const valid = (list: unknown, depth: number): boolean => Array.isArray(list) && list.every(block => {
    if (!record(block) || !Number.isSafeInteger(block.id) || Number(block.id) < 1 || ids.has(Number(block.id)) || ids.size >= boltLimits.blocks) return false
    ids.add(Number(block.id))
    if (block.type !== 'repeat') return boltDirections.some(direction => direction === block.type)
    return depth < boltLimits.depth && Number.isInteger(block.count) && Number(block.count) >= boltLimits.minCount && Number(block.count) <= boltLimits.maxCount && valid(block.body, depth + 1)
  })
  return valid(value, 0)
}
/** 손상된 칸만 버리고 나머지는 살린다 */
export function parseBoltRecord(value: unknown): BoltRecord {
  const result = emptyBoltRecord()
  if (!record(value) || value.version !== 1) return result
  boltLevels.forEach((_, index) => {
    const stars = record(value.stars) ? value.stars[index] : undefined
    if (stars === 1 || stars === 2 || stars === 3) result.stars[index] = stars
    const program = record(value.programs) ? value.programs[index] : undefined
    if (validBoltProgram(program)) result.programs[index] = program
  })
  if (Number.isInteger(value.last) && boltLevels[Number(value.last)]) result.last = Number(value.last)
  if (typeof value.code === 'boolean') result.code = value.code
  if (value.lang === 'js') result.lang = 'js'
  if (typeof value.fast === 'boolean') result.fast = value.fast
  return result
}
