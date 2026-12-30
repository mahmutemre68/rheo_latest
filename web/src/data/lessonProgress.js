/** Marks a lesson done. Only the first completion opens the next lesson, and stars never go down. */
export function completeLesson(nodes, nodeId, stars) {
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return null
    const first = node.status !== 'completed'
    node.status = 'completed'
    node.stars = Math.max(node.stars || 0, stars || 1)
    // Leave other active nodes, such as daily ones, alone.
    const next = first && nodes.find(n => n.id > node.id && n.status === 'locked')
    if (next) next.status = 'active'
    return node
}
