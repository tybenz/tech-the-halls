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
const giftCount = (counts: number[]) => counts.reduce((sum, count) => sum + count, 0)
// Prefer more expensive tiers when average cost is tied.
function compareTiers(a: number[], b: number[]) {
  for (let i = 0; i < tiers.length; i++) {
    if (a[i] !== b[i]) return b[i] - a[i]
  }
  return 0
}
export function suggestions(credits: number): Combination[] {
  if (!Number.isInteger(credits) || credits <= 0 || credits > 99900 || credits % 100 !== 0) return []
  // Keep the four fewest-gift combinations at each exact credit total.
  // Processing tiers in order prevents permutations from counting as new options.
  const units = credits / 100
  const exact: number[][][] = Array.from({ length: units + 1 }, () => [])
  exact[0] = [[0, 0, 0, 0, 0]]
  tiers.forEach((tier, index) => {
    const cost = tier.cost / 100
    for (let total = cost; total <= units; total++) {
      const added = exact[total - cost].map(counts =>
        counts.map((count, i) => count + (i === index ? 1 : 0)))
      exact[total] = [...exact[total], ...added]
        .sort((a, b) => giftCount(a) - giftCount(b) || compareTiers(a, b))
        .slice(0, 4)
    }
  })
  const candidates: Combination[] = exact[units].map(counts => ({ counts, bonus: 0 }))
  // Reserve 200 or 100 credits for the final D; the earlier gifts must be fully affordable.
  for (const bonus of [100, 200]) {
    const prefix = units - (300 - bonus) / 100
    if (prefix < 0) continue
    for (const counts of exact[prefix]) {
      candidates.push({ counts: counts.map((n, i) => n + (i === 4 ? 1 : 0)), bonus })
    }
  }
  return candidates.sort((a, b) =>
    (credits + b.bonus) * giftCount(a.counts) - (credits + a.bonus) * giftCount(b.counts)
    || compareTiers(a.counts, b.counts)
  ).slice(0, 4)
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
