// The daily XP goal streak must grow across midnight and end after a missed day.
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.window = { addEventListener() {}, dispatchEvent() {}, localStorage: globalThis.localStorage }

const RealDate = Date
let now = new RealDate(2026, 11, 29, 21).getTime()
globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [now])) }
    static now() { return now }
}
const day = d => { now = new RealDate(2026, 11, 28 + d, 21).getTime() }

const core = await import('../src/data/core.js')
const gems = () => core.stats.gems
let before
for (let d = 1; d <= 5; d++) {
    day(d); before = gems()
    assert.equal(core.getDailyXPGoal().goalStreak, d - 1, `day ${d} starts with the earlier streak`)
    core.updateDailyXPGoal(100)
    assert.equal(core.getDailyXPGoal().goalStreak, d)
    assert.equal(gems() - before, d * 5, `day ${d} bonus`)
}
core.updateDailyXPGoal(100)
assert.equal(core.getDailyXPGoal().goalStreak, 5, 'more XP on one day counts once')
assert.equal(core.getXPMultiplier().goalBonus, 1.5)
day(6); core.updateDailyXPGoal(40)
day(7); assert.equal(core.getDailyXPGoal().goalStreak, 0, 'an unfinished day ends the streak')
core.updateDailyXPGoal(100)
day(9); assert.equal(core.getDailyXPGoal().goalStreak, 0, 'a skipped day ends the streak')
console.log('daily goal streak: ok')
