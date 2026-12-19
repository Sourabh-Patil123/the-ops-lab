// The whole lesson as text: the narration, key idea and example commands of every scene.
// Rendered on the server, so it is in the page for readers, screen readers and search engines.
import type { Lesson } from '@/content/types';

export default function LessonText({ lesson }: { lesson: Lesson }) {
  return (
    <section className="panel ltext" aria-labelledby="ltext-h">
      <h2 id="ltext-h">Read this lesson</h2>
      <details>
        <summary>Show the whole lesson as text, scene by scene</summary>
        {lesson.will?.length ? (<><h3>In this lesson you will</h3><ul>{lesson.will.map((w, i) => <li key={i}>{w}</li>)}</ul></>) : null}
        {lesson.scenes!.map((s, i) => (
          <article key={i}>
            <h3>{i + 1}. {s.t}</h3>
            <p>{s.say}</p>
            <p className="lkey"><b>Key idea: </b><span dangerouslySetInnerHTML={{ __html: s.key }} /></p>
            {s.cmd.trim() && <pre tabIndex={0}><code>{s.cmd}</code></pre>}
          </article>
        ))}
      </details>
    </section>
  );
}
