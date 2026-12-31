// When the end of a lesson may offer the evening reminder. The offer is made
// at most once a day, waits 14 days after "Not now", and is never made again
// once the learner has answered yes or refused the phone's own permission.
import { loadSaved, saveTo } from './storage.js'
import { dayStart } from './reviewSchedule.js'

const KEY = 'rheo_reminder_ask'
export const LATER_DAYS = 14

const wait = days => saveTo(KEY, { after: dayStart(Date.now(), days) })

/** `missed`: wrong answers in this lesson. `due`: what the reminder would name
    tomorrow. `reminders`: the shell's real state, or null until it replies. */
export function shouldAskReminder({ missed, due, reminders }) {
    if (!missed || !due || !reminders || reminders.enabled) return false
    const saved = loadSaved(KEY, {})
    return !saved.done && !(saved.after > Date.now())
}
export const markReminderShown = () => wait(1)
export const markReminderLater = () => wait(LATER_DAYS)
export const markReminderDone = () => saveTo(KEY, { done: true })
