// Plays short lessons in the real lesson screen, against a fake iPhone shell,
// and checks when the evening reminder is offered and what each answer does.
const { JSDOM } = require('jsdom')
const fs = require('node:fs'), assert = require('node:assert/strict')
;(async () => {
    const w = new JSDOM('<div id="root"></div>', { url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true }).window
    w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} })
    const errors = []; w.addEventListener('error', e => errors.push(e.message))
    let now = new Date(2027, 0, 5, 18).getTime(); w.Date.now = () => now
    const DAY = 864e5, events = []; let grant = true, shell = { enabled: false, hour: 20, minute: 0 }, asks = 0
    const push = () => { w.__rheoReminders = { ...shell }; w.dispatchEvent(new w.Event('rheo-reminders')) }
    const channel = { postMessage: raw => { const m = JSON.parse(raw)
        if (m.action === 'analytics') events.push([m.event, m.params])
        if (m.action === 'notificationsQuery') setTimeout(push, 5)
        if (m.action === 'notificationsEnable') { asks++; setTimeout(() => { shell = { enabled: grant, hour: m.hour, minute: m.minute }; push() }, 5) }
    } }
    w.eval(fs.readFileSync(process.argv[2], 'utf8'))
    const wait = (ms = 30) => new Promise(r => setTimeout(r, ms))
    const text = () => w.document.body.textContent, buttons = () => [...w.document.querySelectorAll('button')]
    const button = s => buttons().find(b => b.textContent.trim() === s) || buttons().find(b => b.textContent.includes(s))
    await w.ready; w.setLocale('tr')
    let key = 0
    const label = o => (o.code ?? o)
    // Answers two questions: `wrong` of them wrong. Ends on the result screen.
    const lesson = async (wrong, practice) => {
        const list = w.items.slice(0, 2); w.mountLesson(list, ++key, practice); await wait()
        for (let i = 0; i < 2; i++) {
            const ex = list[i], pick = i < wrong ? (ex.correct + 1) % ex.options.length : ex.correct
            // Options are the only buttons whose whole text is an option.
            const names = o => [label(o), w.tr(label(o))]
            const find = o => buttons().find(b => names(o).includes(b.textContent.trim()) && !b.disabled)
            // The previous question animates out before this one is on screen.
            for (let k = 0; k < 60 && !ex.options.every(find); k++) await wait()
            const choice = find(ex.options[pick])
            assert.ok(choice, `option ${pick} of ${ex.type}: ${buttons().map(b => b.textContent).join('|')}`)
            choice.click(); await wait()
            const next = ['DEVAM', 'BİTİR', 'CONTINUE', 'FINISH'].map(button).find(Boolean); assert.ok(next, 'continue: ' + text().slice(-400) + '|' + ex.type); next.click(); await wait(i ? 900 : 30)
        }
    }
    const offered = () => text().includes('Her akşam 20.00')
    const reset = () => { w.localStorage.removeItem('rheo_reminder_ask'); shell = { enabled: false, hour: 20, minute: 0 }; events.length = 0; asks = 0; grant = true }

    // In a browser there is no shell, so there is nothing to offer.
    await lesson(1); assert.ok(!offered(), 'browser: no card')
    w.RheoNative = channel
    reset(); await lesson(0); assert.ok(!offered(), 'no mistakes: no card')
    reset(); shell.enabled = true; await lesson(1); assert.ok(!offered(), 'already on: no card')
    reset(); await lesson(1, true); assert.ok(!offered(), 'practice: no card')

    // Offered, with the number the reminder itself will use, and Continue stays.
    reset(); await lesson(2); const due = w.dueTomorrow()
    assert.ok(offered() && text().includes(`${due} soru yarın tekrar için hazır olacak.`) && text().includes('Profilden kapatabilirsin.'), 'card text')
    assert.ok(button('DEVAM') && !button('DEVAM').disabled, 'continue is there')
    // Looking at the mistakes and coming back keeps the question.
    const xp = w.xp(); button('Hataları').click(); await wait(); assert.ok(!offered()); button('DEVAM').click(); await wait()
    assert.ok(offered(), 'card survives the mistakes panel')
    button('Olur').click(); button('Olur').click(); await wait()
    assert.equal(asks, 1, 'a double tap asks the phone once')
    assert.ok(text().includes("Tamam, 20.00'de.")); assert.equal(w.xp(), xp, 'the lesson reward is not repeated')
    assert.deepEqual(events.filter(e => e[0].startsWith('reminder')).map(e => e[0]), ['reminder_prompt_shown', 'reminder_prompt_answered'])
    assert.equal(events.at(-1)[1].granted, true)

    // The phone's permission is refused: say where to change it, never ask again.
    reset(); grant = false; await lesson(1); button('Olur').click(); await wait()
    assert.ok(text().includes("iPhone Ayarları'ndan açabilirsin."))
    now += 60 * DAY; await lesson(1); assert.ok(!offered(), 'refused: never again')

    // "Not now" waits 14 days; an ignored card waits until tomorrow.
    reset(); await lesson(1); button('Şimdi değil').click(); await wait(); assert.ok(!offered())
    now += 13 * DAY; await lesson(1); assert.ok(!offered(), 'day 13'); now += DAY; await lesson(1); assert.ok(offered(), 'day 14')
    await lesson(1); assert.ok(!offered(), 'once a day'); now += DAY; await lesson(1); assert.ok(offered(), 'next day')

    reset(); now += DAY; w.setLocale('en'); await lesson(1)
    assert.ok(/\d+ questions? will be ready to review tomorrow\. Shall I remind you every evening at 20:00\?/.test(text()) && button('Yes please') && button('Not now'), 'English')
    assert.deepEqual(errors, [])
    w.close(); console.log('reminder offer in React/jsdom: ok')
})().catch(e => { console.error(e); process.exitCode = 1 })
