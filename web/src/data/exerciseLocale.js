import { exerciseTexts } from './exercises_tr.js'

const TEXT_FIELDS = ['prompt', 'scenario', 'question', 'description', 'hint', 'explanation']
const cache = new WeakMap()

const say = text => (typeof text === 'string' && Object.hasOwn(exerciseTexts, text) ? exerciseTexts[text] : text)

/**
 * The same exercise with its sentences in the learner's language. Answers are matched by index or id, and the
 * fields that are matched by value (bank, pieces, expectedCommands) are never touched, so scoring cannot change.
 * An exercise without a translated prompt is returned as it is: half a question in each language helps nobody.
 */
export function localizeExercise(ex, locale) {
    if (!ex || locale !== 'tr' || say(ex.prompt) === ex.prompt) return ex
    if (cache.has(ex)) return cache.get(ex)
    const local = { ...ex }
    for (const field of TEXT_FIELDS) if (ex[field]) local[field] = say(ex[field])
    if (ex.options) local.options = ex.options.map(o => (typeof o === 'string' ? say(o) : { ...o, label: say(o.label) }))
    if (ex.pairs) local.pairs = ex.pairs.map(p => ({ ...p, left: say(p.left), right: say(p.right) }))
    cache.set(ex, local)
    return local
}
