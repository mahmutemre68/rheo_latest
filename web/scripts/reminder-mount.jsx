import React from 'react'
import { createRoot } from 'react-dom/client'
import LessonScreen from '../src/components/LessonScreen.jsx'
import { getExercisesForNode, getReviewsDueTomorrow, loadLanguageBank, stats } from '../src/data/core.js'
import { setLocale } from '../src/data/i18n.js'
import { exerciseTexts } from '../src/data/exercises_tr.js'

window.ready = loadLanguageBank('python').then(() => {
    window.items = [1, 2, 5].flatMap(step => getExercisesForNode(step, 'python')).filter(ex => ['trace', 'output'].includes(ex.type) && ex.options)
})
window.setLocale = setLocale
window.tr = s => exerciseTexts[s] ?? s
window.dueTomorrow = getReviewsDueTomorrow
window.xp = () => stats.totalXP ?? stats.xp
const root = createRoot(document.getElementById('root'))
window.mountLesson = (list, key, practice = false) => root.render(<LessonScreen key={key} practice={practice} exercises={list} onClose={r => { window.closed = r }} />)
