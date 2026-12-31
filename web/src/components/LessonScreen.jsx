import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { playCorrect, playWrong, playStreak, playSpeedBonus, playCelebration, toggleMute, isMuted } from '../sounds'
import { getActiveLanguage, t, trackQuestEvent, addXP, saveProgress, profile, trackWrongAnswer, passReview, consumePowerUp, getPowerUpCount, isHapticEnabled, recordAttempt, chapterColors, getHintCredits, spendHintCredit, DAILY_HINT_CREDITS } from '../data'
import { getLocale } from '../data/i18n.js'
import { localizeExercise } from '../data/exerciseLocale.js'
import { getConceptDeck } from '../data/concepts.js'
import ConceptDeck from './ConceptDeck'
import LivingOtter from './LivingOtter'
import ReminderAsk, { useReminderAsk } from './ReminderAsk'
import { createMistakeReview, buildMistakeRetry, mistakeGuideKey } from '../data/mistakeReview.js'
import { showXP, showAchievement } from './XPToast'
import { haptic as nativeHaptic, share as nativeShare, SHARE_URL } from '../nativeBridge'

/* ═══════════════════════════════════════════════════════
   LESSON SCREEN — 12 Exercise Types, Full-screen overlay
   Types: trace, bug, scramble, concept, output, fillgap,
          pair, refactor, errordecode, terminal, algostep, realworld

   'concept' is the swipeable micro-lesson (konu anlatımı) that opens a
   chapter. It is taught, not answered: no score, no hearts — it only
   unlocks CONTINUE once the learner reaches the last card.
   ═══════════════════════════════════════════════════════ */

// Routes to real native haptics inside the app (iOS/Android); falls back to
// the Web Vibration API in a browser. Respects the user's haptic setting.
const haptic = (style = 'selection') => { if (isHapticEnabled()) nativeHaptic(style) }

/* ── Motivational messages (i18n keys — translated at render via t()) ── */
const OTTER_MSGS = {
    correct: ['Amazing! 🎉', 'Superb! ⭐', 'Perfect! 💎', 'Bullseye! 🎯', 'Otter is proud of you! 🦦'],
    wrong: ['No worries, keep going! 💪', 'Next time! 🌟', "Don't give up! 🔥", 'This is how you learn! 📚'],
    streak3: ['🔥 On Fire!', '🔥 Unstoppable!', '🔥 Killing it!'],
    streak5: ['⚡ UNSTOPPABLE!', '⚡ Incredible!'],
    streak7: ['💎 LEGENDARY!', '💎 Epic!'],
}
const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)]

// Exercise types where the answer comes from reading code line by line. These
// are the ones that earn the deep-reading bonus; matching pairs or picking a
// complexity class is recall, and rewarding slowness there would just be a tax
// on knowing the answer.
const READING_TYPES = new Set(['trace', 'output', 'bug', 'errordecode', 'algostep', 'refactor'])

export default function LessonScreen({ onClose, exercises = [], practice = false }) {
    const [step, setStep] = useState(0)
    const [answered, setAnswered] = useState(false)
    const [isCorrect, setIsCorrect] = useState(null)
    const [selected, setSelected] = useState(null)
    const [showOriginal, setShowOriginal] = useState(false)
    // Power-up: Extra Heart gives +1 heart at start
    const [hearts, setHearts] = useState(() => {
        if (practice) return 5
        const hasExtraHeart = getPowerUpCount('extra_heart') > 0
        if (hasExtraHeart) { consumePowerUp('extra_heart'); return 6 }
        return 5
    })
    const [showResult, setShowResult] = useState(false)
    const [correctCount, setCorrectCount] = useState(0)
    // ── Creative enhancements state ──
    const [streak, setStreak] = useState(0)
    const [bestStreak, setBestStreak] = useState(0)
    const [streakMsg, setStreakMsg] = useState(null)
    const [otterMsg, setOtterMsg] = useState(null)
    const [showParticles, setShowParticles] = useState(null) // 'correct' | 'wrong' | null
    const [questionStartTime, setQuestionStartTime] = useState(Date.now())
    const [speedBonus, setSpeedBonus] = useState(false)
    const [questionTimes, setQuestionTimes] = useState([])
    const [fastestTime, setFastestTime] = useState(Infinity)
    const [soundMuted, setSoundMuted] = useState(false)
    const [isTransitioning, setIsTransitioning] = useState(false) // ← Guard against Continue spam
    const [wrongQuestions, setWrongQuestions] = useState([]) // ← Track wrong answers for Review Mistakes
    const [xpEarned, setXpEarned] = useState({ base: 0, speed: 0, streak: 0 }) // ← XP breakdown
    const [showHint, setShowHint] = useState(false)
    // Credits are read into state so spending one re-renders the button; the
    // store is localStorage, which React cannot subscribe to on its own.
    const [hintCredits, setHintCredits] = useState(() => getHintCredits())
    const [hintDenied, setHintDenied] = useState(false)

    // If step overflows exercises array, show result instead of crashing
    useEffect(() => {
        if (!exercises[step] && exercises.length > 0 && !showResult) {
            setShowResult(true)
        }
    }, [step, exercises, showResult])

    // `source` is the authored English item and the one that gets recorded; `ex` is what the learner reads.
    const source = exercises[step]
    const translated = localizeExercise(source, getLocale())
    const ex = showOriginal ? source : translated
    const progress = ((step + (answered ? 1 : 0)) / exercises.length) * 100
    const isLast = step === exercises.length - 1
    // Concept cards are read, not answered — leaving them in the denominator
    // would cap a flawless run at 2/3 and report it as 67% accuracy.
    const scorableTotal = exercises.filter(e => e.type !== 'concept').length || exercises.length

    // Reset timer when step changes
    useEffect(() => { setQuestionStartTime(Date.now()) }, [step])

    if (!ex) return null

    // Which exercises can be hinted. Concept decks are a lesson, not a question;
    // the terminal already prints a per-step hint of its own, so offering a paid
    // one there would charge for something the learner can already see.
    const canHint = !practice && ex.type !== 'concept' && ex.type !== 'terminal' && ex.type !== 'video'
    const hasHintLeft = hintCredits.free > 0 || hintCredits.tokens > 0
    const hintText = ex.hint || (
        ex.type === 'trace' ? 'Trace each line step by step'
            : ex.type === 'bug' ? 'Read the code line by line and ask what each one leaves behind'
                : ex.type === 'output' ? 'Run the code mentally, one line at a time'
                    : 'Think about what each option does differently')

    const handleCheck = () => {
        // ← Block if already transitioning (prevents Continue spam bug)
        if (isTransitioning) return
        if (!answered) return
        haptic()
        setIsTransitioning(true) // ← Lock
        const advance = () => {
            if (isLast) { setShowResult(true) }
            else {
                setStep(s => s + 1)
                setAnswered(false)
                setIsCorrect(null)
                setSelected(null)
                setShowParticles(null)
                setSpeedBonus(false)
                setStreakMsg(null)
                setShowHint(false)
                setHintDenied(false)
            }
            setIsTransitioning(false) // ← Unlock
        }
        // Concept cards set answered without a verdict — nothing to celebrate,
        // so they advance straight away instead of waiting on an otter message.
        if (isCorrect === null) { advance(); return }
        // Show otter message briefly before advancing
        const msg = isCorrect
            ? (streak >= 6 ? pickRandom(OTTER_MSGS.streak7)
                : streak >= 4 ? pickRandom(OTTER_MSGS.streak5)
                    : streak >= 2 ? pickRandom(OTTER_MSGS.streak3)
                        : pickRandom(OTTER_MSGS.correct))
            : pickRandom(OTTER_MSGS.wrong)
        setOtterMsg(msg)
        setTimeout(() => { setOtterMsg(null); advance() }, 800)
    }

    const handleAnswer = (correct, answer = {}) => {
        if (answered) return
        haptic(correct ? 'success' : 'error')
        setAnswered(true)
        setIsCorrect(correct)

        // Immediate practice follows a revealed solution. It is not independent
        // mastery evidence and must not award XP, spend hearts or clear the
        // spaced-repetition queue. Keep the original lesson result intact.
        if (practice) {
            if (correct) { playCorrect(); setCorrectCount(c => c + 1) }
            else playWrong()
            return
        }

        // Feed the adaptive engine: moves this learner's rating on this skill and
        // this question's difficulty rating. Drives what the next lesson serves.
        recordAttempt(ex, correct)

        // Time tracking
        const elapsed = (Date.now() - questionStartTime) / 1000
        setQuestionTimes(prev => [...prev, elapsed])

        if (correct) {
            playCorrect()
            setShowParticles('correct')
            setCorrectCount(c => c + 1)
            
            if (ex._isReview) {
                passReview(ex._nodeId, ex._exerciseIndex)
            }
            const newStreak = streak + 1
            setStreak(newStreak)
            if (newStreak > bestStreak) setBestStreak(newStreak)
            if (elapsed < fastestTime) setFastestTime(elapsed)

            // Deep-reading bonus.
            // This used to pay +5 XP — a 33% premium — for answering in under
            // ten seconds. In a CODE READING app that is a bounty on the exact
            // act the product exists to build: nobody traces a six-line loop in
            // ten seconds, they pattern-match the options. It also poisoned the
            // adaptive engine, which read the resulting misses as "too hard"
            // and served easier questions to a learner who was only rushing.
            // The bonus now goes the other way, and only where reading is the
            // task: sit with the code, get it right, get paid.
            let xp = 15
            let speedAdd = 0
            let streakAdd = 0
            if (READING_TYPES.has(ex.type) && elapsed >= 12) {
                setSpeedBonus(true)
                playSpeedBonus()
                speedAdd = 5
                xp += 5
            }

            // Streak bonuses.
            // The top tier used to sit at 7 — unreachable, because a lesson is
            // LESSON_LENGTH (6) questions and the streak resets each lesson. Its
            // +25 XP, its banner and its sound had never once fired. Retuned to
            // 2/4/6 so all three tiers are live inside a real lesson.
            if (newStreak === 2) { setStreakMsg('🔥 On Fire!'); playStreak(); streakAdd = 5; xp += 5 }
            else if (newStreak === 4) { setStreakMsg('⚡ UNSTOPPABLE!'); playStreak(); streakAdd = 10; xp += 10 }
            else if (newStreak === 6) { setStreakMsg('💎 LEGENDARY!'); playStreak(); streakAdd = 25; xp += 25 }
            else setStreakMsg(null)

            setXpEarned(prev => ({ base: prev.base + 15, speed: prev.speed + speedAdd, streak: prev.streak + streakAdd }))
            showXP(xp)
        } else {
            playWrong()
            setShowParticles('wrong')
            setStreak(0)
            setStreakMsg(null)
            // Track wrong question for Review Mistakes
            // Review shows the wording the learner answered; a retry starts from the source so both languages stay available.
            setWrongQuestions(prev => [...prev, { ...createMistakeReview(ex, answer), exercise: JSON.parse(JSON.stringify(source)) }])
            // Spaced repetition: track for future review. _nodeId/_exerciseIndex
            // come from getExercisesForNode (and are preserved by the review
            // builder), so a mistake made in review re-files against its origin.
            if (ex._nodeId) trackWrongAnswer(ex._nodeId, ex._exerciseIndex ?? step, ex.type)
            const newHearts = Math.max(0, hearts - 1)
            setHearts(newHearts)
            if (newHearts === 0) {
                setTimeout(() => setShowResult(true), 800)
            }
        }
    }

    if (showResult) {
        if (practice) return (
            <div className="fixed inset-0 z-[300] flex flex-col items-center justify-center gap-5 px-6 text-center" style={{ background: '#0F172A' }}>
                <LivingOtter mood="thinking" size={88} showGlow={false} />
                <h2 className="text-2xl font-black text-white">{t('Practice complete')}</h2>
                <p className="text-slate-300">{t('Correct')}: {correctCount}/{scorableTotal}</p>
                <p className="max-w-sm text-sm text-slate-400">{t('Practice does not change your lesson score or rewards.')}</p>
                <button onClick={() => onClose()} className="w-full max-w-sm py-4 rounded-2xl font-bold bg-teal-500 text-slate-950">{t('Back to mistakes')}</button>
            </div>
        )
        return <LessonComplete hearts={hearts} total={scorableTotal} correct={correctCount}
            bestStreak={bestStreak} fastestTime={fastestTime} questionTimes={questionTimes}
            wrongQuestions={wrongQuestions} xpBreakdown={xpEarned} onClose={onClose} />
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed inset-0 z-[300] flex flex-col"
            style={{ background: '#0F172A' }}>

            {/* ═══ OTTER MOTIVATIONAL MESSAGE OVERLAY ═══ */}
            <AnimatePresence>
                {otterMsg && (
                    <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                        className="fixed inset-0 z-[400] flex items-center justify-center pointer-events-none">
                        <div className="flex flex-col items-center gap-3">
                            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 0.6 }} className="text-5xl">🦦</motion.div>
                            <motion.p initial={{ y: 20 }} animate={{ y: 0 }} className="text-2xl font-black text-white text-center px-8">{t(otterMsg)}</motion.p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══ ANSWER PARTICLES ═══ */}
            <AnimatePresence>
                {showParticles && <AnswerParticles type={showParticles} />}
            </AnimatePresence>

            {/* ═══ TOP BAR ═══ */}
            <div className="shrink-0 flex items-center gap-3 px-4 py-3"
                style={{ paddingTop: 'max(12px, env(safe-area-inset-top, 12px))' }}>
                <button onClick={() => onClose({ completed: false, stars: 0, correct: correctCount, total: scorableTotal })} className="text-slate-400 hover:text-white transition cursor-pointer p-1">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                        <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                </button>
                <div className="flex-1 h-4 rounded-full overflow-hidden bg-slate-800 border-b-[3px] border-slate-950 relative">
                    <motion.div animate={{ width: `${progress}%` }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                        className="absolute inset-0 bg-teal-500 rounded-full" style={{ maxWidth: '100%' }}>
                        <div className="absolute top-[2px] left-3 right-3 h-[4px] rounded-full bg-teal-300/40" />
                    </motion.div>
                </div>
                {/* Streak badge */}
                {streak >= 2 && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-500/15 border border-orange-700/30">
                        <span className="text-xs">🔥</span>
                        <span className="text-xs font-black text-orange-400">{streak}</span>
                    </motion.div>
                )}
                {practice ? <span className="text-xs font-bold text-teal-300">{t('Practice')}</span> : <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-pink-500/10 border border-pink-700/20">
                    <span className="text-sm">❤️</span>
                    <span className="text-xs font-black text-pink-400">{hearts}</span>
                </div>}
                {/* Sound toggle */}
                <button onClick={() => { setSoundMuted(toggleMute()) }} className="text-slate-400 hover:text-white transition cursor-pointer p-1">
                    <span className="text-sm">{soundMuted ? '🔇' : '🔊'}</span>
                </button>
            </div>

            {/* ═══ STREAK ANNOUNCEMENT ═══ */}
            <AnimatePresence>
                {streakMsg && (
                    <motion.div initial={{ opacity: 0, scale: 0.5, y: -20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="text-center py-1">
                        <span className="text-lg font-black text-amber-400 animate-pulse">{t(streakMsg)}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══ COMBO COUNTER ═══ */}
            {streak >= 2 && (
                <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center justify-center gap-2 py-1">
                    <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-full px-3 py-1">
                        <span className="text-sm">{'🔥'.repeat(Math.min(streak, 3))}</span>
                        <span className="text-xs font-black text-amber-400">{streak}x COMBO</span>
                        {streak >= 2 && <span className="text-[11px] font-bold text-amber-300/70">+{streak >= 6 ? 25 : streak >= 4 ? 10 : 5} XP</span>}
                    </div>
                </motion.div>
            )}

            {/* ═══ HINT / SKIP — offered BEFORE the answer ═══
                A hint that only appears after you have already answered is not a
                hint, it is a consolation prize: the heart is already gone and the
                verdict is on screen. Both buttons belong to the moment the learner
                is still deciding, so they show while !answered and vanish on it. */}
            <AnimatePresence>
                {!answered && canHint && !showHint && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="flex justify-center gap-2 py-1">
                        <button onClick={() => {
                            const paid = spendHintCredit()
                            if (!paid) { haptic('error'); setHintDenied(true); return }
                            haptic()
                            setHintCredits(getHintCredits())
                            setShowHint(true)
                        }}
                            disabled={!hasHintLeft}
                            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 border transition ${hasHintLeft
                                ? 'bg-indigo-500/20 border-indigo-500/30 cursor-pointer hover:bg-indigo-500/30'
                                : 'bg-slate-800/60 border-slate-700/40 opacity-60 cursor-not-allowed'}`}>
                            <span className="text-sm">{hasHintLeft ? '💡' : '🔒'}</span>
                            <span className={`text-[11px] font-bold ${hasHintLeft ? 'text-indigo-300' : 'text-slate-400'}`}>{t('Show Hint')}</span>
                            {/* Say what a tap will cost before it is spent, so the
                                learner can choose to save the last one. */}
                            {hintCredits.free > 0 ? (
                                <span className="text-[11px] font-black text-indigo-200/80 bg-indigo-500/25 rounded-full px-1.5">{hintCredits.free}/{DAILY_HINT_CREDITS}</span>
                            ) : hintCredits.tokens > 0 ? (
                                <span className="text-[11px] font-black text-amber-400 bg-amber-500/20 rounded-full px-1.5">🔮 {hintCredits.tokens}</span>
                            ) : (
                                <span className="text-[11px] font-black text-slate-400 bg-slate-700/40 rounded-full px-1.5">0</span>
                            )}
                        </button>
                        {/* Skip Token — also only useful before answering: skipping a
                            question you already lost a heart on buys nothing. */}
                        {getPowerUpCount('skip_token') > 0 && !isLast && (
                            <button onClick={() => {
                                consumePowerUp('skip_token')
                                haptic()
                                setIsTransitioning(true)
                                setTimeout(() => {
                                    setStep(s => s + 1)
                                    setAnswered(false); setIsCorrect(null); setSelected(null)
                                    setShowParticles(null); setSpeedBonus(false); setStreakMsg(null)
                                    setShowHint(false); setHintDenied(false)
                                    setIsTransitioning(false)
                                }, 300)
                            }}
                                className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/30 rounded-full px-4 py-1.5 cursor-pointer hover:bg-amber-500/30 transition">
                                <span className="text-sm">🎯</span>
                                <span className="text-[11px] font-bold text-amber-300">{t('Skip')}</span>
                            </button>
                        )}
                    </motion.div>
                )}
                {hintDenied && !showHint && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="mx-4 py-2 px-4 bg-slate-800/60 border border-slate-700/40 rounded-xl">
                        <p className="text-[11px] font-bold text-slate-400 text-center">
                            🔒 {t('Out of hints — they refill tomorrow, or a Hint Token buys one.')}
                        </p>
                    </motion.div>
                )}
                {showHint && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="mx-4 py-2 px-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                        <p className="text-[11px] font-bold text-indigo-300 text-center">
                            💡 {t(hintText)}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══ EXERCISE AREA ═══ */}
            <div className="flex-1 overflow-y-auto px-4 py-4">
                <AnimatePresence mode="wait">
                    <motion.div key={step}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.25 }}>
                        {/* Vertical (not horizontal) slide: a residual transform from an
                            interrupted enter animation can't push content off-screen and
                            clip wide layouts like PairMatch. */}
                        {translated !== source && (
                            <div className="flex justify-end mb-2">
                                <button onClick={() => { haptic(); setShowOriginal(v => !v) }}
                                    className="rounded-full px-3 py-1.5 border border-slate-700/50 bg-slate-800 text-[11px] font-bold text-slate-300 cursor-pointer">
                                    {showOriginal ? 'Türkçe göster' : 'Show in English'}
                                </button>
                            </div>
                        )}
                        {ex.type === 'trace' && <TraceVariable ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'bug' && <BugHunt ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'scramble' && <CodeScramble ex={ex} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'concept' && <ConceptCard ex={ex} onFinish={() => setAnswered(true)} />}
                        {ex.type === 'output' && <OutputPredict ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'fillgap' && <FillTheGap ex={ex} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'pair' && <PairMatch ex={ex} answered={answered} onAnswer={handleAnswer} />}
                        {/* 5 NEW CREATIVE TYPES */}
                        {ex.type === 'refactor' && <CodeRefactor ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'errordecode' && <ErrorDecoder ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'terminal' && <TerminalSim ex={ex} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'algostep' && <AlgorithmStepper ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'realworld' && <RealWorldConnect ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                        {ex.type === 'complexity' && <ComplexityMatch ex={ex} selected={selected} setSelected={setSelected} answered={answered} onAnswer={handleAnswer} />}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* ═══ FEEDBACK BAR ═══
                shrink-0 keeps a multi-line explanation from being squeezed under the
                action bar — the scrollable exercise area above gives up the space
                instead. The max-height stops a long one from eating the screen. */}
            <AnimatePresence>
                {answered && isCorrect !== null && (
                    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                        className={`shrink-0 max-h-[40vh] overflow-y-auto px-5 py-3 flex items-start gap-3 ${isCorrect ? 'bg-emerald-500/10 border-t border-emerald-700/30' : 'bg-amber-500/10 border-t border-amber-700/30'}`}>
                        <LivingOtter mood={isCorrect ? "happy" : "encouraging"} size={40} showGlow={false} />
                        <div className="flex-1 min-w-0">
                            <p className={`text-sm font-black ${isCorrect ? 'text-emerald-400' : 'text-amber-400'}`}>{isCorrect ? t('Correct!') : t('Not quite —')}</p>
                            <p className="text-[11px] font-bold text-slate-400">
                                {isCorrect ? (practice ? t('Practice does not change your lesson score or rewards.') : (
                                    <>{speedBonus ? `🔍 ${t('Deep Read!')} +20 XP` : '+15 XP'}{streak >= 2 && ` · 🔥 ${streak} ${t('streak')}`}</>
                                )) : t(mistakeGuideKey(ex.type))}
                            </p>
                            {/* Why? — surface the exercise explanation (complexity shows its own inline) */}
                            {ex.explanation && ex.type !== 'complexity' && (
                                <p className="text-[11px] font-bold text-slate-300/90 leading-snug mt-1.5">💡 {ex.explanation}</p>
                            )}
                        </div>
                        {isCorrect && speedBonus && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-600/30">
                                <span className="text-[11px] font-black text-amber-400">🔍 {t('DEEP READ')}</span>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ═══ BOTTOM ACTION BAR ═══ */}
            <div className="shrink-0 px-5 py-4 border-t border-slate-800/60"
                style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))' }}>
                <motion.button whileTap={{ scale: 0.97 }} onClick={handleCheck}
                    disabled={!answered}
                    className={`w-full py-4 rounded-2xl font-black text-base text-white border-b-[6px]
                        active:translate-y-[6px] active:border-b-0 transition-all duration-75 cursor-pointer
                        ${answered
                            ? isCorrect === false ? 'bg-red-500 border-b-red-700' : 'bg-teal-500 border-b-teal-700'
                            : 'bg-slate-700 border-b-slate-900 opacity-50 cursor-default'}`}>
                    {ex.type === 'concept' ? (isLast ? t('FINISH') : t('CONTINUE'))
                        : answered ? (isLast ? t('FINISH') : t('CONTINUE')) : t('CHECK')}
                </motion.button>
            </div>
        </motion.div>
    )
}

/* ═══════════════════════════════════════════
   IDE-STYLE CODE BLOCK (shared component)
   ═══════════════════════════════════════════ */
function IDEBlock({ children, filename }) {
    const lang = getActiveLanguage()
    const defaultName = lang === 'java' ? 'Main.java' : lang === 'javascript' ? 'main.js' : 'main.py'
    const display = filename || defaultName
    return (
        <div className="rounded-2xl bg-slate-950 border border-slate-700/50 border-b-[4px] border-b-slate-950 overflow-hidden">
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-800">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                <span className="text-[11px] font-bold text-slate-400 ml-2">{display}</span>
            </div>
            <div className="p-4 font-mono text-sm space-y-0.5 overflow-x-auto">{children}</div>
        </div>
    )
}

function MCQGrid({ options, selected, onSelect, answered, correct }) {
    // Auto-detect if options are too long for 2-column layout
    const hasLongOptions = options.some(o => {
        const text = typeof o === 'string' ? o : o?.label || String(o)
        return text.length > 28
    })
    return (
        <div className={hasLongOptions ? 'space-y-2' : 'grid grid-cols-2 gap-3'}>
            {options.map((opt, i) => (
                <motion.button key={i} whileTap={{ scale: 0.95 }} onClick={() => onSelect(i)} disabled={answered}
                    className={`py-3.5 px-3 rounded-xl font-black text-sm border-b-[4px] transition-all cursor-pointer text-left break-words
                        ${answered && i === correct ? 'bg-emerald-500/20 border-emerald-800 text-emerald-400 border border-emerald-600/40'
                            : answered && i === selected ? 'bg-red-500/20 border-red-800 text-red-400 border border-red-600/40'
                                : selected === i ? 'bg-teal-500/20 border-teal-800 text-teal-400 border border-teal-600/40'
                                    : 'bg-slate-800 border-slate-950 text-white border border-slate-700/30 active:border-b-0 active:translate-y-[4px]'}`}>
                    {typeof opt === 'string' ? opt : opt.label || opt}
                </motion.button>
            ))}
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 1: TRACE THE VARIABLE
   ═══════════════════════════════════════════ */
function TraceVariable({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <p className="text-sm font-black text-white mb-4">{ex.prompt}</p>
            <div className="mb-6">
                <IDEBlock>
                    {ex.code.map((line, i) => (
                        <div key={i} className={`flex items-start gap-3 px-2 py-1 rounded-lg transition-all
                            ${line.highlight ? 'bg-amber-500/10 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.1)]' : ''}`}>
                            <span className="text-[11px] text-slate-400 w-4 shrink-0 pt-0.5 select-none">{i + 1}</span>
                            <CodeColored text={line.text} />
                        </div>
                    ))}
                </IDEBlock>
            </div>
            <MCQGrid options={ex.options} selected={selected} onSelect={handleSelect} answered={answered} correct={ex.correct} />
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 2: BUG HUNT
   ═══════════════════════════════════════════ */
function BugHunt({ ex, selected, setSelected, answered, onAnswer }) {
    const handleTap = (idx) => {
        if (answered) return
        setSelected(idx)
        const correct = idx === ex.correctLine
        if (correct) trackQuestEvent('find_bug')
        onAnswer(correct, { selectedIndex: idx })
    }
    return (
        <div>
            <p className="text-sm font-black text-white mb-1">{ex.prompt}</p>
            <p className="text-[11px] font-bold text-slate-400 mb-4">🐛 {t('Find the bug!')}</p>
            <IDEBlock>
                {ex.code.map((line, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.98 }} onClick={() => handleTap(i)} disabled={answered}
                        className={`w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer border-b-[3px]
                            ${answered && i === ex.correctLine ? 'bg-red-500/15 border-red-900 border border-red-700/40'
                                : answered && i === selected && i !== ex.correctLine ? 'bg-amber-500/10 border-amber-900 border border-amber-700/30'
                                    : selected === i ? 'bg-amber-500/15 border-amber-800 border border-amber-600/30'
                                        : 'bg-slate-900/40 border-slate-950 hover:bg-slate-800/60 border border-transparent'}`}>
                        <span className="text-[11px] text-slate-400 w-4 shrink-0 pt-0.5">{i + 1}</span>
                        <CodeColored text={line.text} />
                        {answered && i === ex.correctLine && <span className="ml-auto text-xs">🐛</span>}
                    </motion.button>
                ))}
            </IDEBlock>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 3: CODE SCRAMBLE
   ═══════════════════════════════════════════ */
function CodeScramble({ ex, answered, onAnswer }) {
    const [pool, setPool] = useState(() => [...ex.pieces, ...ex.distractors].sort(() => Math.random() - 0.5))
    const [placed, setPlaced] = useState([])

    const addToPlaced = (piece) => { if (answered) return; haptic(); setPlaced(p => [...p, piece]); setPool(p => p.filter(x => x.id !== piece.id)) }
    const removeFromPlaced = (piece) => { if (answered) return; haptic(); setPool(p => [...p, piece]); setPlaced(p => p.filter(x => x.id !== piece.id)) }

    useEffect(() => {
        if (placed.length === ex.correctOrder.length && !answered) {
            const correct = JSON.stringify(placed.map(p => p.id)) === JSON.stringify(ex.correctOrder)
            onAnswer(correct, { placedIds: placed.map(p => p.id) })
        }
    }, [placed, answered, onAnswer, ex.correctOrder])

    return (
        <div>
            <p className="text-sm font-black text-white mb-1">{ex.prompt}</p>
            <p className="text-[11px] font-bold text-slate-400 mb-4">🧩 {t('Tap to arrange')}</p>
            <div className="rounded-2xl bg-slate-950 border-2 border-dashed border-slate-700/50 p-4 min-h-[100px] mb-5">
                {placed.length === 0 && <p className="text-xs font-bold text-slate-500 text-center mt-6">{t('Tap code pieces below')}</p>}
                <div className="space-y-2">
                    {placed.map((piece, i) => (
                        <motion.button key={piece.id} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                            whileTap={{ scale: 0.95 }} onClick={() => removeFromPlaced(piece)} disabled={answered}
                            className={`w-full text-left px-4 py-3 rounded-xl font-mono text-sm font-bold border-b-[4px] cursor-pointer transition-all
                                ${answered && ex.correctOrder[i] === piece.id ? 'bg-emerald-500/15 border-emerald-900 text-emerald-400 border border-emerald-700/30'
                                    : answered ? 'bg-red-500/15 border-red-900 text-red-400 border border-red-700/30'
                                        : 'bg-slate-800 border-slate-950 text-teal-300 border border-slate-700/30'}`}>
                            <span className="text-[11px] text-slate-400 mr-3">{i + 1}</span>{piece.text}
                        </motion.button>
                    ))}
                </div>
            </div>
            <div className="space-y-2">
                {pool.map(piece => (
                    <motion.button key={piece.id} whileTap={{ scale: 0.95 }} onClick={() => addToPlaced(piece)} disabled={answered}
                        className="w-full text-left px-4 py-3 rounded-xl font-mono text-sm font-bold bg-slate-800 border border-slate-700/30 border-b-[4px] border-b-slate-950 text-white cursor-pointer active:border-b-0 active:translate-y-[4px] transition-all">
                        {piece.text}
                    </motion.button>
                ))}
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 4: CONCEPT CARD — swipeable micro-lesson
   Looks the deck up by chapter + active language, so a learner who
   switches language mid-journey gets the lesson in that language.
   ═══════════════════════════════════════════ */
function ConceptCard({ ex, onFinish }) {
    const lang = getActiveLanguage()
    const deck = getConceptDeck(ex.chapter, lang)
    const accent = chapterColors[ex.chapter]?.accent || '#2DD4BF'

    // No deck authored for this chapter yet — say so and let the learner move
    // on rather than trapping them behind a CONTINUE that never unlocks.
    useEffect(() => { if (!deck) onFinish?.() }, [deck, onFinish])
    if (!deck) {
        return (
            <div className="rounded-2xl bg-slate-800 border border-slate-700/40 border-b-[4px] border-b-slate-950 p-5 text-center">
                <p className="text-3xl mb-2">📖</p>
                <p className="text-xs font-bold text-slate-400">{t('This concept lesson is coming soon.')}</p>
            </div>
        )
    }

    return <ConceptDeck deck={deck} accent={accent} onFinish={onFinish} />
}

/* ═══════════════════════════════════════════
   TYPE 5: OUTPUT PREDICT
   ═══════════════════════════════════════════ */
function OutputPredict({ ex, selected, setSelected, answered, onAnswer }) {
    // The terminal types the real output — so it must stay blank until the
    // learner has committed. Running it on mount printed the answer above the
    // options and turned every question of this type into a free point.
    const [termLine, setTermLine] = useState('')
    useEffect(() => {
        if (!answered) { setTermLine(''); return }
        let i = 0
        const interval = setInterval(() => { if (i <= ex.terminalOutput.length) { setTermLine(ex.terminalOutput.slice(0, i)); i++ } else clearInterval(interval) }, 100)
        return () => clearInterval(interval)
    }, [ex.terminalOutput, answered])
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <p className="text-sm font-black text-white mb-4">{ex.prompt}</p>
            <div className="mb-3"><IDEBlock>{ex.code.map((line, i) => (
                <div key={i} className="flex items-start gap-3 px-2 py-0.5">
                    <span className="text-[11px] text-slate-400 w-4 shrink-0">{i + 1}</span>
                    <CodeColored text={line.text} />
                </div>
            ))}</IDEBlock></div>
            <div className="rounded-xl bg-black border border-slate-700/30 p-3 mb-5 font-mono">
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-bold text-emerald-500">▸ {t('OUTPUT')}</span>
                    {!answered && <span className="text-[11px] font-bold text-slate-400">{t('runs after you answer')}</span>}
                </div>
                <div className="flex items-center gap-1">
                    <span className="text-emerald-400 text-sm">&gt;&gt;&gt;</span>
                    <span className="text-white text-sm font-bold">{termLine}</span>
                    <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity }} className="text-emerald-400 text-sm">▋</motion.span>
                </div>
            </div>
            <MCQGrid options={ex.options} selected={selected} onSelect={handleSelect} answered={answered} correct={ex.correct} />
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 6: FILL THE GAP
   ═══════════════════════════════════════════ */
function FillTheGap({ ex, answered, onAnswer }) {
    const [fills, setFills] = useState({})
    const [bankUsed, setBankUsed] = useState([])
    const handleFill = (word) => {
        if (answered) return; haptic()
        const gap = ex.codeParts.find(p => p.type === 'gap' && !fills[p.id])
        if (gap) {
            const nf = { ...fills, [gap.id]: word }; setFills(nf); setBankUsed(prev => [...prev, word])
            const allGaps = ex.codeParts.filter(p => p.type === 'gap')
            if (Object.keys(nf).length === allGaps.length) onAnswer(allGaps.every(g => nf[g.id] === ex.correctFill[g.id]), { fills: { ...nf } })
        }
    }
    const resetGap = (gapId) => {
        if (answered) return; const w = fills[gapId]; if (w) {
            setFills(p => { const n = { ...p }; delete n[gapId]; return n }); setBankUsed(p => p.filter(x => x !== w))
        }
    }
    return (
        <div>
            <p className="text-sm font-black text-white mb-1">{ex.prompt}</p>
            <p className="text-[11px] font-bold text-slate-400 mb-4">📝 {t('Tap words to fill the blanks')}</p>
            <IDEBlock>
                <div className="flex flex-wrap items-center gap-y-1">
                {ex.codeParts.map((part, i) => {
                    if (part.type === 'fixed') return <span key={i}><CodeColored text={part.text} /></span>
                    const filled = fills[part.id]
                    return (
                        <motion.button key={i} whileTap={{ scale: 0.95 }} onClick={() => resetGap(part.id)}
                            className={`inline-block min-w-[60px] max-w-[120px] px-2 py-1.5 rounded-lg border-b-[3px] mx-1 cursor-pointer transition-all text-xs truncate
                                ${filled ? answered && filled === ex.correctFill[part.id]
                                    ? 'bg-emerald-500/20 border-emerald-800 text-emerald-400 border border-emerald-700/30'
                                    : answered ? 'bg-red-500/20 border-red-800 text-red-400 border border-red-700/30'
                                        : 'bg-teal-500/20 border-teal-800 text-teal-300 border border-teal-700/30'
                                    : 'bg-slate-800 border-slate-900 border-2 border-dashed border-slate-600 text-slate-400'}`}>
                            {filled || '___'}
                        </motion.button>
                    )
                })}
                </div>
            </IDEBlock>
            <p className="text-[11px] font-extrabold text-slate-400 tracking-wider mb-2 mt-5">{t('WORD BANK')}</p>
            <div className="flex flex-wrap gap-2">
                {ex.bank.map((word, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.95 }} onClick={() => handleFill(word)} disabled={bankUsed.includes(word) || answered}
                        className={`px-4 py-2.5 rounded-xl font-mono text-sm font-bold border-b-[3px] cursor-pointer transition-all
                            ${bankUsed.includes(word) ? 'bg-slate-900 border-slate-950 text-slate-500 opacity-40'
                                : 'bg-slate-800 border-slate-950 text-white border border-slate-700/30 active:border-b-0 active:translate-y-[3px]'}`}>
                        {word}
                    </motion.button>
                ))}
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 7: PAIR MATCH
   ═══════════════════════════════════════════ */
function PairMatch({ ex, answered, onAnswer }) {
    const [selectedLeft, setSelectedLeft] = useState(null)
    const [matched, setMatched] = useState([])
    const [wrong, setWrong] = useState(null)
    const [wrongCount, setWrongCount] = useState(0)
    // Only the order is kept: the words come from `ex`, so the cards follow the language button.
    const shuffle = () => ex.pairs.map(p => p.id).sort(() => Math.random() - 0.5)
    const rightOrder = useState(shuffle)[0]
    const leftOrder = useState(shuffle)[0]
    const inOrder = ids => ids.map(id => ex.pairs.find(p => p.id === id))
    const shuffledRight = inOrder(rightOrder)
    const shuffledLeft = inOrder(leftOrder)
    const handleLeftClick = (id) => { if (answered || matched.includes(id)) return; haptic(); setSelectedLeft(id); setWrong(null) }
    const handleRightClick = (id) => {
        if (answered || !selectedLeft || matched.includes(id)) return; haptic()
        if (selectedLeft === id) {
            const nm = [...matched, id]; setMatched(nm); setSelectedLeft(null)
            if (nm.length === ex.pairs.length) onAnswer(true)
        } else {
            setWrong(id)
            const newCount = wrongCount + 1
            setWrongCount(newCount)
            if (newCount >= 3) onAnswer(false, { selectedAnswer: `${ex.pairs.find(p => p.id === selectedLeft)?.left} → ${ex.pairs.find(p => p.id === id)?.right}` })
            setTimeout(() => { setWrong(null); setSelectedLeft(null) }, 600)
        }
    }
    return (
        <div>
            <p className="text-sm font-black text-white mb-1">{ex.prompt}</p>
            <p className="text-[11px] font-bold text-slate-400 mb-5">🔗 {t('Tap a concept, then its match')}</p>
            <div className="flex gap-3">
                <div className="flex-1 space-y-2 min-w-0">
                    {shuffledLeft.map(p => (
                        <motion.button key={p.id} whileTap={{ scale: 0.95 }} onClick={() => handleLeftClick(p.id)}
                            className={`w-full py-3.5 px-3 rounded-xl font-bold text-xs border-b-[4px] transition-all cursor-pointer text-center truncate
                                ${matched.includes(p.id) ? 'bg-emerald-500/15 border-emerald-900 text-emerald-400 border border-emerald-700/30'
                                    : selectedLeft === p.id ? 'bg-teal-500/20 border-teal-800 text-teal-300 border border-teal-600/40 scale-105'
                                        : 'bg-slate-800 border-slate-950 text-white border border-slate-700/30'}`}>
                            {p.left}
                        </motion.button>
                    ))}
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                    {shuffledRight.map(p => (
                        <motion.button key={p.id} whileTap={{ scale: 0.95 }} onClick={() => handleRightClick(p.id)}
                            animate={wrong === p.id ? { x: [0, -4, 4, -4, 0] } : {}}
                            className={`w-full py-3.5 px-3 rounded-xl font-bold text-xs border-b-[4px] transition-all cursor-pointer text-center truncate
                                ${matched.includes(p.id) ? 'bg-emerald-500/15 border-emerald-900 text-emerald-400 border border-emerald-700/30'
                                    : wrong === p.id ? 'bg-red-500/15 border-red-900 text-red-400 border border-red-700/30'
                                        : 'bg-slate-800 border-slate-950 text-slate-300 border border-slate-700/30'}`}>
                            {p.right}
                        </motion.button>
                    ))}
                </div>
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 8: CODE REFACTOR CHALLENGE ✨ NEW
   ═══════════════════════════════════════════ */
function CodeRefactor({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🔧</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {/* Original messy code */}
            <p className="text-[11px] font-extrabold text-red-400/70 tracking-wider mb-2">{t('ORIGINAL CODE')}</p>
            <div className="mb-5">
                <IDEBlock>
                    {ex.originalCode.split('\n').map((line, i) => (
                        <div key={i} className="flex items-start gap-3 px-2 py-0.5">
                            <span className="text-[11px] text-slate-400 w-4 shrink-0">{i + 1}</span>
                            <CodeColored text={line} />
                        </div>
                    ))}
                </IDEBlock>
            </div>
            {/* Refactored options */}
            <p className="text-[11px] font-extrabold text-teal-400/70 tracking-wider mb-2">{t('PICK THE BEST REFACTOR')}</p>
            <div className="space-y-3">
                {ex.options.map((opt, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.97 }} onClick={() => handleSelect(i)} disabled={answered}
                        className={`w-full text-left rounded-2xl border-b-[4px] overflow-hidden transition-all cursor-pointer
                            ${answered && i === ex.correct ? 'border border-emerald-600/40 border-b-emerald-800 bg-emerald-500/5'
                                : answered && i === selected ? 'border border-red-600/40 border-b-red-800 bg-red-500/5'
                                    : selected === i ? 'border border-teal-600/40 border-b-teal-800 bg-teal-500/5'
                                        : 'border border-slate-700/30 border-b-slate-950 bg-slate-800 active:translate-y-[4px] active:border-b-0'}`}>
                        <div className="px-4 py-2 font-mono text-[11px] text-slate-300 whitespace-pre-wrap break-all overflow-hidden">{opt.code}</div>
                        <div className="px-4 py-2 border-t border-slate-700/20">
                            <span className="text-[11px] font-bold text-slate-400">{opt.label}</span>
                            {answered && i === ex.correct && <span className="ml-2 text-xs">✨ {t('Best!')}</span>}
                        </div>
                    </motion.button>
                ))}
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 9: ERROR DECODER ✨ NEW
   ═══════════════════════════════════════════ */
function ErrorDecoder({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🚨</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {/* Error traceback */}
            <div className="rounded-2xl bg-red-950/30 border border-red-800/30 border-b-[4px] border-b-red-950 p-4 mb-5 font-mono overflow-x-auto">
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-[11px] font-extrabold text-red-500 tracking-wider">⚠ {t('ERROR OUTPUT')}</span>
                </div>
                {ex.errorText.split('\n').map((line, i) => (
                    <div key={i} className="flex items-start gap-2 min-w-0">
                        <span className="text-red-400/60 text-[11px] shrink-0">│</span>
                        <span className={`text-xs break-all ${line.includes('Error') || line.includes('Exception') ? 'text-red-400 font-bold' : 'text-red-300/70'}`}>{line}</span>
                    </div>
                ))}
            </div>
            {/* Question */}
            <p className="text-sm font-bold text-white mb-3">{ex.question}</p>
            <div className="space-y-2">
                {ex.options.map((opt, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.97 }} onClick={() => handleSelect(i)} disabled={answered}
                        className={`w-full text-left px-4 py-3.5 rounded-xl font-bold text-sm border-b-[4px] transition-all cursor-pointer
                            ${answered && i === ex.correct ? 'bg-emerald-500/20 border-emerald-800 text-emerald-400 border border-emerald-600/40'
                                : answered && i === selected ? 'bg-red-500/20 border-red-800 text-red-400 border border-red-600/40'
                                    : selected === i ? 'bg-teal-500/20 border-teal-800 text-teal-300 border border-teal-600/40'
                                        : 'bg-slate-800 border-slate-950 text-white border border-slate-700/30 active:border-b-0 active:translate-y-[4px]'}`}>
                        {opt}
                    </motion.button>
                ))}
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 10: TERMINAL SIMULATOR ✨ NEW
   ═══════════════════════════════════════════ */
function TerminalSim({ ex, answered, onAnswer }) {
    const [history, setHistory] = useState(ex.terminalHistory || [])
    const [currentInput, setCurrentInput] = useState('')
    const [cmdIndex, setCmdIndex] = useState(0)
    const [wrongCount, setWrongCount] = useState(0)
    const inputRef = useRef(null)
    const scrollRef = useRef(null)

    useEffect(() => { inputRef.current?.focus() }, [])
    useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight) }, [history])

    const submitCommand = () => {
        if (answered || !currentInput.trim()) return
        haptic()
        const cmd = currentInput.trim()
        const expected = ex.expectedCommands[cmdIndex]
        const isMatch = cmd === expected

        setHistory(prev => [...prev,
        { type: 'input', text: cmd },
        { type: isMatch ? 'success' : 'error', text: isMatch ? '✓ Correct!' : '✗ Not quite, try again!' },
        ])
        setCurrentInput('')

        if (isMatch) {
            const nextIdx = cmdIndex + 1
            if (nextIdx >= ex.expectedCommands.length) {
                onAnswer(true)
            } else {
                setCmdIndex(nextIdx)
            }
        } else {
            const newWrongCount = wrongCount + 1
            setWrongCount(newWrongCount)
            if (newWrongCount >= 3) onAnswer(false, { selectedAnswer: cmd, expectedAnswer: expected })
        }
    }

    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">💻</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {/* Terminal window */}
            <div className="rounded-2xl bg-black border border-slate-700/50 border-b-[5px] border-b-slate-950 overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-800 bg-slate-900/50">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                    <span className="text-[11px] font-bold text-slate-400 ml-2">Terminal</span>
                </div>
                <div ref={scrollRef} className="p-4 font-mono text-sm min-h-[200px] max-h-[300px] overflow-y-auto space-y-1">
                    {history.map((line, i) => (
                        <div key={i} className={`text-xs ${line.type === 'system' ? 'text-slate-400'
                            : line.type === 'input' ? 'text-teal-300'
                                : line.type === 'success' ? 'text-emerald-400'
                                    : 'text-red-400'
                            }`}>
                            {line.type === 'input' && <span className="text-emerald-500 mr-2">❯</span>}
                            {line.text}
                        </div>
                    ))}
                    {/* Input line */}
                    {!answered && (
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-emerald-500 text-xs">❯</span>
                            <input ref={inputRef} value={currentInput} onChange={e => setCurrentInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && submitCommand()}
                                className="bg-transparent text-teal-300 text-xs outline-none flex-1 caret-teal-400 font-mono"
                                placeholder="type your code..." autoComplete="off" autoCapitalize="off" spellCheck="false" />
                            <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity }} className="text-teal-400 text-xs">▋</motion.span>
                        </div>
                    )}
                </div>
            </div>
            {/* Hint */}
            <div className="mt-3 px-3 py-2 rounded-xl bg-amber-500/5 border border-amber-700/20">
                <p className="text-[11px] font-bold text-amber-400/80">💡 Hint: {ex.hint}</p>
                <p className="text-[11px] text-amber-500/50 mt-1">Step {cmdIndex + 1} of {ex.expectedCommands.length}</p>
            </div>
            {/* Send button for mobile */}
            {!answered && (
                <motion.button whileTap={{ scale: 0.95 }} onClick={submitCommand}
                    className="w-full mt-3 py-3 rounded-xl font-black text-sm text-white bg-slate-800 border border-slate-700/30 border-b-[4px] border-b-slate-950 cursor-pointer active:border-b-0 active:translate-y-[4px] transition-all">
                    ⏎ RUN
                </motion.button>
            )}
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 11: ALGORITHM STEPPER ✨ NEW
   ═══════════════════════════════════════════ */
function AlgorithmStepper({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    const arrLen = ex.array?.length || 0
    // Responsive sizing: shrink boxes when array is large
    const boxSize = arrLen > 8 ? 'w-8 h-8 text-[11px]' : arrLen > 5 ? 'w-10 h-10 text-xs' : 'w-12 h-12 text-sm'
    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">📊</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {/* Array visualization */}
            <div className="rounded-2xl bg-slate-950 border border-slate-700/50 border-b-[4px] border-b-slate-950 p-5 mb-4 overflow-hidden">
                <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                    {ex.array.map((val, i) => (
                        <motion.div key={i}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: i * 0.05 }}
                            className={`${boxSize} rounded-xl border-b-[3px] flex items-center justify-center font-black shrink-0
                                ${i <= 1 ? 'bg-amber-500/20 border-amber-800 text-amber-400 border border-amber-600/30'
                                    : 'bg-slate-800 border-slate-950 text-white border border-slate-700/30'}`}>
                            {val}
                        </motion.div>
                    ))}
                </div>
                {/* Step indicator */}
                <div className="flex items-center gap-2 justify-center mb-3">
                    <span className="text-[11px] font-extrabold text-teal-400 tracking-wider">STEP {ex.step}</span>
                </div>
                <p className="text-xs font-bold text-slate-400 text-center leading-relaxed break-words">{ex.description}</p>
            </div>

            {/* Question */}
            <p className="text-sm font-bold text-white mb-3">{ex.question}</p>
            <MCQGrid options={ex.options} selected={selected} onSelect={handleSelect} answered={answered} correct={ex.correct} />
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 12: REAL WORLD CONNECT ✨ NEW
   ═══════════════════════════════════════════ */
function RealWorldConnect({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">🌍</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {/* Scenario card */}
            <div className="rounded-2xl bg-gradient-to-br from-purple-900/20 to-teal-900/20 border border-purple-700/20 border-b-[4px] border-b-purple-950 p-5 mb-5">
                <p className="text-[11px] font-extrabold text-purple-400/70 tracking-wider mb-2">{t('REAL WORLD SCENARIO')}</p>
                <p className="text-sm font-bold text-white leading-relaxed break-words">{ex.scenario}</p>
            </div>
            {/* Code options */}
            <p className="text-[11px] font-extrabold text-slate-400 tracking-wider mb-3">{t('WHICH CODE SOLVES THIS?')}</p>
            <div className="space-y-3">
                {ex.options.map((opt, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.97 }} onClick={() => handleSelect(i)} disabled={answered}
                        className={`w-full text-left rounded-2xl border-b-[4px] overflow-hidden transition-all cursor-pointer
                            ${answered && i === ex.correct ? 'border border-emerald-600/40 border-b-emerald-800 bg-emerald-500/5'
                                : answered && i === selected ? 'border border-red-600/40 border-b-red-800 bg-red-500/5'
                                    : selected === i ? 'border border-teal-600/40 border-b-teal-800 bg-teal-500/5'
                                        : 'border border-slate-700/30 border-b-slate-950 bg-slate-800 active:translate-y-[4px] active:border-b-0'}`}>
                        <div className="px-4 py-2 font-mono text-[11px] text-slate-300 whitespace-pre-wrap break-all overflow-hidden">{opt.code}</div>
                        <div className="px-4 py-2 border-t border-slate-700/20">
                            <span className="text-[11px] font-bold text-slate-400">{opt.label}</span>
                            {answered && i === ex.correct && <span className="ml-2 text-xs">✅</span>}
                        </div>
                    </motion.button>
                ))}
            </div>
        </div>
    )
}

/* ═══════════════════════════════════════════
   TYPE 13: COMPLEXITY MATCH (Big O) ✨ NEW
   Read two+ solutions and pick the more efficient one.
   Reveals each option's Big O + an explanation after answering.
   ═══════════════════════════════════════════ */
function ComplexityMatch({ ex, selected, setSelected, answered, onAnswer }) {
    const handleSelect = (idx) => { if (answered) return; setSelected(idx); onAnswer(idx === ex.correct, { selectedIndex: idx }) }
    return (
        <div>
            <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">⚡</span>
                <p className="text-sm font-black text-white">{ex.prompt}</p>
            </div>
            {ex.scenario && <p className="text-[11px] font-bold text-slate-400 mb-4">{ex.scenario}</p>}
            <p className="text-[11px] font-extrabold text-amber-400/70 tracking-wider mb-3 mt-4">{t('WHICH IS MORE EFFICIENT?')}</p>
            <div className="space-y-3">
                {ex.options.map((opt, i) => (
                    <motion.button key={i} whileTap={{ scale: 0.97 }} onClick={() => handleSelect(i)} disabled={answered}
                        className={`w-full text-left rounded-2xl border-b-[4px] overflow-hidden transition-all cursor-pointer relative
                            ${answered && i === ex.correct ? 'border border-emerald-600/40 border-b-emerald-800 bg-emerald-500/5'
                                : answered && i === selected ? 'border border-red-600/40 border-b-red-800 bg-red-500/5'
                                    : selected === i ? 'border border-teal-600/40 border-b-teal-800 bg-teal-500/5'
                                        : 'border border-slate-700/30 border-b-slate-950 bg-slate-800 active:translate-y-[4px] active:border-b-0'}`}>
                        <div className="flex items-center justify-between px-4 py-1.5 bg-slate-900/50 border-b border-slate-700/20">
                            <span className="text-[11px] font-bold text-slate-400">{opt.label}</span>
                            {answered && <span className={`text-[11px] font-black font-mono ${i === ex.correct ? 'text-emerald-400' : 'text-red-400/80'}`}>{opt.complexity}</span>}
                        </div>
                        <div className="px-4 py-2 font-mono text-[11px] text-slate-300 whitespace-pre-wrap break-all overflow-hidden">{opt.code}</div>
                        {answered && i === ex.correct && <div className="absolute top-1.5 right-3 text-xs">🏆</div>}
                    </motion.button>
                ))}
            </div>
            {answered && ex.explanation && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    className="mt-4 rounded-xl bg-amber-500/10 border border-amber-600/20 px-4 py-3">
                    <p className="text-[11px] font-bold text-amber-200/90 leading-relaxed">💡 {ex.explanation}</p>
                </motion.div>
            )}
        </div>
    )
}

/* ═══════════════════════════════════════════
   LESSON COMPLETE
   ═══════════════════════════════════════════ */
function LessonComplete({ hearts, total, correct, bestStreak = 0, fastestTime = Infinity, questionTimes = [], wrongQuestions = [], xpBreakdown = { base: 0, speed: 0, streak: 0 }, onClose }) {
    const pct = Math.round(((correct || 0) / total) * 100)
    const passed = hearts > 0
    const stars = hearts >= 3 ? 3 : hearts >= 2 ? 2 : hearts > 0 ? 1 : 0
    const [animPct, setAnimPct] = useState(0)
    const [animXP, setAnimXP] = useState(0)
    const [showReview, setShowReview] = useState(false)
    const [retryExercises, setRetryExercises] = useState(null)
    const reminder = useReminderAsk(wrongQuestions.length)
    const totalXP = passed ? (xpBreakdown.base + xpBreakdown.speed + xpBreakdown.streak) : 0
    const targetXP = totalXP || (passed ? 50 : 0)

    useEffect(() => {
        if (passed) {
            playCelebration()
            addXP(totalXP || 50)
            // Note: complete_lesson, complete_exercise, perfect_score tracked in App.jsx onLessonClose
            trackQuestEvent('read_lines', total * 10)
            profile.lessonsCompleted = (profile.lessonsCompleted || 0) + 1
            showAchievement('📚', t('Lesson Complete'), `${total} exercises finished!`)
            saveProgress()
        }
        // Animated counters
        let frame = 0
        const totalFrames = 40
        const interval = setInterval(() => {
            frame++
            setAnimPct(Math.round((pct * frame) / totalFrames))
            setAnimXP(Math.round((targetXP * frame) / totalFrames))
            if (frame >= totalFrames) clearInterval(interval)
        }, 25)
        return () => clearInterval(interval)
    }, [])

    // Keep this result component mounted while practising: remounting it would
    // repeat the reward/profile effect above.
    if (retryExercises) return <LessonScreen practice exercises={retryExercises} onClose={() => setRetryExercises(null)} />

    // Review Mistakes panel
    if (showReview) {
        return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="fixed inset-0 z-[300] flex flex-col" style={{ background: '#0F172A' }}>
                {/* Header */}
                <div className="shrink-0 px-5 py-4 flex items-center gap-3 border-b border-slate-800"
                    style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))' }}>
                    <button onClick={() => setShowReview(false)} className="text-slate-400 hover:text-white transition cursor-pointer p-1">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <h2 className="text-lg font-black text-white">{t('Review Mistakes')}</h2>
                    <span className="ml-auto text-xs font-bold text-red-400">❌ {wrongQuestions.length} {t('wrong')}</span>
                </div>
                {/* Wrong Questions List */}
                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                    {wrongQuestions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full gap-3">
                            <span className="text-5xl">🎉</span>
                            <p className="text-lg font-black text-white">{t('No mistakes!')}</p>
                            <p className="text-sm text-slate-400">{t('Perfect performance!')}</p>
                        </div>
                    ) : wrongQuestions.map((wq, i) => (
                        <motion.div key={i}
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="rounded-2xl bg-slate-800/70 border border-red-900/20 border-b-[3px] border-b-slate-950 p-4">
                            <div className="flex items-start gap-2 mb-2">
                                <span className="text-xs font-black text-red-400 bg-red-500/10 px-2 py-0.5 rounded-lg">{i + 1}</span>
                                <span className="text-[11px] font-bold text-slate-400 uppercase">{wq.type}</span>
                            </div>
                            <p className="text-sm font-bold text-slate-300 mb-2">{t(wq.prompt)}</p>
                            {wq.context && <pre className="text-xs whitespace-pre-wrap break-words text-amber-200 mb-3">{wq.context}</pre>}
                            {wq.code && <pre className="text-xs whitespace-pre overflow-x-auto bg-slate-950 rounded-xl p-3 mb-3" aria-label={t('Question code')}>{wq.code}</pre>}
                            <p className="text-xs font-black text-amber-400">{t('Your answer')}</p>
                            <pre className="text-xs whitespace-pre-wrap break-words text-slate-300 mb-3">{wq.selectedAnswer || t('Answer not recorded')}</pre>
                            <p className="text-xs font-black text-emerald-400">{t('Correct answer')}</p>
                            <pre className="text-xs whitespace-pre-wrap break-words text-emerald-200 mb-3">{wq.correctAnswer || t('Solution unavailable')}</pre>
                            <div className="flex items-start gap-3 border-t border-slate-700 pt-3">
                                <LivingOtter mood="thinking" size={48} showGlow={false} />
                                <div className="min-w-0">
                                    <p className="text-xs font-bold text-teal-300">{t(mistakeGuideKey(wq.type))}</p>
                                    <p className="text-xs leading-relaxed text-slate-300 mt-2">{wq.explanation || t('Read the solution step by step before continuing.')}</p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
                {/* Back Button */}
                <div className="shrink-0 px-5 py-4 border-t border-slate-800"
                    style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))' }}>
                    {buildMistakeRetry(wrongQuestions).length > 0 && <>
                        <p className="text-xs text-center text-slate-400 mb-3">{t('Practice does not change your lesson score or rewards.')}</p>
                        <button onClick={() => setRetryExercises(buildMistakeRetry(wrongQuestions))}
                            className="w-full py-4 mb-3 rounded-2xl font-black text-base text-slate-950 bg-teal-400 cursor-pointer">{t('Try these again')}</button>
                    </>}
                    <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowReview(false)}
                        className="w-full py-4 rounded-2xl font-black text-base text-white bg-slate-700 border-b-[6px] border-slate-900 active:translate-y-[6px] active:border-b-0 transition-all duration-75 cursor-pointer">
                        {t('CONTINUE')}
                    </motion.button>
                </div>
            </motion.div>
        )
    }

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="fixed inset-0 z-[300] flex overflow-y-auto" style={{ background: '#0F172A' }}>
            {/* Confetti */}
            {passed && <Confetti />}

            {/* Scrolls on small phones; m-auto keeps it centred when it fits. */}
            <div className="m-auto flex flex-col items-center text-center px-6 gap-4 relative z-10"
                style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))', paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))' }}>
                <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="text-6xl">{passed ? '🦦' : '😢'}</motion.div>
                <h2 className="text-2xl font-black text-white">{passed ? t('Lesson Complete!') : t('Try Again!')}</h2>

                {/* Stars */}
                {passed && (
                    <div className="flex gap-2">
                        {[0, 1, 2].map(s => (
                            <motion.div key={s} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }}
                                transition={{ delay: 0.3 + s * 0.2, type: 'spring', stiffness: 300 }}>
                                <svg className={`w-8 h-8 ${s < stars ? 'text-yellow-400' : 'text-slate-500'}`} fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* ═══ XP BREAKDOWN ═══ */}
                {passed && (xpBreakdown.base > 0 || totalXP > 0) && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                        className="w-full max-w-[280px] rounded-2xl bg-slate-800/60 border border-slate-700/30 px-4 py-3">
                        <p className="text-[11px] font-extrabold text-slate-400 tracking-wider mb-2">XP BREAKDOWN</p>
                        <div className="space-y-1.5">
                            <div className="flex justify-between items-center">
                                <span className="text-[11px] font-bold text-slate-400">📝 {t('Base')} ({correct}×15)</span>
                                <span className="text-[11px] font-black text-teal-400">+{xpBreakdown.base}</span>
                            </div>
                            {xpBreakdown.speed > 0 && (
                                <div className="flex justify-between items-center">
                                    <span className="text-[11px] font-bold text-slate-400">🔍 {t('Deep Read Bonus')}</span>
                                    <span className="text-[11px] font-black text-amber-400">+{xpBreakdown.speed}</span>
                                </div>
                            )}
                            {xpBreakdown.streak > 0 && (
                                <div className="flex justify-between items-center">
                                    <span className="text-[11px] font-bold text-slate-400">🔥 {t('Streak Bonus')}</span>
                                    <span className="text-[11px] font-black text-orange-400">+{xpBreakdown.streak}</span>
                                </div>
                            )}
                            <div className="border-t border-slate-700/50 pt-1.5 flex justify-between items-center">
                                <span className="text-xs font-black text-white">TOTAL</span>
                                <span className="text-base font-black text-teal-400">+{animXP} XP</span>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Main stats row */}
                <div className="flex gap-3">
                    <div className="rounded-2xl bg-slate-800 border-b-[4px] border-slate-950 px-4 py-3 text-center min-w-[70px]">
                        <p className="text-[11px] font-bold text-slate-400">{t('Accuracy')}</p>
                        <p className="text-lg font-black text-amber-400">{animPct}%</p>
                    </div>
                    <div className="rounded-2xl bg-slate-800 border-b-[4px] border-slate-950 px-4 py-3 text-center min-w-[70px]">
                        <p className="text-[11px] font-bold text-slate-400">{t('Hearts')}</p>
                        <p className="text-lg font-black text-pink-400">{hearts}/5</p>
                    </div>
                    <div className="rounded-2xl bg-slate-800 border-b-[4px] border-slate-950 px-4 py-3 text-center min-w-[70px]">
                        <p className="text-[11px] font-bold text-slate-400">{t('Correct')}</p>
                        <p className="text-lg font-black text-teal-400">{correct}/{total}</p>
                    </div>
                </div>

                {/* Detailed stats row */}
                <div className="flex gap-3">
                    {bestStreak >= 3 && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 }}
                            className="rounded-2xl bg-orange-500/10 border border-orange-700/20 border-b-[3px] border-b-orange-900 px-4 py-2 text-center">
                            <p className="text-[11px] font-bold text-slate-400">{t('Best Streak')}</p>
                            <p className="text-base font-black text-orange-400">🔥 {bestStreak}</p>
                        </motion.div>
                    )}
                    {fastestTime < Infinity && fastestTime < 10 && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 }}
                            className="rounded-2xl bg-amber-500/10 border border-amber-700/20 border-b-[3px] border-b-amber-900 px-4 py-2 text-center">
                            <p className="text-[11px] font-bold text-slate-400">{t('Fastest')}</p>
                            <p className="text-base font-black text-amber-400">⚡ {fastestTime.toFixed(1)}s</p>
                        </motion.div>
                    )}
                </div>

                {/* Mini time chart */}
                {questionTimes.length > 1 && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
                        className="w-full max-w-[280px] rounded-2xl bg-slate-800/50 border border-slate-700/30 px-4 py-3">
                        <p className="text-[11px] font-extrabold text-slate-400 tracking-wider mb-2">TIME PER QUESTION</p>
                        <div className="flex items-end gap-1 h-[40px]">
                            {questionTimes.map((time, i) => {
                                const maxT = Math.max(...questionTimes, 15)
                                const h = Math.max(4, (time / maxT) * 36)
                                return (
                                    <motion.div key={i}
                                        initial={{ height: 0 }} animate={{ height: h }}
                                        transition={{ delay: 0.9 + i * 0.05 }}
                                        className={`flex-1 rounded-t-sm ${time < 10 ? 'bg-teal-500' : time < 20 ? 'bg-amber-500' : 'bg-red-500'}`}
                                        title={`${time.toFixed(1)}s`} />
                                )
                            })}
                        </div>
                    </motion.div>
                )}

                <ReminderAsk {...reminder} />

                {/* ═══ REVIEW MISTAKES BUTTON ═══ */}
                {wrongQuestions.length > 0 && (
                    <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
                        whileTap={{ scale: 0.95 }} onClick={() => setShowReview(true)}
                        className="w-full max-w-[280px] py-3 rounded-2xl font-black text-sm text-red-300 bg-red-500/10 border border-red-700/20 border-b-[4px] border-b-red-900/30 active:translate-y-[4px] active:border-b-0 transition-all duration-75 cursor-pointer flex items-center justify-center gap-2">
                        <span>🔍</span> {t('Review Mistakes')} ({wrongQuestions.length})
                    </motion.button>
                )}

                {/* ═══ SHARE RESULT ═══ */}
                {passed && (
                    <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => nativeShare(`🦦 ${t('I just aced a Rheo lesson!')} ${stars}⭐ · ${pct}% · ${correct}/${total} ✅`, SHARE_URL)}
                        className="w-full max-w-[280px] py-3 rounded-2xl font-black text-sm text-purple-200 bg-purple-500/15 border border-purple-700/25 border-b-[4px] border-b-purple-900/40 active:translate-y-[4px] active:border-b-0 transition-all duration-75 cursor-pointer flex items-center justify-center gap-2">
                        <span>📤</span> {t('Share result')}
                    </motion.button>
                )}

                <motion.button whileTap={{ scale: 0.95 }} onClick={() => onClose({
                    completed: passed,
                    stars,
                    correct: correct || 0,
                    total,
                    // App.jsx fires the perfect_score quest event off this flag.
                    // It was never sent, so "Score 100% on a quiz" — a daily
                    // quest, two monthly quests and the Flawless achievement —
                    // could not be completed by any means.
                    perfect: passed && total > 0 && correct >= total,
                })}
                    className="w-full max-w-[280px] py-4 rounded-2xl font-black text-base text-white bg-teal-500 border-b-[6px] border-teal-700 active:translate-y-[6px] active:border-b-0 transition-all duration-75 cursor-pointer mt-2 sticky bottom-4 z-20">
                    {t('CONTINUE')}
                </motion.button>
            </div>
        </motion.div>
    )
}

/* ═══════════════════════════════════════════
   CODE COLORIZER
   ═══════════════════════════════════════════ */
function CodeColored({ text }) {
    const keywords = ['def', 'for', 'if', 'in', 'return', 'print', 'while', 'else', 'elif', 'range', 'True', 'False', 'None', 'import', 'from', 'class', 'and', 'or', 'not',
        'function', 'const', 'let', 'var', 'new', 'static', 'void', 'int', 'String', 'boolean', 'double', 'public', 'private', 'switch', 'case', 'break', 'typeof', 'instanceof']
    const builtins = ['len', 'range', 'print', 'int', 'str', 'list', 'append', 'console', 'log', 'System', 'out', 'println', 'push', 'size', 'add', 'Map', 'List', 'ArrayList', 'Array', 'Math']

    // Handle full-line comments first
    // whitespace-pre: leading indentation IS the semantics in Python — never collapse it
    if (text.trimStart().startsWith('#') || text.trimStart().startsWith('//')) {
        return <span className="text-slate-400 whitespace-pre">{text}</span>
    }

    const tokens = text.split(/(\s+|[()[\]{},.:;=+\-*/%<>!&|?]+|"[^"]*"|'[^']*'|`[^`]*`)/g).filter(Boolean)
    return (
        <span className="text-slate-300 whitespace-pre">
            {tokens.map((token, i) => {
                const t = token.trim()
                if (keywords.includes(t)) return <span key={i} className="text-purple-400">{token}</span>
                if (builtins.includes(t)) return <span key={i} className="text-sky-400">{token}</span>
                if (/^\d+$/.test(t)) return <span key={i} className="text-amber-300">{token}</span>
                if (/^["'`]/.test(t)) return <span key={i} className="text-emerald-400">{token}</span>
                if (/^#|^\/\//.test(t)) return <span key={i} className="text-slate-400">{token}</span>
                if (/^[()[\]{},.:;=+\-*/%<>!&|?]+$/.test(t)) return <span key={i} className="text-slate-400">{token}</span>
                return <span key={i}>{token}</span>
            })}
        </span>
    )
}

/* ═══════════════════════════════════════════
   CONFETTI EFFECT — LessonComplete celebration
   ═══════════════════════════════════════════ */
function Confetti() {
    const colors = ['#2DD4BF', '#FCD34D', '#FB923C', '#F472B6', '#38BDF8', '#A78BFA', '#34D399', '#F87171']
    const particles = useRef(
        Array.from({ length: 50 }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            color: colors[Math.floor(Math.random() * colors.length)],
            delay: Math.random() * 2,
            duration: 2 + Math.random() * 2,
            size: 4 + Math.random() * 6,
            rotation: Math.random() * 360,
            drift: (Math.random() - 0.5) * 40,
        }))
    ).current

    return (
        <div className="fixed inset-0 pointer-events-none z-[310] overflow-hidden">
            {particles.map(p => (
                <motion.div key={p.id}
                    initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
                    animate={{
                        y: '110vh',
                        x: `${p.x + p.drift}vw`,
                        opacity: [1, 1, 0],
                        rotate: p.rotation + 720,
                    }}
                    transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
                    style={{
                        position: 'absolute',
                        width: p.size,
                        height: p.size * 0.6,
                        backgroundColor: p.color,
                        borderRadius: 2,
                    }}
                />
            ))}
        </div>
    )
}

/* ═══════════════════════════════════════════
   ANSWER PARTICLES — sparkle/shake on answer
   ═══════════════════════════════════════════ */
function AnswerParticles({ type }) {
    const isCorrect = type === 'correct'
    const particles = useRef(
        Array.from({ length: 12 }, (_, i) => ({
            id: i,
            angle: (i / 12) * 360,
            distance: 30 + Math.random() * 50,
            size: 3 + Math.random() * 4,
            delay: Math.random() * 0.2,
        }))
    ).current

    return (
        <div className="fixed inset-0 pointer-events-none z-[310] flex items-center justify-center">
            {particles.map(p => {
                const rad = (p.angle * Math.PI) / 180
                const tx = Math.cos(rad) * p.distance
                const ty = Math.sin(rad) * p.distance
                return (
                    <motion.div key={p.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: tx, y: ty, opacity: 0, scale: 0 }}
                        transition={{ duration: 0.6, delay: p.delay, ease: 'easeOut' }}
                        style={{
                            position: 'absolute',
                            width: p.size,
                            height: p.size,
                            borderRadius: '50%',
                            backgroundColor: isCorrect ? '#34D399' : '#F87171',
                            boxShadow: `0 0 6px ${isCorrect ? '#34D399' : '#F87171'}`,
                        }}
                    />
                )
            })}
        </div>
    )
}
