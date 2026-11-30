export const tiers = [
  { name: 'S', cost: 2100, label: 'The showstoppers' },
  { name: 'A', cost: 1300, label: 'Something special' },
  { name: 'B', cost: 800, label: 'Little luxuries' },
  { name: 'C', cost: 500, label: 'Happy surprises' },
  { name: 'D', cost: 300, label: 'Stocking stuffers' },
] as const
export type Tier = typeof tiers[number]['name']
export type Redemption = { tier: Tier; cost: number; paid: number }
export type Player = { name: string; starting: number; history: Redemption[] }
export const playerNames = ['Tyler', 'Amy', 'Brody', 'Grace']
export const freshPlayers = (): Player[] => playerNames.map(name => ({ name, starting: 0, history: [] }))
export const balance = (player: Player) => player.starting - player.history.reduce((sum, gift) => sum + gift.paid, 0)
export function redeem(player: Player, tier: Tier): Player {
  const cost = tiers.find(t => t.name === tier)!.cost
  const remaining = balance(player)
  if (remaining >= cost || (tier === 'D' && (remaining === 100 || remaining === 200))) {
    return { ...player, history: [...player.history, { tier, cost, paid: Math.min(cost, remaining) }] }
  }
  return player
}
export type Combination = { counts: number[]; bonus: number }
// Unordered combinations; stop at five because the UI only shows at most four.
export function suggestions(credits: number): Combination[] {
  if (!Number.isInteger(credits) || credits <= 0 || credits % 100 !== 0) return []
  const found: Combination[] = []
  function visit(index: number, remaining: number, counts: number[]) {
    if (found.length > 4) return
    if (index === 4) {
      const d = Math.ceil(remaining / 300)
      found.push({ counts: [...counts, d], bonus: d * 300 - remaining })
      return
    }
    for (let n = Math.floor(remaining / tiers[index].cost); n >= 0; n--) {
      visit(index + 1, remaining - n * tiers[index].cost, [...counts, n])
      if (found.length > 4) return
    }
  }
  visit(0, credits, [])
  return found.length <= 4 ? found : []
}
const STORAGE_KEY = 'tech-the-halls.v1'
export function loadPlayers(): Player[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (!Array.isArray(saved) || saved.length !== 4) return freshPlayers()
    return playerNames.map((name, i) => {
      const p = saved[i]
      if (p?.name !== name || !Number.isInteger(p.starting) || p.starting < 0 || p.starting > 99900 || p.starting % 100 || !Array.isArray(p.history)) throw new Error('Invalid save')
      let validated: Player = { name, starting: p.starting, history: [] }
      for (const gift of p.history) {
        if (!tiers.some(t => t.name === gift.tier)) throw new Error('Invalid tier')
        const next = redeem(validated, gift.tier)
        const actual = next.history.at(-1)
        if (next === validated || actual?.paid !== gift.paid || actual?.cost !== gift.cost) throw new Error('Invalid history')
        validated = next
      }
      return validated
    })
  } catch { return freshPlayers() }
}
export function savePlayers(players: Player[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(players)); return true } catch { return false }
}
