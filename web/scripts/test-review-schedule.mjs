// Missed questions return after 1, 3 and 7 days, stay in their own language,
// and survive the upgrade from the older saved format.
import assert from 'node:assert/strict'
import { dayStart, dueReviews, migrateReviews, recordMiss, recordReviewPass, reviewForecast, REVIEW_LIMIT } from '../src/data/reviewSchedule.js'

const at = (day, hour = 21) => new Date(2026, 11, day, hour).getTime()
const q = { lang: 'python', nodeId: 3, exerciseIndex: 2, exerciseType: 'trace' }

let list = recordMiss([], q, at(1))
assert.equal(dueReviews(list, 'python', at(1, 23)).length, 0, 'not due the same evening')
assert.equal(dueReviews(list, 'python', at(2, 0)).length, 1, 'due from the next midnight')
assert.equal(dueReviews(list, 'java', at(2)).length, 0, 'never leaks into another language')
list = recordReviewPass(list, q, at(2))
assert.deepEqual([4, 5].map(d => dueReviews(list, 'python', at(d)).length), [0, 1])
list = recordReviewPass(list, q, at(5))
assert.deepEqual([11, 12].map(d => dueReviews(list, 'python', at(d)).length), [0, 1])
const again = recordMiss(list, q, at(12))
assert.equal(again.length, 1); assert.equal(again[0].attempts, 2)
assert.equal(dueReviews(again, 'python', at(13)).length, 1, 'a miss starts over')
assert.deepEqual(recordReviewPass(list, q, at(12)), [], 'the third pass retires it')
assert.deepEqual(recordReviewPass(again, { ...q, lang: 'java' }, at(13)), again)

// Real older rows: one per day, no language, no due date.
const old = [{ nodeId: 3, exerciseIndex: 2, exerciseType: 'trace', date: 'Mon', attempts: 1, lastSeen: at(1) },
    { nodeId: 3, exerciseIndex: 2, exerciseType: 'trace', date: 'Tue', attempts: 2, lastSeen: at(2) },
    { nodeId: 4, exerciseIndex: 0, exerciseType: 'bug', date: 'Tue', attempts: 1, lastSeen: at(2) }, null, { nodeId: 5 }]
const up = migrateReviews(old, 'java', at(3))
assert.deepEqual(up.map(r => [r.lang, r.nodeId, r.attempts]), [['java', 3, 3], ['java', 4, 1]])
assert.equal(dueReviews(up, 'java', at(3)).length, 2, 'nothing is lost and all are due now')
assert.deepEqual(migrateReviews(up, 'python', at(4)), up, 'upgrading twice changes nothing')
assert.deepEqual(migrateReviews({}, 'python', at(4)), [])

assert.deepEqual(reviewForecast(recordMiss([], q, at(1)), 'python', at(1), 4), [0, 1, 1, 1])
let many = []
for (let i = 0; i < REVIEW_LIMIT + 5; i++) many = recordMiss(many, { ...q, exerciseIndex: i }, at(1) + i)
assert.equal(many.length, REVIEW_LIMIT); assert.equal(many[0].exerciseIndex, 5)
assert.equal(new Date(dayStart(at(31), 1)).getFullYear(), 2027)

// The app's own functions, against storage and the native bridge.
const store = new Map(), sent = []
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.window = { addEventListener() {}, dispatchEvent() {}, location: { search: '' }, RheoNative: { postMessage: m => sent.push(JSON.parse(m)) } }
const core = await import('../src/data/core.js')
await core.loadLanguageBank('python')
await core.loadLanguageBank('java')
core.setActiveLanguage('python')
const node = core.journeyNodes[0].id
core.trackWrongAnswer(node, 0, 'trace')
assert.equal(core.getWeakExercises().length, 0)
const plan = sent.filter(m => m.action === 'reviewPlan').at(-1)
assert.deepEqual(plan.counts.slice(0, 3), [0, 1, 1])
const saved = JSON.parse(store.get('rheo_weak_questions')); saved[0].due = 0
store.set('rheo_weak_questions', JSON.stringify(saved))
assert.equal(core.buildReviewExercises('python')[0]._exerciseIndex, 0)
core.setActiveLanguage('java')
assert.equal(core.getWeakExercises().length, 0)
core.setActiveLanguage('python')
core.passReview(node, 0)
assert.equal(core.getWeakExercises().length, 0)
assert.equal(JSON.parse(store.get('rheo_weak_questions'))[0].step, 1)
store.set('rheo_weak_questions', JSON.stringify([{ lang: 'python', nodeId: node, exerciseIndex: 9999, step: 0, due: 0 }]))
assert.equal(core.getWeakExercises().length, 0, 'a question that no longer exists is not offered')
console.log('Review schedule, upgrade, language and reminder plan checks passed')

// Every answerable question must reopen in review as the lesson showed it.
// Older complexity cards have no options until they are normalised, which crashed the screen.
let legacy = 0
for (const lang of ['python', 'java', 'javascript']) {
    await core.loadLanguageBank(lang)
    core.setActiveLanguage(lang)
    for (const { id } of core.journeyNodes) {
        for (const ex of core.getExercisesForNode?.(id, lang) ?? []) {
            store.set('rheo_weak_questions', JSON.stringify(recordMiss([], { lang, nodeId: id, exerciseIndex: ex._exerciseIndex, exerciseType: ex.type }, 0)))
            const [review] = core.buildReviewExercises(lang)
            assert.deepEqual([review.options, review.correct], [ex.options, ex.correct], `${lang}:${id}:${ex._exerciseIndex}`)
            if (ex.type === 'complexity') { assert.ok(Array.isArray(review.options)); legacy++ }
        }
    }
}
assert.ok(legacy >= 55, `complexity cards covered: ${legacy}`)
