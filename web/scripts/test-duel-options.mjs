// Options are mixed when a duel starts; the daily round is identical for everyone on a day.
import assert from 'node:assert/strict'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.window = { addEventListener() {}, dispatchEvent() {}, localStorage: globalThis.localStorage }
const core = await import('../src/data/core.js')
const { duelQuestionPool } = await import('../src/data/duel_questions.js')

for (const [lang, pool] of Object.entries(duelQuestionPool)) {
    const key = q => `${q.text}|${q.code || ''}|${[...q.options].sort().join('|')}`
    const right = new Map(pool.map(q => [key(q), q.options[q.correct]]))
    const seen = [0, 0, 0, 0]; let four = 0
    for (let i = 0; i < 4000; i++) for (const q of core.getDuelQuestions(3, 'classic', lang)) {
        assert.equal(q.options[q.correct], right.get(key(q)), `the right answer stays right: ${q.text}`)
        const last = q.options.findIndex(o => /^(all|none|both) (of|a|the)\b/i.test(o))
        assert.ok(last === -1 || last === q.options.length - 1, 'an "All of them" option stays last')
        if (q.options.length === 4) { four++; seen[q.correct]++ }
    }
    for (const n of seen) assert.ok(n / four > 0.18 && n / four < 0.32, `${lang}: positions ${seen.map(x => (x / four).toFixed(2))}`)
    assert.ok(pool.every(q => q.correct < q.options.length))
}
const a = core.getDailyChallenge(), b = core.getDailyChallenge()
assert.deepEqual(a.questions, b.questions, 'the daily order is the same every time that day')
assert.equal(a.completed, false)

const gems = core.stats.gems || 0
core.saveDailyResult(2, 31000)
assert.equal(core.getDailyChallenge().completed, true)
core.saveDailyResult(2, 31000)
assert.equal(core.stats.gems - gems, 5, 'the daily reward is paid once')

const day = new Date(2027, 0, 1, 12), rounds = [{ correct: true, question: 'secret' }, { correct: false, question: 'secret' }, { correct: true, question: 'secret' }]
assert.equal(core.dailyShareText(rounds, 24400, 'tr', day), 'Rheo günün 3 sorusu, 1 Ocak\n🟩🟥🟩 2/3, 24 saniye\nBugün herkese aynı sorular. Sen kaç yaparsın?')
assert.ok(core.dailyShareText(rounds, 24400, 'en', day).includes('January 1') && !core.dailyShareText(rounds, 1, 'en', day).includes('secret'))
console.log('Duel options, daily round, daily reward and share text checks passed')
