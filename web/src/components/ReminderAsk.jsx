import { useEffect, useRef, useState } from 'react'
import { getReviewsDueTomorrow, t } from '../data'
import { getLocale } from '../data/i18n.js'
import { markReminderDone, markReminderLater, markReminderShown, shouldAskReminder } from '../data/reminderAsk.js'
import { enableReminders, isNative, logEvent, onRemindersChanged, queryReminders } from '../nativeBridge'

/** The offer's state. It lives in the result screen, not in the card, because
    opening "Review Mistakes" unmounts the card and must not lose the question. */
export function useReminderAsk(missed) {
    const due = useRef(getReviewsDueTomorrow()).current
    // idle → asking → waiting (the phone's permission dialog) → on | refused
    const [phase, setPhase] = useState('idle')
    const at = useRef({ hour: 20, minute: 0 })
    const phaseRef = useRef(phase)
    const go = p => { phaseRef.current = p; setPhase(p) }

    useEffect(() => {
        if (!isNative() || !missed || !due) return
        const off = onRemindersChanged(state => {
            if (phaseRef.current === 'idle' && shouldAskReminder({ missed, due, reminders: state })) {
                at.current = { hour: state.hour ?? 20, minute: state.minute ?? 0 }
                markReminderShown()
                logEvent('reminder_prompt_shown', { due })
                go('asking')
            } else if (phaseRef.current === 'waiting') {
                markReminderDone()
                logEvent('reminder_prompt_answered', { answer: 'yes', granted: !!state.enabled })
                go(state.enabled ? 'on' : 'refused')
            }
        })
        queryReminders()
        return off
    }, [])

    return {
        phase, due, ...at.current,
        accept: () => { if (phaseRef.current !== 'asking') return; go('waiting'); enableReminders(at.current.hour, at.current.minute) },
        later: () => { markReminderLater(); logEvent('reminder_prompt_answered', { answer: 'later', granted: false }); go('idle') },
    }
}

/** Offers the evening reminder after a lesson with mistakes. It says plainly
    that the reminder comes every evening: turning it on schedules them all. */
export default function ReminderAsk({ phase, due, hour, minute, accept, later }) {
    if (phase === 'idle') return null
    const time = [hour, minute].map(n => String(n).padStart(2, '0')).join(getLocale() === 'tr' ? '.' : ':')
    const say = key => t(key).replace('{time}', time).replace('{n}', due)
    const button = 'flex-1 min-h-[44px] rounded-xl font-black text-sm cursor-pointer disabled:opacity-50'

    return (
        <div role="status" className="w-full max-w-[280px] rounded-2xl bg-slate-800/70 border border-teal-700/40 px-4 py-3 text-left">
            {phase === 'on' && <p className="text-sm font-bold text-teal-300">{say('Done, see you at {time}.')}</p>}
            {phase === 'refused' && <p className="text-sm font-bold text-slate-300">{t('You can turn it on in iPhone Settings.')}</p>}
            {(phase === 'asking' || phase === 'waiting') && <>
                <p className="text-sm font-bold text-slate-100">
                    {say(due === 1 ? '1 question will be ready to review tomorrow.' : '{n} questions will be ready to review tomorrow.')}{' '}
                    {say('Shall I remind you every evening at {time}?')}
                </p>
                <div className="flex gap-2 mt-3">
                    <button disabled={phase === 'waiting'} className={`${button} bg-teal-500 text-slate-950`}
                        onClick={accept}>{t('Yes please')}</button>
                    <button disabled={phase === 'waiting'} className={`${button} bg-slate-700 text-white`}
                        onClick={later}>{t('Not now')}</button>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">{t('You can turn it off in your profile.')}</p>
            </>}
        </div>
    )
}
