// When a missed question comes back: 1, 3, then 7 days after the last answer.
// Pure functions over a plain list, so the schedule can be tested without the app.

export const REVIEW_DAYS = [1, 3, 7]
export const REVIEW_LIMIT = 50

/** Local midnight `days` after `now`. Built from date parts so a clock change
    never moves a review to the wrong day. */
export function dayStart(now, days = 0) {
    const d = new Date(now)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime()
}

const same = (q, lang, nodeId, index) =>
    q.lang === lang && q.nodeId === nodeId && q.exerciseIndex === index

/** Upgrade saved entries. Older versions stored one row per day, with no
    language and no due date: merge those rows and make them due now. */
export function migrateReviews(saved, lang, now) {
    if (!Array.isArray(saved)) return []
    const out = []
    for (const q of saved) {
        if (!q || q.nodeId == null || !Number.isInteger(q.exerciseIndex)) continue
        const entry = {
            lang: q.lang || lang, nodeId: q.nodeId, exerciseIndex: q.exerciseIndex,
            exerciseType: q.exerciseType, attempts: q.attempts || 1, lastSeen: q.lastSeen || now,
            step: q.step || 0, due: Number.isFinite(q.due) ? q.due : dayStart(now),
        }
        const old = out.find(o => same(o, entry.lang, entry.nodeId, entry.exerciseIndex))
        if (!old) out.push(entry)
        else {
            old.attempts += entry.attempts
            old.lastSeen = Math.max(old.lastSeen, entry.lastSeen)
            old.step = Math.min(old.step, entry.step)
            old.due = Math.min(old.due, entry.due)
        }
    }
    return out
}

/** A wrong answer starts the question over: it is due again tomorrow. */
export function recordMiss(list, { lang, nodeId, exerciseIndex, exerciseType }, now) {
    const old = list.find(q => same(q, lang, nodeId, exerciseIndex))
    const rest = list.filter(q => q !== old)
    const entry = {
        lang, nodeId, exerciseIndex, exerciseType, attempts: (old?.attempts || 0) + 1,
        lastSeen: now, step: 0, due: dayStart(now, REVIEW_DAYS[0]),
    }
    return [...rest, entry].sort((a, b) => a.lastSeen - b.lastSeen).slice(-REVIEW_LIMIT)
}

/** A right answer in review moves the question on; the last one retires it. */
export function recordReviewPass(list, { lang, nodeId, exerciseIndex }, now) {
    return list.flatMap(q => {
        if (!same(q, lang, nodeId, exerciseIndex)) return [q]
        const step = q.step + 1
        return step < REVIEW_DAYS.length
            ? [{ ...q, step, lastSeen: now, due: dayStart(now, REVIEW_DAYS[step]) }] : []
    })
}

/** Questions to review now in one language, longest overdue first. */
export function dueReviews(list, lang, now) {
    return list.filter(q => q.lang === lang && q.due <= now)
        .sort((a, b) => a.due - b.due || b.attempts - a.attempts)
}

/** For each of the next `days` days, how many questions would be waiting. */
export function reviewForecast(list, lang, now, days = 15) {
    return Array.from({ length: days }, (_, i) => dueReviews(list, lang, dayStart(now, i + 1) - 1).length)
}
