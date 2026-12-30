import React from 'react'
import { createRoot } from 'react-dom/client'
import LessonScreen from '../src/components/LessonScreen.jsx'
import { getExercisesForNode, loadLanguageBank } from '../src/data/core.js'
import { setLocale } from '../src/data/i18n.js'
import { exerciseTexts } from '../src/data/exercises_tr.js'

window.ready = loadLanguageBank('python').then(() => {
    window.items = [1, 2, 3, 4, 5].flatMap(step => getExercisesForNode(step, 'python')).filter(ex => ex.type !== 'concept')
})
window.texts = exerciseTexts
window.setLocale = setLocale
const root = createRoot(document.getElementById('root'))
window.mountItem = (i, key) => root.render(<LessonScreen key={key} practice exercises={[window.items[i]]} onClose={() => {}} />)
