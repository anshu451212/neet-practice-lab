import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOcrLanguage, normalizeQuestion, normalizeQuestionSet, createAttemptRecord, normalizeAttempt, validateBackup, buildAnalytics, restoreActiveSession } from './core.js';

const q = (id, subject='Physics', chapter='Kinematics', selected=0, answer=0) => ({
  id, classLevel:'11', subject, chapter, topic:'Motion', difficulty:'Medium', sourceType:'ai-generated-ncert-style',
  question:'A sample question?', options:['A','B','C','D'], answer, selected, seconds:23, marked:false, answerChanges:[]
});

test('valid question normalizes and dangerous fields are discarded', () => {
  const v = normalizeQuestion({...q('x'), extra:'ignored'});
  assert.equal(v.id, 'x'); assert.equal(v.options.length, 4); assert.equal('extra' in v, false);
});

test('invalid imports are rejected', () => {
  assert.throws(() => normalizeQuestionSet([{question:'bad', options:['a'], answer:8}]), /Question 1/);
  assert.throws(() => normalizeQuestion({...q('x'), answer:4}), /Answer/);
});

test('scoring and detailed answer snapshots are deterministic', () => {
  const active = {testId:'test-1',title:'Unit test',startedAt:'2026-12-01T00:00:00.000Z',duration:600,correct:4,wrong:-1,questions:[q('a','Physics','Kinematics',0,0),q('b','Biology','Cell',1,0),q('c','Chemistry','Bonding',null,2)]};
  const a = createAttemptRecord(active, new Date('2026-12-01T00:10:00.000Z'), ()=>'fixed-id', 1);
  assert.equal(a.correct,1); assert.equal(a.wrong,1); assert.equal(a.skipped,1); assert.equal(a.score,3);
  assert.equal(a.review[1].status,'incorrect'); assert.equal(a.review[2].status,'skipped');
  assert.equal(a.review[1].classLevel,'11'); assert.equal(a.totalSeconds,69);
});

test('legacy attempts migrate and backup validation blocks malformed structures', () => {
  const old = normalizeAttempt({title:'Old',date:'2025-01-01',total:1,correct:1,wrong:0,skipped:0,score:4,accuracy:100,review:[{...q('legacy'),isCorrect:true}]});
  assert.equal(old.correct,1); assert.equal(old.review[0].status,'correct');
  assert.throws(() => validateBackup({questions:{},tests:[]}), /arrays/);
  const clean = validateBackup({questions:[q('x')],tests:[old],pdfs:[],settings:{theme:'dark'}});
  assert.equal(clean.schemaVersion,3); assert.equal(clean.questions.length,1);
});

test('analytics computes subject, chapter, difficulty and time metrics', () => {
  const a = createAttemptRecord({title:'Analytics',duration:600,correct:4,wrong:-1,questions:[{...q('1','Physics','Motion',0,0),marked:true},q('2','Physics','Motion',1,0),q('3','Biology','Cell',1,1)]}, new Date(), ()=>'id', 1);
  const m = buildAnalytics([a]);
  assert.equal(m.testCount,1); assert.equal(m.attempted,3); assert.equal(m.correct,2); assert.equal(m.wrong,1);
  assert.equal(m.subjects.length,2); assert.equal(m.chapters.length,2); assert.equal(m.totalTime,69); assert.equal(m.markedForReview,1);
});

// Repeat the full deterministic scoring + backup + analytics loop 100 times.
test('100-cycle regression loop', () => {
  for (let i=0;i<100;i++) {
    const active = {testId:`loop-${i}`,title:`Cycle ${i}`,duration:300,correct:4,wrong:-1,questions:[q(`a-${i}`,'Physics','Motion',0,0),q(`b-${i}`,'Chemistry','Bonding',1,0),q(`c-${i}`,'Biology','Cell',null,2)]};
    const attempt = createAttemptRecord(active, new Date(`2026-12-01T00:${String(i%60).padStart(2,'0')}:00.000Z`), (()=>{let n=0;return ()=>`loopid-${i}-${++n}`})(), 1);
    const backup = validateBackup({questions:active.questions.map(x=>normalizeQuestion(x)),tests:[attempt],pdfs:[],settings:{theme:'system'}});
    const metrics = buildAnalytics(backup.tests);
    assert.equal(metrics.testCount,1); assert.equal(metrics.correct,1); assert.equal(metrics.wrong,1); assert.equal(metrics.skipped,1);
  }
});

test('imported result totals are recalculated from question snapshots', () => {
  const forged = normalizeAttempt({
    attemptId:'audit-1', testId:'audit-test', total:2, correct:2, wrong:0, skipped:0,
    score:999999, maxScore:999999, accuracy:100, correctMarks:4, wrongMarks:-1,
    review:[q('right','Physics','Motion',0,0), q('wrong','Physics','Motion',1,0)]
  });
  assert.equal(forged.correct,1);
  assert.equal(forged.wrong,1);
  assert.equal(forged.score,3);
  assert.equal(forged.maxScore,8);
  assert.equal(forged.accuracy,50);
});

test('analytics surfaces repeated mistakes, topic details, answer changes and time bands', () => {
  const a1=createAttemptRecord({title:'First',duration:300,correct:4,wrong:-1,questions:[{...q('repeat','Physics','Kinematics',1,0),topic:'Speed',seconds:105,answerChanges:[{from:0,to:1,at:'2026-12-01T00:00:00Z'}]}]},new Date('2026-12-01T00:05:00Z'),()=>'a1',1);
  const a2=createAttemptRecord({title:'Second',duration:300,correct:4,wrong:-1,questions:[{...q('repeat','Physics','Kinematics',2,0),topic:'Speed',seconds:40}]},new Date('2026-12-02T00:05:00Z'),()=>'a2',1);
  const m=buildAnalytics([a1,a2]);
  assert.equal(m.topics[0].name,'Physics · Kinematics · Speed');
  assert.equal(m.repeatMistakes[0].count,2);
  assert.equal(m.answerChangeQuestions,1);
  assert.equal(m.answerChangeEvents,1);
  assert.equal(m.timeBands.find(x=>x.name==='Over 90 seconds').questions,1);
  assert.equal(m.timeByStatus.find(x=>x.status==='incorrect').questions,2);
});

test('duplicate attempt IDs in a backup are made unique', () => {
  let n=0;
  const factory=()=>`replacement-${++n}`;
  const attempt={attemptId:'same-id',testId:'same-test',title:'Duplicate',total:0,review:[]};
  const backup=validateBackup({questions:[],tests:[attempt,attempt],pdfs:[]},factory);
  assert.notEqual(backup.tests[0].attemptId,backup.tests[1].attemptId);
});


test('active-test recovery preserves current question and zero-penalty custom marking', () => {
  const raw={testId:'resume-test',title:'Resume me',mode:'Timed',duration:600,remaining:100,lastPersistedAt:1000,correct:4,wrong:0,currentQuestionIndex:1,questions:[q('r1'),{...q('r2'),selected:2,answerChanges:[null,{from:1,to:2,at:'now'}]}],eventLog:[{type:'answer-change',questionId:'r2',from:1,to:2,at:'now'},{type:'evil',questionId:'r2'}]};
  const restored=restoreActiveSession(raw,16000,()=> 'resume-id');
  assert.equal(restored.currentQuestionIndex,1);
  assert.equal(restored.wrong,0);
  assert.equal(restored.remaining,85);
  assert.equal(restored.questions[1].selected,2);
  assert.equal(restored.questions[1].answerChanges.length,1);
  assert.equal(restored.eventLog.length,1);
  assert.equal(restoreActiveSession({questions:[]}),null);
});

test('question snapshots without an answer key are marked ungraded, not incorrectly wrong', () => {
  const attempt=createAttemptRecord({title:'Incomplete key',correct:4,wrong:-1,questions:[{...q('unkeyed','Chemistry','Mole Concept',2,0),answer:null}]},new Date('2026-12-01T00:10:00Z'),()=>'ungraded-id',1);
  assert.equal(attempt.ungraded,1);
  assert.equal(attempt.wrong,0);
  assert.equal(attempt.skipped,0);
  assert.equal(attempt.score,0);
  assert.equal(attempt.maxScore,0);
  const metrics=buildAnalytics([attempt]);
  assert.equal(metrics.ungraded,1);
  assert.equal(metrics.attempted,0);
});


test('OCR language selection supports English, Hindi and bilingual scans safely', () => {
  assert.equal(normalizeOcrLanguage('eng'), 'eng');
  assert.equal(normalizeOcrLanguage('hin'), 'hin');
  assert.equal(normalizeOcrLanguage('eng+hin'), 'eng+hin');
  assert.equal(normalizeOcrLanguage('unknown'), 'eng');
  assert.equal(normalizeOcrLanguage(null), 'eng');
});
