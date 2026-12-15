import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, CalendarDays, CheckCircle2, Download, Circle, ExternalLink, FileText, Link2, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { call, deadlinesIcs, embedUrl, fmtDate, type Assignment, type Criterion, type FileRef, type GradeColumn, type GradeRow, type Item, type ItemType, type Module, type Quiz, type QuizAttempt, type QuizQuestion, type Submission, type Topic } from './api';
import { Empty, Field, FileLink, FileUpload, Loading, Notice, Prose, useAction, useApi, ScrollRegion } from './ui';
import { useSession } from './session';
import type { TabProps } from './Course';

const ITEM_ICON = { page: FileText, video: PlayCircle, link: Link2 } as const;
const ITEM_LABEL: Record<ItemType, string> = { page: 'Reading', video: 'Video', link: 'Link' };
const toLocalInput = (iso: string) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

/* =============================================================== MODULES */

function ItemView({ item, view, base, reload }: { item: Item } & TabProps) {
  const all = view.course.modules.flatMap((m) => m.items);
  const i = all.findIndex((x) => x.id === item.id);
  const done = view.progress.includes(item.id);
  const { busy, error, run } = useAction();
  const embed = item.type === 'video' ? embedUrl(item.url) : '';
  const toggle = async () => { if (await run(() => call('progressSet', { courseId: view.course.id, itemId: item.id, done: !done }))) reload(); };
  return (
    <article className="lx-card lx-item" aria-labelledby="lx-item-title">
      <p className="lx-meta">{ITEM_LABEL[item.type]}{item.minutes ? ` · about ${item.minutes} min` : ''}</p>
      <h2 id="lx-item-title">{item.title}</h2>
      {embed && (
        <div className="lx-video"><iframe src={embed} title={item.title} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /></div>
      )}
      <Prose text={item.body} />
      {item.url && !embed && (
        <p><a className="lx-btn" href={item.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" /> Open {item.type === 'video' ? 'video' : 'link'}<span className="sr-only"> (opens in a new tab)</span></a></p>
      )}
      <Notice kind="error">{error}</Notice>
      <div className="lx-item-foot">
        {view.role === 'student' && (
          <button type="button" className={`lx-btn ${done ? 'lx-btn--ok' : 'lx-btn--primary'}`} onClick={toggle} disabled={busy} aria-pressed={done}>
            {done ? <><CheckCircle2 size={16} aria-hidden="true" /> Completed</> : 'Mark as complete'}
          </button>
        )}
        <span className="lx-pager">
          {i > 0 && <a href={`${base}/modules/${all[i - 1].id}`}>← Previous</a>}
          <a href={`${base}/modules`}>All modules</a>
          {i < all.length - 1 && <a href={`${base}/modules/${all[i + 1].id}`}>Next →</a>}
        </span>
      </div>
    </article>
  );
}

function ModuleEditor({ view, reload }: TabProps) {
  const [mods, setMods] = useState<Module[]>(() => structuredClone(view.course.modules));
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState('');
  const { busy, error, run } = useAction();
  const update = (fn: (m: Module[]) => void) => { const next = structuredClone(mods); fn(next); setMods(next); setDirty(true); setMsg(''); };
  const move = <T,>(arr: T[], from: number, to: number) => { if (to < 0 || to >= arr.length) return; const [x] = arr.splice(from, 1); arr.splice(to, 0, x); };
  const save = async () => {
    const r = await run(() => call<{ modules: Module[] }>('modulesSave', { courseId: view.course.id, modules: mods }));
    if (r) { setMods(r.modules); setDirty(false); setMsg('Modules saved.'); reload(); }
  };
  return (
    <section aria-labelledby="lx-edit-mods">
      <div className="lx-section-head">
        <h2 id="lx-edit-mods">Edit modules</h2>
        <button type="button" className="lx-btn lx-btn--primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}</button>
      </div>
      <Notice kind="error">{error}</Notice>
      <Notice kind="success">{msg}</Notice>
      {mods.length === 0 && <Empty>No modules yet. Add one for each week or topic.</Empty>}
      {mods.map((m, mi) => (
        <fieldset key={m.id || mi} className="lx-card lx-edit-mod">
          <legend className="sr-only">Module {mi + 1}</legend>
          <div className="lx-row lx-row--tight">
            <Field label={`Module ${mi + 1} title`} value={m.title} onChange={(e: { target: HTMLInputElement }) => update((a) => { a[mi].title = e.target.value; })} />
            <div className="lx-iconbtns">
              <button type="button" aria-label={`Move module ${mi + 1} up`} onClick={() => update((a) => move(a, mi, mi - 1))}><ArrowUp size={16} /></button>
              <button type="button" aria-label={`Move module ${mi + 1} down`} onClick={() => update((a) => move(a, mi, mi + 1))}><ArrowDown size={16} /></button>
              <button type="button" aria-label={`Delete module ${mi + 1}`} onClick={() => window.confirm(`Delete module "${m.title}" and its items?`) && update((a) => { a.splice(mi, 1); })}><Trash2 size={16} /></button>
            </div>
          </div>
          {m.items.map((it, ii) => (
            <div key={it.id || ii} className="lx-edit-item">
              <div className="lx-row lx-row--tight">
                <Field as="select" label="Type" value={it.type} onChange={(e: { target: HTMLSelectElement }) => update((a) => { a[mi].items[ii].type = e.target.value as ItemType; })}>
                  <option value="page">Reading (text)</option><option value="video">Video (YouTube/Vimeo link)</option><option value="link">Link (file, slides, website)</option>
                </Field>
                <Field label="Title" value={it.title} onChange={(e: { target: HTMLInputElement }) => update((a) => { a[mi].items[ii].title = e.target.value; })} />
                <Field label="Minutes" type="number" min={0} max={600} value={it.minutes} onChange={(e: { target: HTMLInputElement }) => update((a) => { a[mi].items[ii].minutes = Number(e.target.value); })} />
                <div className="lx-iconbtns">
                  <button type="button" aria-label={`Move ${it.title || 'item'} up`} onClick={() => update((a) => move(a[mi].items, ii, ii - 1))}><ArrowUp size={16} /></button>
                  <button type="button" aria-label={`Move ${it.title || 'item'} down`} onClick={() => update((a) => move(a[mi].items, ii, ii + 1))}><ArrowDown size={16} /></button>
                  <button type="button" aria-label={`Delete ${it.title || 'item'}`} onClick={() => update((a) => { a[mi].items.splice(ii, 1); })}><Trash2 size={16} /></button>
                </div>
              </div>
              {it.type !== 'page' && <Field label="Link (https://…)" type="url" value={it.url} onChange={(e: { target: HTMLInputElement }) => update((a) => { a[mi].items[ii].url = e.target.value; })} hint="For files, share them from Google Drive or OneDrive and paste the link." />}
              <Field as="textarea" label={it.type === 'page' ? 'Content' : 'Notes (optional)'} rows={it.type === 'page' ? 8 : 3} value={it.body} onChange={(e: { target: HTMLTextAreaElement }) => update((a) => { a[mi].items[ii].body = e.target.value; })} />
            </div>
          ))}
          <button type="button" className="lx-btn lx-btn--small" onClick={() => update((a) => { a[mi].items.push({ id: '', type: 'page', title: 'New item', body: '', url: '', minutes: 0 }); })}>
            <Plus size={14} aria-hidden="true" /> Add item
          </button>
        </fieldset>
      ))}
      <button type="button" className="lx-btn" onClick={() => update((a) => { a.push({ id: '', title: `Week ${a.length + 1}`, items: [] }); })}>
        <Plus size={16} aria-hidden="true" /> Add module
      </button>
    </section>
  );
}

export function Modules(props: TabProps) {
  const { view, sub, base } = props;
  const [editing, setEditing] = useState(false);
  const item = sub ? view.course.modules.flatMap((m) => m.items).find((i) => i.id === sub) : undefined;
  if (item) return <ItemView item={item} {...props} />;
  if (editing) return <><button type="button" className="lx-linkbtn" onClick={() => setEditing(false)}>← Back to modules</button><ModuleEditor {...props} /></>;
  return (
    <section aria-labelledby="lx-mods">
      <div className="lx-section-head">
        <h2 id="lx-mods">Modules</h2>
        {view.role === 'teacher' && <button type="button" className="lx-btn" onClick={() => setEditing(true)}>Edit modules</button>}
      </div>
      {view.course.modules.length === 0 ? <Empty>{view.role === 'teacher' ? 'Add modules with "Edit modules".' : 'Your lecturer has not added any content yet.'}</Empty> : (
        <ol className="lx-modules">
          {view.course.modules.map((m) => {
            const done = m.items.filter((i) => view.progress.includes(i.id)).length;
            return (
              <li key={m.id} className="lx-card">
                <h3>{m.title} {view.role === 'student' && m.items.length > 0 && <span className="lx-meta">{done}/{m.items.length} done</span>}</h3>
                <ul>
                  {m.items.map((i) => {
                    const Icon = ITEM_ICON[i.type];
                    const isDone = view.progress.includes(i.id);
                    return (
                      <li key={i.id}>
                        {view.role === 'student' && (isDone ? <CheckCircle2 size={16} className="lx-ok" aria-label="Completed" /> : <Circle size={16} className="lx-muted" aria-label="Not completed" />)}
                        <Icon size={16} aria-hidden="true" />
                        <a href={`${base}/modules/${i.id}`}>{i.title}</a>
                        <span className="lx-meta">{ITEM_LABEL[i.type]}{i.minutes ? ` · ${i.minutes} min` : ''}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ========================================================= ANNOUNCEMENTS */

export function Announcements({ view, reload }: TabProps) {
  const { busy, error, run } = useAction();
  const post = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => call('announcementPost', { courseId: view.course.id, ...Object.fromEntries(new FormData(form).entries()) }))) { form.reset(); reload(); }
  };
  const remove = async (id: string) => { if (window.confirm('Delete this announcement?') && await run(() => call('announcementDelete', { courseId: view.course.id, id }))) reload(); };
  return (
    <section aria-labelledby="lx-ann">
      <h2 id="lx-ann">Announcements</h2>
      {view.role === 'teacher' && (
        <form className="lx-card lx-form" onSubmit={post}>
          <h3>New announcement</h3>
          <Field label="Title" name="title" required maxLength={200} />
          <Field as="textarea" label="Message" name="body" required maxLength={10000} />
          <Notice kind="error">{error}</Notice>
          <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Posting…' : 'Post announcement'}</button>
        </form>
      )}
      {view.announcements.length === 0 ? <Empty>No announcements yet.</Empty> : view.announcements.map((a) => (
        <article key={a.id} className="lx-card lx-post">
          <h3>{a.title}</h3>
          <p className="lx-meta">{a.author} · {fmtDate(a.at)}</p>
          <Prose text={a.body} />
          {view.role === 'teacher' && <button type="button" className="lx-linkbtn" onClick={() => remove(a.id)}>Delete<span className="sr-only"> {a.title}</span></button>}
        </article>
      ))}
    </section>
  );
}

/* =========================================================== ASSIGNMENTS */

function AssignmentForm({ view, existing, onDone }: { view: TabProps['view']; existing?: Assignment; onDone: () => void }) {
  const { busy, error, run } = useAction();
  const [rubric, setRubric] = useState<Criterion[]>(() => structuredClone(existing?.rubric || []));
  const [files, setFiles] = useState<FileRef[]>(() => existing?.files || []);
  const rubricTotal = rubric.reduce((t, r) => t + (Number(r.points) || 0), 0);
  const updR = (fn: (r: Criterion[]) => void) => { const n = structuredClone(rubric); fn(n); setRubric(n); };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    const due = f.due ? new Date(String(f.due)).toISOString() : '';
    const clean = rubric.filter((r) => r.criterion.trim());
    if (await run(() => call('assignmentSave', { courseId: view.course.id, id: existing?.id, title: f.title, instructions: f.instructions, points: f.points, due, rubric: clean, files }))) onDone();
  };
  return (
    <form className="lx-card lx-form" onSubmit={submit}>
      <h3>{existing ? 'Edit assignment' : 'New assignment'}</h3>
      <Field label="Title" name="title" defaultValue={existing?.title} required maxLength={200} />
      <Field as="textarea" label="Instructions" name="instructions" defaultValue={existing?.instructions} rows={6} maxLength={20000} />
      <div className="lx-row">
        <Field label="Due date and time" name="due" type="datetime-local" defaultValue={toLocalInput(existing?.due || '')} />
        {rubric.length === 0
          ? <Field label="Points" name="points" type="number" min={1} max={1000} defaultValue={existing?.points ?? 100} required />
          : <p className="lx-meta">Total points: <strong>{rubricTotal}</strong> (from the marking guide)</p>}
      </div>
      <fieldset className="lx-edit-item">
        <legend>Marking guide (rubric, optional)</legend>
        <p className="lx-small">List what you will mark and the points for each. Students see the guide, and you mark each criterion.</p>
        {rubric.map((r, i) => (
          <div key={i} className="lx-row lx-row--tight">
            <Field label={`Criterion ${i + 1}`} value={r.criterion} maxLength={300} onChange={(e: { target: HTMLInputElement }) => updR((a) => { a[i].criterion = e.target.value; })} />
            <Field label="Points" type="number" min={1} max={1000} value={r.points} onChange={(e: { target: HTMLInputElement }) => updR((a) => { a[i].points = Number(e.target.value); })} />
            <button type="button" className="lx-linkbtn" aria-label={`Remove criterion ${i + 1}`} onClick={() => updR((a) => { a.splice(i, 1); })}><Trash2 size={14} /></button>
          </div>
        ))}
        {rubric.length < 12 && <button type="button" className="lx-btn lx-btn--small" onClick={() => updR((a) => { a.push({ criterion: '', points: 10 }); })}><Plus size={14} aria-hidden="true" /> Add criterion</button>}
      </fieldset>
      <fieldset className="lx-edit-item">
        <legend>Files for students (optional)</legend>
        {files.map((f, i) => (
          <p key={f.url} className="lx-meta"><a href={f.url} target="_blank" rel="noopener noreferrer">{f.name}</a> <button type="button" className="lx-btn lx-btn--small" onClick={() => setFiles(files.filter((_, n) => n !== i))}>Remove</button></p>
        ))}
        {files.length < 5 && <FileUpload courseId={view.course.id} label="Add a file (brief, template, reading)" value={null} onChange={(f) => { if (f) setFiles([...files, f]); }} />}
      </fieldset>
      <Notice kind="error">{error}</Notice>
      <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save assignment'}</button>
    </form>
  );
}

function GradeForm({ courseId, a, s, onDone }: { courseId: string; a: Assignment; s: Submission; onDone: () => void }) {
  const { busy, error, run } = useAction();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const f = Object.fromEntries(fd.entries());
    const scores = rubric.length ? rubric.map((_, i) => Number(fd.get(`score-${i}`) || 0)) : undefined;
    if (await run(() => call('grade', { courseId, assignmentId: a.id, userId: s.userId, grade: f.grade, feedback: f.feedback, scores }))) onDone();
  };
  const rubric = a.rubric || [];
  return (
    <form className="lx-form lx-grade-form" onSubmit={submit} aria-label={`Grade ${s.name}`}>
      {rubric.length > 0 && (
        <fieldset className="lx-edit-item">
          <legend>Marking guide</legend>
          {rubric.map((r, i) => (
            <Field key={i} label={`${r.criterion} (out of ${r.points})`} name={`score-${i}`} type="number" min={0} max={r.points} step="0.5" defaultValue={s.scores?.[i] ?? ''} required />
          ))}
        </fieldset>
      )}
      <div className="lx-row lx-row--tight">
        {rubric.length === 0 && <Field label={`Grade (out of ${a.points})`} name="grade" type="number" min={0} max={a.points} step="0.5" defaultValue={s.grade ?? ''} required />}
        <Field as="textarea" label="Feedback" name="feedback" rows={2} defaultValue={s.feedback} maxLength={10000} />
      </div>
      <Notice kind="error">{error}</Notice>
      <button type="submit" className="lx-btn lx-btn--small lx-btn--primary" disabled={busy}>{busy ? 'Saving…' : s.grade == null ? 'Save grade' : 'Update grade'}</button>
    </form>
  );
}

function SubmissionsList({ courseId, a }: { courseId: string; a: Assignment }) {
  const { data, error, loading, reload } = useApi<{ submissions: Submission[] }>('submissions', { courseId, assignmentId: a.id });
  if (loading && !data) return <Loading label="Loading submissions…" />;
  if (error) return <Notice kind="error">{error}</Notice>;
  const subs = data?.submissions || [];
  return (
    <section aria-labelledby="lx-subs">
      <h3 id="lx-subs">Submissions ({subs.length}) · graded {subs.filter((s) => s.grade != null).length}</h3>
      {subs.length === 0 ? <Empty>No submissions yet.</Empty> : subs.map((s) => (
        <article key={s.userId} className="lx-card lx-post">
          <h4>{s.name} {s.late && <span className="lx-tag lx-tag--warn">Late</span>} {s.grade != null && <span className="lx-tag lx-tag--ok">{s.grade}/{a.points}</span>}</h4>
          <p className="lx-meta">Submitted {fmtDate(s.at)}</p>
          <Prose text={s.text} />
          <FileLink file={s.file} />
          {s.link && <p><a href={s.link} target="_blank" rel="noopener noreferrer">Open attached link<span className="sr-only"> (opens in a new tab)</span></a></p>}
          <GradeForm courseId={courseId} a={a} s={s} onDone={reload} />
        </article>
      ))}
    </section>
  );
}

function RubricTable({ a, scores }: { a: Assignment; scores?: number[] | null }) {
  if (!a.rubric?.length) return null;
  return (
    <ScrollRegion label="Marking guide">
      <table className="lx-table">
        <caption>Marking guide</caption>
        <thead><tr><th scope="col">Criterion</th>{scores && <th scope="col">Your mark</th>}<th scope="col">Points</th></tr></thead>
        <tbody>{a.rubric.map((r, i) => <tr key={i}><td>{r.criterion}</td>{scores && <td>{scores[i] ?? '-'}</td>}<td>{r.points}</td></tr>)}</tbody>
      </table>
    </ScrollRegion>
  );
}

function AssignmentDetail({ a, view, reload }: { a: Assignment } & TabProps) {
  const [editing, setEditing] = useState(false);
  const [file, setFile] = useState<FileRef | null>(a.mine?.file || null);
  const { busy, error, run } = useAction();
  const { navigate } = useRouter();
  const mine = a.mine;
  const overdue = a.due && new Date(a.due) < new Date();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await run(() => call('submit', { courseId: view.course.id, assignmentId: a.id, ...Object.fromEntries(new FormData(e.currentTarget).entries()), file }))) reload();
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${a.title}" and all its submissions?`)) return;
    if (await run(() => call('assignmentDelete', { courseId: view.course.id, id: a.id }))) { reload(); navigate(`/learn/course/${view.course.id}/assignments`); }
  };
  return (
    <article aria-labelledby="lx-asg-title">
      <p><a href={`/learn/course/${view.course.id}/assignments`}>← All assignments</a></p>
      <div className="lx-card">
        <h2 id="lx-asg-title">{a.title}</h2>
        <p className="lx-meta">{a.points} points{a.due ? ` · due ${fmtDate(a.due)}` : ' · no deadline'}{overdue ? ' · deadline passed' : ''}</p>
        <Prose text={a.instructions} />
        {a.files?.map((f) => <FileLink key={f.url} file={f} />)}
        <RubricTable a={a} scores={view.role === 'student' && a.mine?.grade != null ? a.mine.scores : undefined} />
        {view.role === 'teacher' && (
          <p className="lx-actions">
            <button type="button" className="lx-btn lx-btn--small" onClick={() => setEditing(!editing)} aria-expanded={editing}>Edit</button>
            <button type="button" className="lx-btn lx-btn--small lx-btn--danger" onClick={remove} disabled={busy}>Delete</button>
          </p>
        )}
      </div>
      <Notice kind="error">{error}</Notice>
      {editing && <AssignmentForm view={view} existing={a} onDone={() => { setEditing(false); reload(); }} />}
      {view.role === 'teacher' ? <SubmissionsList courseId={view.course.id} a={a} /> : (
        <section className="lx-card" aria-labelledby="lx-my-sub">
          <h3 id="lx-my-sub">Your submission</h3>
          {mine && (
            <div className="lx-submitted">
              <p><strong>Submitted {fmtDate(mine.at)}</strong>{mine.late && <span className="lx-tag lx-tag--warn">Late</span>}</p>
              <Prose text={mine.text} />
              <FileLink file={mine.file} />
              {mine.link && <p><a href={mine.link} target="_blank" rel="noopener noreferrer">Your attached link<span className="sr-only"> (opens in a new tab)</span></a></p>}
              {mine.grade != null ? (
                <div className="lx-feedback">
                  <p className="lx-score">Grade: <strong>{mine.grade} / {a.points}</strong></p>
                  {mine.feedback && <><h4>Feedback from {mine.gradedBy}</h4><Prose text={mine.feedback} /></>}
                </div>
              ) : <p className="lx-meta">Waiting to be graded. You can resubmit until it is graded.</p>}
            </div>
          )}
          {(!mine || mine.grade == null) && (
            <form className="lx-form" onSubmit={submit}>
              <Field as="textarea" label="Your answer" name="text" rows={8} defaultValue={mine?.text} maxLength={50000} />
              <FileUpload courseId={view.course.id} label="Upload your file (optional)" value={file} onChange={setFile} />
              <Field label="Or a link to your file (optional)" name="link" type="url" defaultValue={mine?.link} hint="For files over 3 MB: upload to Google Drive or OneDrive, set sharing to 'anyone with the link', and paste the link." />
              <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Submitting…' : mine ? 'Resubmit' : 'Submit'}</button>
            </form>
          )}
        </section>
      )}
    </article>
  );
}

export function Assignments(props: TabProps) {
  const { view, sub, base, reload } = props;
  const [creating, setCreating] = useState(false);
  const a = sub ? view.assignments.find((x) => x.id === sub) : undefined;
  if (a) return <AssignmentDetail a={a} {...props} />;
  const status = (x: Assignment) => !x.mine ? (x.due && new Date(x.due) < new Date() ? 'Missing' : 'Not submitted') : x.mine.grade != null ? `Graded ${x.mine.grade}/${x.points}` : 'Submitted';
  return (
    <section aria-labelledby="lx-asgs">
      <div className="lx-section-head">
        <h2 id="lx-asgs">Assignments</h2>
        {view.role === 'teacher' && <button type="button" className="lx-btn" onClick={() => setCreating(!creating)} aria-expanded={creating}><Plus size={16} aria-hidden="true" /> New assignment</button>}
      </div>
      {creating && <AssignmentForm view={view} onDone={() => { setCreating(false); reload(); }} />}
      {view.assignments.length === 0 ? <Empty>No assignments yet.</Empty> : (
        <ul className="lx-rows">
          {view.assignments.map((x) => (
            <li key={x.id} className="lx-card">
              <a href={`${base}/assignments/${x.id}`}>{x.title}</a>
              <span className="lx-meta">{x.due ? `Due ${fmtDate(x.due)}` : 'No deadline'} · {x.points} pts</span>
              {view.role === 'student' && <span className={`lx-tag ${x.mine?.grade != null ? 'lx-tag--ok' : !x.mine ? 'lx-tag--warn' : ''}`}>{status(x)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* =============================================================== QUIZZES */

function QuizEditor({ view, existing, onDone }: { view: TabProps['view']; existing?: Quiz; onDone: () => void }) {
  const [qs, setQs] = useState<QuizQuestion[]>(() => existing ? structuredClone(existing.questions) : [{ q: '', options: ['', ''], answer: 0, explain: '' }]);
  const { busy, error, run } = useAction();
  const upd = (fn: (q: QuizQuestion[]) => void) => { const n = structuredClone(qs); fn(n); setQs(n); };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    const due = f.due ? new Date(String(f.due)).toISOString() : '';
    if (await run(() => call('quizSave', { courseId: view.course.id, id: existing?.id, title: f.title, instructions: f.instructions, points: f.points, maxAttempts: f.maxAttempts, due, questions: qs }))) onDone();
  };
  return (
    <form className="lx-card lx-form" onSubmit={submit}>
      <h3>{existing ? 'Edit quiz' : 'New quiz'}</h3>
      <Field label="Title" name="title" defaultValue={existing?.title} required maxLength={200} />
      <Field as="textarea" label="Instructions" name="instructions" rows={3} defaultValue={existing?.instructions} maxLength={5000} />
      <div className="lx-row">
        <Field label="Total points" name="points" type="number" min={1} max={1000} defaultValue={existing?.points ?? 10} required />
        <Field label="Attempts allowed" name="maxAttempts" type="number" min={1} max={20} defaultValue={existing?.maxAttempts ?? 1} required />
        <Field label="Close date (optional)" name="due" type="datetime-local" defaultValue={toLocalInput(existing?.due || '')} />
      </div>
      {qs.map((q, qi) => (
        <fieldset key={qi} className="lx-edit-item">
          <legend>Question {qi + 1}</legend>
          <Field as="textarea" label="Question" rows={2} value={q.q} required onChange={(e: { target: HTMLTextAreaElement }) => upd((a) => { a[qi].q = e.target.value; })} />
          {q.options.map((o, oi) => (
            <div key={oi} className="lx-option-edit">
              <input type="radio" name={`correct-${qi}`} checked={q.answer === oi} onChange={() => upd((a) => { a[qi].answer = oi; })} aria-label={`Option ${oi + 1} is the correct answer`} />
              <Field label={`Option ${oi + 1}`} value={o} onChange={(e: { target: HTMLInputElement }) => upd((a) => { a[qi].options[oi] = e.target.value; })} />
              {q.options.length > 2 && <button type="button" className="lx-linkbtn" aria-label={`Remove option ${oi + 1}`} onClick={() => upd((a) => { a[qi].options.splice(oi, 1); if ((a[qi].answer ?? 0) >= a[qi].options.length) a[qi].answer = 0; })}><Trash2 size={14} /></button>}
            </div>
          ))}
          <p className="lx-small">Select the circle next to the correct answer.</p>
          {q.options.length < 8 && <button type="button" className="lx-btn lx-btn--small" onClick={() => upd((a) => { a[qi].options.push(''); })}>Add option</button>}
          <Field label="Explanation shown after answering (optional)" value={q.explain || ''} onChange={(e: { target: HTMLInputElement }) => upd((a) => { a[qi].explain = e.target.value; })} />
          {qs.length > 1 && <button type="button" className="lx-linkbtn" onClick={() => upd((a) => { a.splice(qi, 1); })}>Remove question {qi + 1}</button>}
        </fieldset>
      ))}
      <button type="button" className="lx-btn" onClick={() => upd((a) => { a.push({ q: '', options: ['', ''], answer: 0, explain: '' }); })}><Plus size={16} aria-hidden="true" /> Add question</button>
      <Notice kind="error">{error}</Notice>
      <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save quiz'}</button>
    </form>
  );
}

function AttemptResult({ quiz, attempt }: { quiz: Quiz; attempt: QuizAttempt }) {
  return (
    <div className="lx-feedback">
      <p className="lx-score">Score: <strong>{attempt.score} / {quiz.points}</strong> ({attempt.correct} of {attempt.total} correct)</p>
      <ol className="lx-results">
        {quiz.questions.map((q, n) => {
          const r = attempt.results[n];
          return (
            <li key={n} className={r?.correct ? 'is-right' : 'is-wrong'}>
              <p><strong>{q.q}</strong></p>
              <p>{r?.correct ? '✓ Correct' : '✗ Incorrect'}: you answered “{r?.chosen != null ? q.options[r.chosen] : 'no answer'}”.{!r?.correct && r && <> Correct answer: “{q.options[r.answer]}”.</>}</p>
              {r?.explain && <p className="lx-meta">{r.explain}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function QuizDetail({ quiz, view, reload }: { quiz: Quiz } & TabProps) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null));
  const [taking, setTaking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [last, setLast] = useState<QuizAttempt | null>(null);
  const { busy, error, run } = useAction();
  const { navigate } = useRouter();
  const attempts = quiz.attempts || [];
  const left = quiz.maxAttempts - attempts.length;
  const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const blank = answers.filter((a) => a == null).length;
    if (blank && !window.confirm(`${blank} question${blank === 1 ? ' is' : 's are'} unanswered. Submit anyway?`)) return;
    const r = await run(() => call<{ attempt: QuizAttempt }>('quizAttempt', { courseId: view.course.id, quizId: quiz.id, answers }));
    if (r) { setLast(r.attempt); setTaking(false); reload(); window.scrollTo({ top: 0 }); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete "${quiz.title}" and all attempts?`)) return;
    if (await run(() => call('quizDelete', { courseId: view.course.id, id: quiz.id }))) { reload(); navigate(`/learn/course/${view.course.id}/quizzes`); }
  };
  return (
    <article aria-labelledby="lx-quiz-title">
      <p><a href={`/learn/course/${view.course.id}/quizzes`}>← All quizzes</a></p>
      <div className="lx-card">
        <h2 id="lx-quiz-title">{quiz.title}</h2>
        <p className="lx-meta">{quiz.questions.length} questions · {quiz.points} points · {quiz.maxAttempts} attempt{quiz.maxAttempts === 1 ? '' : 's'} allowed</p>
        <Prose text={quiz.instructions} />
        {view.role === 'teacher' && (
          <p className="lx-actions">
            <button type="button" className="lx-btn lx-btn--small" onClick={() => setEditing(!editing)} aria-expanded={editing}>Edit</button>
            <button type="button" className="lx-btn lx-btn--small lx-btn--danger" onClick={remove} disabled={busy}>Delete</button>
          </p>
        )}
        {view.role === 'student' && (
          <p>{best != null && <>Best score: <strong>{best} / {quiz.points}</strong> · </>}{left > 0 ? `${left} attempt${left === 1 ? '' : 's'} left` : 'No attempts left'}</p>
        )}
      </div>
      <Notice kind="error">{error}</Notice>
      {editing && <QuizEditor view={view} existing={quiz} onDone={() => { setEditing(false); reload(); }} />}
      {view.role === 'teacher' && !editing && (
        <section className="lx-card" aria-label="Answer key">
          <h3>Answer key</h3>
          <ol className="lx-results">{quiz.questions.map((q, n) => <li key={n}><strong>{q.q}</strong><br />Answer: {q.options[q.answer ?? 0]}</li>)}</ol>
        </section>
      )}
      {last && <AttemptResult quiz={quiz} attempt={last} />}
      {view.role === 'student' && !taking && left > 0 && (
        <button type="button" className="lx-btn lx-btn--primary" onClick={() => { setTaking(true); setLast(null); setAnswers(quiz.questions.map(() => null)); }}>
          {attempts.length ? 'Try again' : 'Start quiz'}
        </button>
      )}
      {taking && (
        <form className="lx-card lx-form lx-quiz" onSubmit={submit}>
          {quiz.questions.map((q, n) => (
            <fieldset key={n}>
              <legend>{n + 1}. {q.q}</legend>
              {q.options.map((o, oi) => (
                <label key={oi} className="lx-check">
                  <input type="radio" name={`q${n}`} checked={answers[n] === oi} onChange={() => setAnswers((a) => a.map((v, i) => (i === n ? oi : v)))} /> {o}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Marking…' : 'Submit answers'}</button>
        </form>
      )}
      {view.role === 'student' && !last && attempts.length > 0 && !taking && (
        <details className="lx-card"><summary>Review your last attempt</summary><AttemptResult quiz={quiz} attempt={attempts[attempts.length - 1]} /></details>
      )}
    </article>
  );
}

export function Quizzes(props: TabProps) {
  const { view, sub, base, reload } = props;
  const [creating, setCreating] = useState(false);
  const quiz = sub ? view.quizzes.find((q) => q.id === sub) : undefined;
  if (quiz) return <QuizDetail quiz={quiz} {...props} />;
  return (
    <section aria-labelledby="lx-quizzes">
      <div className="lx-section-head">
        <h2 id="lx-quizzes">Quizzes</h2>
        {view.role === 'teacher' && <button type="button" className="lx-btn" onClick={() => setCreating(!creating)} aria-expanded={creating}><Plus size={16} aria-hidden="true" /> New quiz</button>}
      </div>
      {creating && <QuizEditor view={view} onDone={() => { setCreating(false); reload(); }} />}
      {view.quizzes.length === 0 ? <Empty>No quizzes yet.</Empty> : (
        <ul className="lx-rows">
          {view.quizzes.map((q) => {
            const best = q.attempts?.length ? Math.max(...q.attempts.map((a) => a.score)) : null;
            return (
              <li key={q.id} className="lx-card">
                <a href={`${base}/quizzes/${q.id}`}>{q.title}</a>
                <span className="lx-meta">{q.questions.length} questions · {q.points} pts</span>
                {view.role === 'student' && <span className={`lx-tag ${best != null ? 'lx-tag--ok' : ''}`}>{best != null ? `Best ${best}/${q.points}` : 'Not attempted'}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* =========================================================== DISCUSSIONS */

function Thread({ topic, view, reload }: { topic: Topic } & TabProps) {
  const { user } = useSession();
  const canDelete = view.role === 'teacher' || topic.authorId === user?.id;
  const { busy, error, run } = useAction();
  const { navigate } = useRouter();
  const reply = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => call('topicReply', { courseId: view.course.id, topicId: topic.id, body: new FormData(form).get('body') }))) { form.reset(); reload(); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this discussion and all replies?')) return;
    if (await run(() => call('topicDelete', { courseId: view.course.id, topicId: topic.id }))) { reload(); navigate(`/learn/course/${view.course.id}/discussions`); }
  };
  return (
    <article aria-labelledby="lx-topic">
      <p><a href={`/learn/course/${view.course.id}/discussions`}>← All discussions</a></p>
      <div className="lx-card lx-post">
        <h2 id="lx-topic">{topic.title}</h2>
        <p className="lx-meta">{topic.author} · {fmtDate(topic.at)}</p>
        <Prose text={topic.body} />
        {canDelete && <button type="button" className="lx-linkbtn" onClick={remove}>Delete discussion</button>}
      </div>
      <h3>{topic.replies.length} repl{topic.replies.length === 1 ? 'y' : 'ies'}</h3>
      {topic.replies.map((r) => (
        <div key={r.id} className="lx-card lx-post lx-reply">
          <p className="lx-meta"><strong>{r.author}</strong> · {fmtDate(r.at)}</p>
          <Prose text={r.body} />
        </div>
      ))}
      <form className="lx-card lx-form" onSubmit={reply}>
        <Field as="textarea" label="Your reply" name="body" required rows={4} maxLength={10000} />
        <Notice kind="error">{error}</Notice>
        <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Posting…' : 'Post reply'}</button>
      </form>
    </article>
  );
}

export function Discussions(props: TabProps) {
  const { view, sub, base, reload } = props;
  const [creating, setCreating] = useState(false);
  const { busy, error, run } = useAction();
  const topic = sub ? view.topics.find((t) => t.id === sub) : undefined;
  if (topic) return <Thread topic={topic} {...props} />;
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await run(() => call('topicCreate', { courseId: view.course.id, ...Object.fromEntries(new FormData(e.currentTarget).entries()) }))) { setCreating(false); reload(); }
  };
  return (
    <section aria-labelledby="lx-disc">
      <div className="lx-section-head">
        <h2 id="lx-disc">Discussions</h2>
        <button type="button" className="lx-btn" onClick={() => setCreating(!creating)} aria-expanded={creating}><Plus size={16} aria-hidden="true" /> New discussion</button>
      </div>
      {creating && (
        <form className="lx-card lx-form" onSubmit={create}>
          <Field label="Title" name="title" required maxLength={200} />
          <Field as="textarea" label="Message" name="body" required maxLength={10000} />
          <Notice kind="error">{error}</Notice>
          <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Posting…' : 'Start discussion'}</button>
        </form>
      )}
      {view.topics.length === 0 ? <Empty>No discussions yet. Start one to ask a question or share an idea.</Empty> : (
        <ul className="lx-rows">
          {view.topics.map((t) => (
            <li key={t.id} className="lx-card">
              <a href={`${base}/discussions/${t.id}`}>{t.title}</a>
              <span className="lx-meta">{t.author} · {fmtDate(t.at)} · {t.replies.length} repl{t.replies.length === 1 ? 'y' : 'ies'}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ================================================================ GRADES */

type GradesData = { columns: GradeColumn[]; me?: GradeRow; students?: ({ id: string; name: string; email: string } & GradeRow)[] };

const cellText = (c: GradeColumn, g: GradeRow['cells'][number]) => g.status === 'graded' ? `${g.score}/${c.points}` : g.status === 'submitted' ? 'To grade' : '–';

export function Grades({ view }: TabProps) {
  const { data, error, loading } = useApi<GradesData>('grades', { courseId: view.course.id });
  if (loading && !data) return <Loading />;
  if (error || !data) return <Notice kind="error">{error}</Notice>;
  if (data.columns.length === 0) return <Empty>No assignments or quizzes yet, so there are no grades.</Empty>;

  if (data.me) {
    return (
      <section aria-labelledby="lx-my-grades">
        <h2 id="lx-my-grades">My grades</h2>
        <p className="lx-score">Current grade: <strong>{data.me.percent == null ? 'not graded yet' : `${data.me.percent}%`}</strong> <span className="lx-meta">(graded work only)</span></p>
        <ScrollRegion label="My grades">
          <table className="lx-table">
            <thead><tr><th scope="col">Item</th><th scope="col">Type</th><th scope="col">Score</th><th scope="col">Feedback</th></tr></thead>
            <tbody>
              {data.columns.map((c, n) => {
                const g = data.me!.cells[n];
                return (
                  <tr key={c.id}>
                    <th scope="row">{c.title}</th><td>{c.kind === 'quiz' ? 'Quiz' : 'Assignment'}</td>
                    <td>{g.status === 'graded' ? `${g.score} / ${c.points}` : g.status === 'submitted' ? 'Submitted, not graded' : 'Not submitted'}{g.late ? ' (late)' : ''}</td>
                    <td>{g.feedback || ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollRegion>
      </section>
    );
  }

  const students = data.students || [];
  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const head = ['Name', 'Email', ...data.columns.map((c) => `${c.title} (/${c.points})`), 'Overall %'];
    const rows = students.map((s) => [s.name, s.email, ...s.cells.map((g) => (g.status === 'graded' ? g.score ?? '' : '')), s.percent ?? '']);
    const blob = new Blob([[head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `${view.course.code.replace(/\s+/g, '_')}_grades.csv`; a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <section aria-labelledby="lx-gradebook">
      <div className="lx-section-head">
        <h2 id="lx-gradebook">Gradebook</h2>
        <button type="button" className="lx-btn" onClick={exportCsv} disabled={!students.length}>Download CSV</button>
      </div>
      {students.length === 0 ? <Empty>No students enrolled yet.</Empty> : (
        <ScrollRegion label="Gradebook">
          <table className="lx-table lx-gradebook">
            <thead><tr><th scope="col">Student</th>{data.columns.map((c) => <th key={c.id} scope="col">{c.title}<br /><span className="lx-meta">/{c.points}</span></th>)}<th scope="col">Overall</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.name}</th>
                  {data.columns.map((c, n) => <td key={c.id} className={s.cells[n].status === 'submitted' ? 'lx-todo' : ''}>{cellText(c, s.cells[n])}</td>)}
                  <td><strong>{s.percent == null ? '–' : `${s.percent}%`}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      )}
    </section>
  );
}

/* ============================================================== CALENDAR */

export function Calendar({ view, base }: TabProps) {
  const c = view.course;
  const events = [
    ...view.assignments.filter((a) => a.due).map((a) => ({ id: a.id, kind: 'Assignment', title: a.title, due: a.due, href: `${base}/assignments/${a.id}` })),
    ...view.quizzes.filter((q) => q.due).map((q) => ({ id: q.id, kind: 'Quiz', title: q.title, due: q.due as string, href: `${base}/quizzes/${q.id}` })),
  ].sort((x, y) => x.due.localeCompare(y.due));
  const months = new Map<string, typeof events>();
  for (const e of events) {
    const m = new Date(e.due).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    months.set(m, [...(months.get(m) || []), e]);
  }
  const download = () => {
    const ics = deadlinesIcs(`${c.code} deadlines`, events.map((e) => ({ id: e.id, title: `${c.code}: ${e.title} (${e.kind.toLowerCase()} due)`, due: e.due, url: `${window.location.origin}${e.href}` })));
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `${c.code}-deadlines.ics`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const today = new Date();
  return (
    <section aria-labelledby="lx-cal">
      <div className="lx-section-head">
        <h2 id="lx-cal"><CalendarDays size={22} aria-hidden="true" /> Calendar</h2>
        {events.length > 0 && <button type="button" className="lx-btn" onClick={download}><Download size={16} aria-hidden="true" /> Add to my calendar (.ics)</button>}
      </div>
      {c.liveUrl && (
        <div className="lx-card">
          <h3>Live classes</h3>
          {c.liveNote && <p>{c.liveNote}</p>}
          <a className="lx-btn lx-btn--primary" href={c.liveUrl} target="_blank" rel="noopener noreferrer">Join live class<span className="sr-only"> (opens in a new tab)</span></a>
        </div>
      )}
      {events.length === 0 ? <Empty>No dated assignments or quizzes yet.</Empty> : [...months.entries()].map(([m, list]) => (
        <div key={m} className="lx-card">
          <h3>{m}</h3>
          <ul className="lx-list">
            {list.map((e) => (
              <li key={e.id}>
                <a href={e.href}>{e.title}</a>
                <span className="lx-meta">{e.kind} due {fmtDate(e.due)}{new Date(e.due) < today ? ' · passed' : ''}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
