// Replaying a finished lesson must not open another locked lesson or lower its stars.
import assert from 'node:assert/strict'
import { completeLesson } from '../src/data/lessonProgress.js'

const nodes = [{ id: 1, status: 'active' }, { id: 2, status: 'locked' }, { id: 3, status: 'locked' }]
const state = () => nodes.map(n => n.status)
completeLesson(nodes, 1, 3)
assert.deepEqual(state(), ['completed', 'active', 'locked'])
completeLesson(nodes, 1, 1)
assert.deepEqual(state(), ['completed', 'active', 'locked'], 'a replay opens nothing')
assert.equal(nodes[0].stars, 3, 'a weaker replay keeps the stars')
completeLesson(nodes, 2, 1); completeLesson(nodes, 2, 2)
assert.equal(nodes[1].stars, 2, 'a better replay raises the stars')
assert.deepEqual(state(), ['completed', 'completed', 'active'])
assert.equal(completeLesson(nodes, 9, 1), null)
console.log('lesson progress: ok')
