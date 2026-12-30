// The first five Python steps must be complete in Turkish, and a translation must never change the answer.
import assert from 'node:assert/strict'
import { exerciseTexts } from '../src/data/exercises_tr.js'
import { localizeExercise } from '../src/data/exerciseLocale.js'
import { pyExercises } from '../src/exercises_python.js'

const FIELDS = ['prompt', 'scenario', 'question', 'hint', 'explanation']
const codeIn = text => (text.match(/`[^`]+`/g) || []).sort()
const used = new Set()
let count = 0
for (const step of [1, 2, 3, 4, 5]) {
    pyExercises[step].forEach((ex, i) => {
        if (ex.type === 'concept') return
        const where = `step ${step} #${i + 1}`
        const before = JSON.stringify(ex)
        const tr = localizeExercise(ex, 'tr')
        count++
        for (const field of FIELDS.filter(f => ex[f])) {
            assert.ok(Object.hasOwn(exerciseTexts, ex[field]), `${where} ${field}: no Turkish text for the current English`)
            assert.notEqual(tr[field], ex[field], where)
            assert.deepEqual(codeIn(tr[field]), codeIn(ex[field]), `${where} ${field}: code in backticks differs`)
            used.add(ex[field])
        }
        ex.options?.forEach((o, j) => {
            const label = o.label ?? o
            if (Object.hasOwn(exerciseTexts, label)) used.add(label)
            else assert.ok(typeof o === 'string', `${where} option ${j}: label not translated`)
            assert.equal(tr.options[j].code, o.code, where)
        })
        ex.pairs?.forEach((p, j) => {
            for (const side of [p.left, p.right]) if (Object.hasOwn(exerciseTexts, side)) used.add(side)
            assert.equal(tr.pairs[j].id, p.id)
        })
        if (ex.pairs) assert.equal(new Set(tr.pairs.map(p => p.right)).size, ex.pairs.length, `${where}: two pairs look the same`)
        for (const key of ['correct', 'correctLine', 'correctOrder', 'correctFill', 'bank', 'code', 'codeParts', 'pieces', 'distractors', 'errorText', 'terminalOutput'])
            assert.deepEqual(tr[key], ex[key], `${where} ${key}`)
        assert.equal(JSON.stringify(ex), before, `${where}: the source was changed`)
        assert.equal(localizeExercise(ex, 'tr'), tr, 'a re-render must get the same object')
        assert.equal(localizeExercise(ex, 'en'), ex)
    })
}
assert.deepEqual(Object.keys(exerciseTexts).filter(k => !used.has(k)), [], 'texts that no question uses')
const untranslated = { type: 'trace', prompt: 'Not translated yet', options: ['Text data'] }
assert.equal(localizeExercise(untranslated, 'tr'), untranslated)
console.log(`${count} questions in Turkish: ok`)
