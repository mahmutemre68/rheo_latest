// Every Turkish question is mounted, switched to English and back, and answered in the real lesson screen.
const { JSDOM } = require('jsdom')
const fs = require('node:fs'), assert = require('node:assert/strict')
;(async () => {
    const w = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true }).window
    w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })
    const errors = []; w.addEventListener('error', e => errors.push(e.message))
    w.eval(fs.readFileSync(process.argv[2], 'utf8'))
    const wait = () => new Promise(r => setTimeout(r, 25))
    const body = () => w.document.body.textContent
    const buttons = () => [...w.document.querySelectorAll('button')]
    const button = text => buttons().find(b => b.textContent === text) || buttons().find(b => b.textContent.includes(text))
    await w.ready
    w.setLocale('tr')
    assert.equal(w.items.length, 46)
    let answered = 0
    for (let i = 0; i < w.items.length; i++) {
        const ex = w.items[i], tr = k => w.texts[k] ?? k
        w.mountItem(i, `tr${i}`); await wait()
        assert.ok(body().includes(tr(ex.prompt)) && !body().includes(ex.prompt), `#${i} prompt in Turkish`)
        button('Show in English').click(); await wait()
        assert.ok(body().includes(ex.prompt), `#${i} prompt in English`)
        for (const p of ex.pairs ?? []) for (const side of [p.left, p.right]) assert.ok(buttons().some(b => b.textContent === side), `#${i} card in English: ${side}`)
        button('Türkçe göster').click(); await wait()
        if (ex.type === 'bug') button(ex.code[ex.correctLine].text.trim()).click()
        else if (ex.options) button(tr(ex.options[ex.correct].code ?? ex.options[ex.correct])).click()
        else if (ex.type === 'fillgap') button(Object.values(ex.correctFill)[0]).click()
        else if (ex.type === 'pair') for (const p of ex.pairs) {
            buttons().find(b => b.textContent === tr(p.left)).click(); await wait()
            ;buttons().filter(b => b.textContent === tr(p.right)).at(-1).click(); await wait()
        }
        else for (const id of ex.correctOrder) { button(ex.pieces.find(p => p.id === id).text).click(); await wait() }
        await wait()
        assert.ok(body().includes('Doğru!'), `#${i} ${ex.type}: the right answer still counts`)
        assert.ok(body().includes(tr(ex.explanation)), `#${i} explanation in Turkish`)
        answered++
    }
    w.setLocale('en')
    w.mountItem(0, 'en'); await wait()
    assert.ok(body().includes(w.items[0].prompt) && !button('Türkçe göster') && !button('Show in English'))
    assert.deepEqual(errors, [])
    w.close(); console.log(`${answered} Turkish questions answered in React/jsdom: ok`)
})().catch(e => { console.error(e); process.exitCode = 1 })
