// Energy won from a reward may exceed the bar. The cap limits the timed refill only.
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.window = { addEventListener() {}, dispatchEvent() {}, localStorage: globalThis.localStorage }

let now = new Date(2026, 11, 30, 12).getTime()
Date.now = () => now
const HALF_HOUR = 30 * 60 * 1000

const core = await import('../src/data/core.js')
const { stats } = core
assert.equal(stats.energy, core.MAX_ENERGY)

stats.energy += 5
core.useEnergy()
assert.equal(stats.energy, 9, 'a lesson costs 1, not the whole reward')
now += 10 * HALF_HOUR
core.refreshEnergy()
assert.equal(stats.energy, 9, 'time neither adds to nor removes a surplus')
assert.equal(core.getEnergyRefillTime(), null)

core.saveProgress()
const reloaded = await import('../src/data/core.js?reload')
assert.equal(reloaded.stats.energy, 9, 'the surplus survives a restart')

while (stats.energy > 3) core.useEnergy()
now += HALF_HOUR
core.refreshEnergy()
assert.equal(stats.energy, 4, 'the timed refill still works below the cap')
now += 20 * HALF_HOUR
core.refreshEnergy()
assert.equal(stats.energy, core.MAX_ENERGY, 'the timed refill still stops at the cap')
console.log('energy rewards: ok')
