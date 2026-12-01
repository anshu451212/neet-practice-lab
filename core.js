/* NEET Practice Lab core: deterministic validation, scoring and analytics. */
export const SCHEMA_VERSION = 3;
export function normalizeOcrLanguage(value = 'eng') {
  return ['eng', 'hin', 'eng+hin'].includes(value) ? value : 'eng';
}

const str = (v, max = 500) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const num = (v, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const id = () => globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const safeId = (value, makeId = id) => { const v = str(value, 120); return /^[A-Za-z0-9_-]{1,120}$/.test(v) ? v : makeId(); };

export function normalizeQuestion(q, makeId = id) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) throw new Error('Each question must be an object.');
  const question = str(q.question, 5000);
  const options = Array.isArray(q.options) ? q.options.map(x => str(x, 1000)) : [];
  if (question.length < 3) throw new Error('Question text must contain at least 3 characters.');
  if (options.length !== 4 || options.some(x => !x)) throw new Error('Each question needs exactly four non-empty options.');
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) throw new Error('Answer must be an integer from 0 to 3.');
  const classLevel = ['11', '12'].includes(String(q.classLevel ?? q.class ?? '')) ? String(q.classLevel ?? q.class) : '';
  const difficultyRaw = str(q.difficulty || 'Medium', 30).toLowerCase();
  const difficulty = ['easy', 'medium', 'hard'].includes(difficultyRaw) ? difficultyRaw[0].toUpperCase() + difficultyRaw.slice(1) : 'Medium';
  const sourceRaw = str(q.sourceType || 'user-imported', 50).toLowerCase();
  const sourceType = ['pyq', 'ai-generated-ncert-style', 'ncert-derived', 'user-imported', 'sample'].includes(sourceRaw) ? sourceRaw : 'user-imported';
  return {
    id: safeId(q.id, makeId),
    classLevel,
    subject: str(q.subject || 'General', 40),
    chapter: str(q.chapter || 'Uncategorised', 120),
    topic: str(q.topic || '', 120),
    difficulty,
    sourceType,
    pyqYear: Number.isInteger(q.pyqYear) && q.pyqYear >= 2000 && q.pyqYear <= 2100 ? q.pyqYear : null,
    ncertReference: str(q.ncertReference || '', 180),
    question,
    options,
    answer: q.answer,
    explanation: str(q.explanation || '', 5000)
  };
}

export function normalizeQuestionSet(input, makeId = id) {
  if (!Array.isArray(input)) throw new Error('Question data must be a JSON array.');
  if (input.length > 10000) throw new Error('A single import is limited to 10,000 questions.');
  const seen = new Set();
  return input.map((q, i) => {
    let clean;
    try { clean = normalizeQuestion(q, makeId); }
    catch (e) { throw new Error(`Question ${i + 1}: ${e.message}`); }
    if (seen.has(clean.id)) clean.id = makeId();
    seen.add(clean.id);
    return clean;
  });
}

export function restoreActiveSession(raw, now = Date.now(), makeId = id) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.questions) || !raw.questions.length || raw.questions.length > 1000) return null;
  try {
    const questions = normalizeQuestionSet(raw.questions, makeId).map((q, i) => {
      const old = raw.questions[i] || {};
      return {
        ...q,
        selected: Number.isInteger(old.selected) && old.selected >= 0 && old.selected <= 3 ? old.selected : null,
        seconds: Math.max(0, Math.min(86400, Math.floor(num(old.seconds)))),
        marked: Boolean(old.marked),
        answerChanges: Array.isArray(old.answerChanges) ? old.answerChanges.slice(-100).filter(e => e && typeof e === 'object').map(e => ({
          from: Number.isInteger(e.from) && e.from >= 0 && e.from <= 3 ? e.from : null,
          to: Number.isInteger(e.to) && e.to >= 0 && e.to <= 3 ? e.to : null,
          at: str(e.at || '', 40)
        })) : []
      };
    });
    const validIds = new Set(questions.map(q => q.id));
    const eventLog = Array.isArray(raw.eventLog) ? raw.eventLog.slice(-2000).filter(e => e && ['answer-change', 'mark-toggle'].includes(e.type) && validIds.has(e.questionId)).map(e => ({
      type: e.type, questionId: e.questionId,
      ...(Number.isInteger(e.from) && e.from >= 0 && e.from <= 3 ? {from:e.from} : {}),
      ...(Number.isInteger(e.to) && e.to >= 0 && e.to <= 3 ? {to:e.to} : {}),
      ...(typeof e.marked === 'boolean' ? {marked:e.marked} : {}),
      at: str(e.at || '', 40)
    })) : [];
    const elapsed = Math.max(0, Math.floor((now - num(raw.lastPersistedAt, now)) / 1000));
    const mode = raw.mode === 'Untimed' ? 'Untimed' : 'Timed';
    const correctRaw = raw.correct == null ? 4 : num(raw.correct, 4);
    const wrongRaw = raw.wrong == null ? -1 : num(raw.wrong, -1);
    return {
      testId: safeId(raw.testId, makeId), title: str(raw.title || 'Practice Test', 160),
      testType: str(raw.testType || 'Practice', 60), mode,
      classLevel: str(raw.classLevel || 'All', 10), subjectFilter: str(raw.subjectFilter || 'All', 40),
      chapterFilter: str(raw.chapterFilter || 'All', 120), difficultyFilter: str(raw.difficultyFilter || 'All', 30),
      duration: Math.max(0, Math.min(43200, num(raw.duration))),
      correct: Math.max(1, Math.min(1000, correctRaw)), wrong: Math.max(-1000, Math.min(0, wrongRaw)),
      questions, eventLog, currentQuestionIndex: Math.max(0, Math.min(questions.length - 1, Math.floor(num(raw.currentQuestionIndex)))),
      startedAt: str(raw.startedAt || new Date(now).toISOString(), 40),
      remaining: mode === 'Timed' ? Math.max(0, Math.min(43200, Math.floor(num(raw.remaining)) - Math.min(elapsed, 86400))) : 0,
      lastPersistedAt: now
    };
  } catch {
    return null;
  }
}

function normalizeReview(q) {
  const selected = Number.isInteger(q.selected) && q.selected >= 0 && q.selected <= 3 ? q.selected : null;
  const answer = Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 ? q.answer : null;
  const status = selected === null ? 'skipped' : answer === null ? 'ungraded' : selected === answer ? 'correct' : 'incorrect';
  return {
    questionId: str(q.questionId || q.id || '', 120),
    classLevel: ['11', '12'].includes(String(q.classLevel)) ? String(q.classLevel) : '',
    subject: str(q.subject || 'General', 40),
    chapter: str(q.chapter || 'Uncategorised', 120),
    topic: str(q.topic || '', 120),
    difficulty: str(q.difficulty || 'Medium', 30),
    sourceType: str(q.sourceType || 'user-imported', 50),
    pyqYear: Number.isInteger(q.pyqYear) ? q.pyqYear : null,
    ncertReference: str(q.ncertReference || '', 180),
    question: str(q.question || '[Question text unavailable]', 5000),
    options: Array.isArray(q.options) ? q.options.slice(0, 4).map(x => str(x, 1000)) : [],
    answer,
    selected,
    marked: Boolean(q.marked),
    status,
    isCorrect: status === 'correct',
    seconds: Math.max(0, Math.round(num(q.seconds ?? q.timeSeconds))),
    answerChanges: Array.isArray(q.answerChanges) ? q.answerChanges.slice(-100).map(e => ({
      from: Number.isInteger(e?.from) && e.from >= 0 && e.from <= 3 ? e.from : null,
      to: Number.isInteger(e?.to) && e.to >= 0 && e.to <= 3 ? e.to : null,
      at: str(e?.at || '', 40)
    })) : [],
    explanation: str(q.explanation || '', 5000)
  };
}

export function createAttemptRecord(activeTest, now = new Date(), makeId = id, attemptNumber = 1) {
  if (!activeTest || !Array.isArray(activeTest.questions) || !activeTest.questions.length) throw new Error('Cannot submit an empty test.');
  const review = activeTest.questions.map(normalizeReview);
  const correct = review.filter(q => q.status === 'correct').length;
  const wrong = review.filter(q => q.status === 'incorrect').length;
  const skipped = review.filter(q => q.status === 'skipped').length;
  const ungraded = review.filter(q => q.status === 'ungraded').length;
  const attempted = correct + wrong;
  const correctMarks = num(activeTest.correct, 4);
  const wrongMarks = num(activeTest.wrong, -1);
  const score = correct * correctMarks + wrong * wrongMarks;
  const maxScore = Math.max(0, review.length - ungraded) * correctMarks;
  const totalSeconds = review.reduce((sum, q) => sum + q.seconds, 0);
  const startedAt = activeTest.startedAt || activeTest.started || now.toISOString();
  const submittedAt = now.toISOString();
  const elapsed = Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  return {
    attemptId: makeId(), testId: safeId(activeTest.testId, makeId), attemptNumber,
    title: str(activeTest.title || 'Practice Test', 160), testType: str(activeTest.testType || 'Practice', 60),
    mode: str(activeTest.mode || 'Timed', 30), classLevel: str(activeTest.classLevel || 'All', 10),
    subjectFilter: str(activeTest.subjectFilter || 'All', 40), chapterFilter: str(activeTest.chapterFilter || 'All', 120),
    difficultyFilter: str(activeTest.difficultyFilter || 'All', 30),
    date: submittedAt, startedAt, submittedAt, plannedDurationSeconds: Math.max(0, num(activeTest.duration)),
    elapsedSeconds: elapsed, totalSeconds, total: review.length, attempted, correct, wrong, skipped,
    correctMarks, wrongMarks, score, maxScore, ungraded,
    accuracy: attempted ? Math.round(correct / attempted * 1000) / 10 : 0,
    scorePercent: maxScore > 0 ? Math.round(score / maxScore * 1000) / 10 : 0,
    review
  };
}

export function normalizeAttempt(t, makeId = id) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) throw new Error('Invalid test attempt record.');
  const rawReview = Array.isArray(t.review) ? t.review : [];
  if (rawReview.length > 1000) throw new Error('A test attempt cannot contain more than 1,000 question snapshots.');
  const review = rawReview.map(normalizeReview);
  const hasReview = review.length > 0;
  const correct = hasReview ? review.filter(q => q.status === 'correct').length : Math.max(0, Math.round(num(t.correct)));
  const wrong = hasReview ? review.filter(q => q.status === 'incorrect').length : Math.max(0, Math.round(num(t.wrong)));
  const skipped = hasReview ? review.filter(q => q.status === 'skipped').length : Math.max(0, Math.round(num(t.skipped)));
  const ungraded = hasReview ? review.filter(q => q.status === 'ungraded').length : 0;
  const attempted = correct + wrong;
  const total = hasReview ? review.length : Math.max(0, Math.round(num(t.total, attempted + skipped)));
  const gradable = Math.max(0, total - ungraded);
  const date = str(t.date || t.submittedAt || new Date().toISOString(), 40);
  const correctMarks = Math.min(1000, Math.max(1, num(t.correctMarks, 4)));
  const wrongMarks = Math.min(0, Math.max(-1000, num(t.wrongMarks, -1)));
  const derivedScore = correct * correctMarks + wrong * wrongMarks;
  const derivedMaxScore = gradable * correctMarks;
  const eventLog = Array.isArray(t.eventLog) ? t.eventLog.slice(-2000).filter(e => e && ['answer-change', 'mark-toggle'].includes(e.type)).map(e => ({
    type: e.type,
    questionId: str(e.questionId || '', 120),
    from: Number.isInteger(e.from) && e.from >= 0 && e.from <= 3 ? e.from : null,
    to: Number.isInteger(e.to) && e.to >= 0 && e.to <= 3 ? e.to : null,
    ...(typeof e.marked === 'boolean' ? {marked:e.marked} : {}),
    at: str(e.at || '', 40), ...(Number.isInteger(e.eventIndex) && e.eventIndex >= 0 ? {eventIndex:e.eventIndex} : {})
  })) : [];
  return {
    attemptId: safeId(t.attemptId, makeId), testId: safeId(t.testId, makeId),
    attemptNumber: Math.max(1, Math.round(num(t.attemptNumber, 1))),
    title: str(t.title || 'Imported test attempt', 160), testType: str(t.testType || 'Practice', 60),
    mode: str(t.mode || 'Timed', 30), classLevel: str(t.classLevel || 'All', 10),
    subjectFilter: str(t.subjectFilter || 'All', 40), chapterFilter: str(t.chapterFilter || 'All', 120),
    difficultyFilter: str(t.difficultyFilter || 'All', 30), date,
    startedAt: str(t.startedAt || date, 40), submittedAt: str(t.submittedAt || date, 40),
    plannedDurationSeconds: Math.max(0, num(t.plannedDurationSeconds)), elapsedSeconds: Math.max(0, num(t.elapsedSeconds)),
    totalSeconds: Math.max(0, num(t.totalSeconds, review.reduce((s, q) => s + q.seconds, 0))),
    total, attempted, correct, wrong, skipped, ungraded, correctMarks, wrongMarks,
    // Recompute result totals from saved question snapshots rather than trusting imported summary fields.
    score: hasReview ? derivedScore : num(t.score, derivedScore),
    maxScore: hasReview ? derivedMaxScore : Math.max(0, num(t.maxScore, derivedMaxScore)),
    accuracy: attempted ? Math.round(correct / attempted * 1000) / 10 : 0,
    scorePercent: derivedMaxScore > 0 ? Math.round((hasReview ? derivedScore : num(t.score, derivedScore)) / derivedMaxScore * 1000) / 10 : 0,
    autoSubmitted: Boolean(t.autoSubmitted), eventLog, review
  };
}

export function validateBackup(raw, makeId = id) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Backup must be a JSON object.');
  if (!Array.isArray(raw.questions) || !Array.isArray(raw.tests)) throw new Error('Backup must contain question and test arrays.');
  if (raw.tests.length > 20000 || raw.questions.length > 20000) throw new Error('Backup exceeds the supported record limit.');
  const questions = normalizeQuestionSet(raw.questions, makeId);
  const attempts = raw.tests.map((t, i) => {
    try { return normalizeAttempt(t, makeId); }
    catch (e) { throw new Error(`Test record ${i + 1}: ${e.message}`); }
  });
  const attemptIds = new Set();
  for (const attempt of attempts) {
    while (attemptIds.has(attempt.attemptId)) attempt.attemptId = makeId();
    attemptIds.add(attempt.attemptId);
  }
  const pdfs = Array.isArray(raw.pdfs) ? raw.pdfs.slice(0, 500).map(p => ({
    id: str(p?.id, 120), name: str(p?.name || 'Imported PDF', 200),
    size: Math.max(0, num(p?.size)), pages: Math.max(0, Math.round(num(p?.pages))),
    text: str(p?.text || '', 80000), data: Array.isArray(p?.data) && p.data.length <= 1000000 ? p.data : null
  })) : [];
  return {
    schemaVersion: SCHEMA_VERSION, questions, tests: attempts, pdfs,
    settings: { theme: ['system', 'light', 'dark'].includes(raw.settings?.theme) ? raw.settings.theme : 'system' },
    user: null
  };
}

function aggregate(rows, key) {
  const groups = new Map();
  for (const q of rows) {
    const name = str(q[key] || 'Uncategorised', 120);
    if (!groups.has(name)) groups.set(name, { name, total: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, ungraded: 0, seconds: 0 });
    const g = groups.get(name); g.total++; g.seconds += q.seconds || 0;
    if (q.status === 'correct') { g.correct++; g.attempted++; }
    else if (q.status === 'incorrect') { g.wrong++; g.attempted++; }
    else if (q.status === 'ungraded') g.ungraded++;
    else g.skipped++;
  }
  return [...groups.values()].map(g => ({ ...g, accuracy: g.attempted ? Math.round(g.correct / g.attempted * 1000) / 10 : 0, avgSeconds: g.total ? Math.round(g.seconds / g.total) : 0 }));
}

export function buildAnalytics(attempts = []) {
  const tests = attempts.map(t => normalizeAttempt(t));
  const rows = tests.flatMap(t => t.review);
  const correct = rows.filter(q => q.status === 'correct').length;
  const wrong = rows.filter(q => q.status === 'incorrect').length;
  const skipped = rows.filter(q => q.status === 'skipped').length;
  const ungraded = rows.filter(q => q.status === 'ungraded').length;
  const attempted = correct + wrong;
  const subjects = aggregate(rows, 'subject').sort((a, b) => a.accuracy - b.accuracy);
  const classes = aggregate(rows, 'classLevel').sort((a, b) => a.name.localeCompare(b.name));
  const chapters = aggregate(rows.map(q => ({...q, chapterLabel: `${q.subject} · ${q.chapter}`})), 'chapterLabel').filter(x => x.attempted > 0).sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);
  const topics = aggregate(rows.map(q => ({...q, topicLabel: `${q.subject} · ${q.chapter} · ${q.topic || 'Topic not tagged'}`})), 'topicLabel').filter(x => x.attempted > 0).sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);
  const difficulties = aggregate(rows, 'difficulty');
  const sources = aggregate(rows, 'sourceType');
  const totalTime = rows.reduce((s, q) => s + q.seconds, 0);
  const changes = rows.filter(q => q.answerChanges.length > 0);
  const mistakeMap = new Map();
  for (const q of rows.filter(q => q.status === 'incorrect')) {
    const key = q.questionId || q.question;
    const current = mistakeMap.get(key) || {questionId:q.questionId, question:q.question, subject:q.subject, chapter:q.chapter, count:0, totalSeconds:0};
    current.count++; current.totalSeconds += q.seconds; mistakeMap.set(key, current);
  }
  const repeatMistakes = [...mistakeMap.values()].filter(x => x.count > 1).sort((a,b) => b.count-a.count).slice(0,20);
  const timeByStatus = ['correct','incorrect','skipped','ungraded'].map(status => {
    const selected = rows.filter(q => q.status === status);
    return {status, questions:selected.length, totalSeconds:selected.reduce((s,q)=>s+q.seconds,0), averageSeconds:selected.length?Math.round(selected.reduce((s,q)=>s+q.seconds,0)/selected.length):0};
  });
  const timeBands = [
    {name:'Under 30 seconds', min:0, max:29},
    {name:'30–90 seconds', min:30, max:90},
    {name:'Over 90 seconds', min:91, max:Infinity}
  ].map(b => ({name:b.name, questions:rows.filter(q=>q.seconds>=b.min&&q.seconds<=b.max).length}));
  return {
    testCount: tests.length, questionCount: rows.length, attempted, correct, wrong, skipped, ungraded,
    accuracy: attempted ? Math.round(correct / attempted * 1000) / 10 : 0,
    averageScore: tests.length ? Math.round(tests.reduce((s, t) => s + t.score, 0) / tests.length * 10) / 10 : 0,
    bestAccuracy: tests.length ? Math.max(...tests.map(t => t.accuracy)) : 0,
    totalTime, averageQuestionSeconds: rows.length ? Math.round(totalTime / rows.length) : 0,
    averageTestSeconds: tests.length ? Math.round(tests.reduce((s, t) => s + t.totalSeconds, 0) / tests.length) : 0,
    subjects, classes, chapters, topics, difficulties, sources, timeByStatus, timeBands,
    markedForReview: rows.filter(q => q.marked).length,
    answerChangeQuestions: changes.length,
    answerChangeEvents: changes.reduce((s,q)=>s+q.answerChanges.length,0),
    repeatMistakes,
    trend: tests.slice(-12).map(t => ({ date: t.date, title: t.title, score: t.score, accuracy: t.accuracy, attemptId: t.attemptId })),
    weakQuestions: rows.filter(q => q.status === 'incorrect').slice(-100)
  };
}
