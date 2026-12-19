'use client';
// Three quick questions at the end of a lesson. The best score is saved (opslab-quiz) and counts toward the streak.
import { useEffect, useState } from 'react';
import type { Quiz } from '@/content/quizzes';
import { KEYS, logActivity, read, write } from '@/lib/progress';

export default function LessonQuiz({ lessonId, quiz }: { lessonId: string; quiz?: Quiz }) {
  const [picks, setPicks] = useState<(number | null)[]>(() => (quiz ?? []).map(() => null));
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => { const b = read<Record<string, number>>(KEYS.quiz, {})[lessonId]; setBest(typeof b === 'number' ? b : null); }, [lessonId]);
  if (!quiz?.length) return null;

  const answered = picks.filter((p) => p !== null).length;
  const score = picks.filter((p, i) => p === quiz[i].a).length;
  const choose = (qi: number, oi: number) => {
    if (picks[qi] !== null) return;
    const next = picks.map((p, i) => (i === qi ? oi : p));
    setPicks(next);
    if (next.every((p) => p !== null)) {                      // finished: keep the best score, count the day
      const s = next.filter((p, i) => p === quiz[i].a).length;
      const all = read<Record<string, number>>(KEYS.quiz, {});
      all[lessonId] = Math.max(all[lessonId] ?? 0, s);
      write(KEYS.quiz, all); setBest(all[lessonId]); logActivity();
    }
  };

  return (
    <section className="panel quiz" aria-labelledby="quiz-h">
      <div className="quiz-top">
        <h2 id="quiz-h">Check yourself</h2>
        <small>{answered < quiz.length ? `${quiz.length} quick questions` : `You got ${score} of ${quiz.length}`}{best !== null ? ` · best ${best}/${quiz.length}` : ''}</small>
      </div>
      <ol>
        {quiz.map((q, qi) => {
          const p = picks[qi];
          return (
            <li key={qi}>
              <p className="qq">{q.q}</p>
              <div className="qopts" role="group" aria-label={`Answers for question ${qi + 1}`}>
                {q.opts.map((o, oi) => {
                  const state = p === null ? '' : oi === q.a ? 'right' : oi === p ? 'wrong' : 'dim';
                  return (
                    <button key={oi} className={`qopt ${state}`} onClick={() => choose(qi, oi)} disabled={p !== null} aria-pressed={p === oi}>
                      <span className="ql">{'ABCD'[oi]}</span>{o}{state === 'right' ? <span className="sr-only"> (correct answer)</span> : state === 'wrong' ? <span className="sr-only"> (your answer, wrong)</span> : null}
                    </button>
                  );
                })}
              </div>
              {p !== null && <p className={`qwhy ${p === q.a ? 'ok' : 'no'}`} role="status"><b>{p === q.a ? 'Right.' : 'Not quite.'}</b> {q.why}</p>}
            </li>
          );
        })}
      </ol>
      {answered === quiz.length && (
        <div className="quiz-end">
          <b>{score === quiz.length ? 'All correct. Nice work.' : score === 0 ? 'Worth watching the lesson once more.' : 'Good. Re-read the ones you missed below.'}</b>
          <button className="btn" onClick={() => setPicks(quiz.map(() => null))}>Try again</button>
        </div>
      )}
    </section>
  );
}
