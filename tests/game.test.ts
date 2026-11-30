import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balance, redeem, suggestions, tiers, type Player } from '../src/game.ts'
const player = (starting: number): Player => ({ name: 'Tyler', starting, history: [] })
test('tiers deduct their exact value and unaffordable gifts do nothing', () => {
  for (const tier of tiers) {
    assert.equal(balance(redeem(player(4200), tier.name)), 4200 - tier.cost)
    const short = player(tier.cost - 100)
    if (tier.name !== 'D') assert.equal(redeem(short, tier.name), short)
  }
})
test('only 100 or 200 can round up, only to D, and zero cannot buy another gift', () => {
  for (const credits of [100, 200]) {
    const result = redeem(player(credits), 'D')
    assert.equal(balance(result), 0)
    assert.equal(result.history[0].paid, credits)
    assert.equal(result.history[0].cost, 300)
    assert.equal(redeem(result, 'D'), result)
    assert.equal(redeem(player(credits), 'C').history.length, 0)
  }
  const empty = player(0)
  assert.equal(redeem(empty, 'D'), empty)
})
test('the handoff lower-tier scenario finishes with a legal 100 credit round-up', () => {
  let p = player(3100)
  for (const tier of ['B', 'B', 'B', 'C', 'D'] as const) p = redeem(p, tier)
  assert.equal(balance(p), 0)
  assert.equal(p.history.at(-1)?.paid, 200)
  assert.equal(balance({ ...p, history: p.history.slice(0, -1) }), 200)
})
test('suggestions match an independent exhaustive enumeration through all game balances', () => {
  for (let credits = 100; credits <= 4200; credits += 100) {
    const expected: string[] = []
    for (let s = 0; s <= 2; s++) for (let a = 0; a <= 3; a++)
      for (let b = 0; b <= 5; b++) for (let c = 0; c <= 8; c++)
        for (let d = 0; d <= 14; d++) {
          const total = s * 2100 + a * 1300 + b * 800 + c * 500 + d * 300
          const excess = total - credits
          if (excess === 0 || ((excess === 100 || excess === 200) && d > 0)) expected.push([s, a, b, c, d].join(','))
        }
    const actual = suggestions(credits).map(way => way.counts.join(',')).sort()
    assert.deepEqual(actual, expected.length > 4 ? [] : expected.sort(), `balance ${credits}`)
  }
})
test('suggestions stay small, include round-up, and show four ways and hide at five or more', () => {
  assert.equal(suggestions(0).length, 0)
  assert.deepEqual(suggestions(100), [{ counts: [0, 0, 0, 0, 1], bonus: 200 }])
  assert.equal(suggestions(800).length, 3)
  assert.equal(suggestions(1000).length, 4)
  assert.equal(suggestions(1300).length, 0)
})
