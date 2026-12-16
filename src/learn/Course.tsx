import { useState, type FormEvent } from 'react';
import { useRouter } from '@/router/Router';
import { call, fmtDate, type CourseView, type User } from './api';
import { useSession } from './session';
import { LearnShell } from './shell';
import { SignIn } from './Home';
import { Empty, Field, Loading, Notice, Prose, useAction, useApi, ScrollRegion } from './ui';
import { Announcements, Assignments, Calendar, Discussions, Grades, Modules, Quizzes } from './CourseTabs';

export type MemberView = Extract<CourseView, { role: 'student' | 'teacher' }>;
export type TabProps = { view: MemberView; reload: () => void; sub?: string; base: string };

const TABS = [
  { id: '', label: 'Overview' },
  { id: 'modules', label: 'Modules' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'discussions', label: 'Discussions' },
  { id: 'grades', label: 'Grades' },
  { id: 'people', label: 'People', teacher: true },
  { id: 'settings', label: 'Settings', teacher: true },
];

function GuestCourse({ view, reload }: { view: Extract<CourseView, { role: 'guest' }>; reload: () => void }) {
  const { user } = useSession();
  const { busy, error, run } = useAction();
  const c = view.course;
  const enrol = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const key = String(new FormData(e.currentTarget).get('key') || '');
    if (await run(() => call('enrol', { courseId: c.id, key }))) reload();
  };
  return (
    <div className="lx-dash">
      <section className="lx-dash-main" aria-labelledby="lx-about-course">
        <h2 id="lx-about-course">About this course</h2>
        {c.description ? <Prose text={c.description} /> : <p>{c.summary}</p>}
        <h3>Course outline</h3>
        {c.outline.length ? (
          <ol className="lx-outline">{c.outline.map((m, i) => <li key={i}>{m.title} <span className="lx-meta">· {m.items} item{m.items === 1 ? '' : 's'}</span></li>)}</ol>
        ) : <Empty>The outline will appear here once the lecturer adds modules.</Empty>}
      </section>
      <aside className="lx-dash-side">
        <div className="lx-card">
          {user ? (
            <form className="lx-form" onSubmit={enrol} aria-labelledby="lx-enrol">
              <h2 id="lx-enrol">Enrol in {c.code}</h2>
              {c.needsKey && <Field label="Enrolment key" name="key" required autoComplete="off" hint="Your lecturer gives you this key." />}
              <Notice kind="error">{error}</Notice>
              <button type="submit" className="lx-btn lx-btn--primary lx-btn--block" disabled={busy}>{busy ? 'Enrolling…' : 'Enrol now'}</button>
            </form>
          ) : (
            <>
              <p className="lx-small">Sign in or create an account to enrol.</p>
              <SignIn />
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function Overview({ view, base }: TabProps) {
  const c = view.course;
  const total = c.modules.reduce((n, m) => n + m.items.length, 0);
  const done = view.progress.length;
  const next = c.modules.flatMap((m) => m.items).find((i) => !view.progress.includes(i.id));
  const upcoming = view.assignments.filter((a) => a.due && new Date(a.due) > new Date()).slice(0, 3);
  return (
    <div className="lx-dash">
      <section className="lx-dash-main" aria-labelledby="lx-overview">
        <h2 id="lx-overview">Welcome to {c.code}</h2>
        {c.description ? <Prose text={c.description} /> : <p>{c.summary || 'Your lecturer has not added a course description yet.'}</p>}
        {view.role === 'student' && total > 0 && (
          <div className="lx-card lx-resume">
            <div className="lx-progress" role="progressbar" aria-label="Course progress" aria-valuenow={Math.round((100 * done) / total)} aria-valuemin={0} aria-valuemax={100}>
              <span className="lx-progress-track"><span style={{ width: `${(100 * done) / total}%` }} /></span> <em>{done} of {total} items complete</em>
            </div>
            {next && <a className="lx-btn lx-btn--primary" href={`${base}/modules/${next.id}`}>{done ? 'Continue' : 'Start'}: {next.title}</a>}
          </div>
        )}
      </section>
      <aside className="lx-dash-side">
        <div className="lx-card">
          <h2>Course details</h2>
          <dl className="lx-dl">
            <dt>Lecturers</dt><dd>{c.lecturerNames.join(', ')}</dd>
            <dt>Students</dt><dd>{view.students}</dd>
            <dt>Modules</dt><dd>{c.modules.length}</dd>
            {view.role === 'teacher' && <><dt>Status</dt><dd>{c.published ? 'Published' : 'Draft (students cannot see it)'}</dd></>}
          </dl>
        </div>
        {c.liveUrl && (
          <div className="lx-card">
            <h2>Live classes</h2>
            {c.liveNote && <p>{c.liveNote}</p>}
            <a className="lx-btn lx-btn--primary" href={c.liveUrl} target="_blank" rel="noopener noreferrer">Join live class<span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        )}
        <div className="lx-card">
          <h2>Coming up</h2>
          {upcoming.length ? (
            <ul className="lx-list">{upcoming.map((a) => <li key={a.id}><a href={`${base}/assignments/${a.id}`}>{a.title}</a><span className="lx-meta">due {fmtDate(a.due)}</span></li>)}</ul>
          ) : <Empty>No upcoming deadlines.</Empty>}
        </div>
      </aside>
    </div>
  );
}

function Settings({ view, reload }: TabProps) {
  const { navigate } = useRouter();
  const c = view.course;
  const save = useAction();
  const del = useAction();
  const [msg, setMsg] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setMsg('');
    const r = await save.run(() => call('courseUpdate', {
      courseId: c.id, code: f.get('code'), title: f.get('title'), summary: f.get('summary'),
      description: f.get('description'), enrolKey: f.get('enrolKey'), published: f.get('published') === 'on',
      liveUrl: f.get('liveUrl'), liveNote: f.get('liveNote'),
    }));
    if (r) { setMsg('Settings saved.'); reload(); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${c.code} and everything in it (content, submissions, grades)? This cannot be undone.`)) return;
    if (await del.run(() => call('courseDelete', { courseId: c.id }))) navigate('/learn/dashboard');
  };
  return (
    <div className="lx-narrow lx-wide">
      <form className="lx-card lx-form" onSubmit={submit} aria-labelledby="lx-settings">
        <h2 id="lx-settings">Course settings</h2>
        <div className="lx-row">
          <Field label="Course code" name="code" defaultValue={c.code} required maxLength={20} />
          <Field label="Course title" name="title" defaultValue={c.title} required maxLength={160} />
        </div>
        <Field label="Short summary" name="summary" defaultValue={c.summary} maxLength={400} hint="Shown in the course catalogue." />
        <Field as="textarea" label="Course description" name="description" defaultValue={c.description} rows={8} maxLength={20000} hint="Aims, learning outcomes, assessment and reading list." />
        <Field label="Enrolment key (optional)" name="enrolKey" defaultValue={view.enrolKey || ''} maxLength={60} autoComplete="off" hint="If set, students need this key to enrol. Leave empty for open enrolment." />
        <div className="lx-row">
          <Field label="Live class link (optional)" name="liveUrl" type="url" defaultValue={c.liveUrl || ''} maxLength={500} hint="A Zoom, Google Meet or Microsoft Teams meeting link. Students see a Join button." />
          <Field label="When live classes happen" name="liveNote" defaultValue={c.liveNote || ''} maxLength={300} hint="For example: Tuesdays and Thursdays, 6:00 to 8:00 PM" />
        </div>
        <label className="lx-check"><input type="checkbox" name="published" defaultChecked={c.published} /> Published (students can find and enrol)</label>
        <Notice kind="error">{save.error}</Notice>
        <Notice kind="success">{msg}</Notice>
        <button type="submit" className="lx-btn lx-btn--primary" disabled={save.busy}>{save.busy ? 'Saving…' : 'Save settings'}</button>
      </form>
      <section className="lx-card lx-danger" aria-labelledby="lx-danger">
        <h2 id="lx-danger">Delete course</h2>
        <p>Removes the course, its content, submissions and grades for everyone.</p>
        <Notice kind="error">{del.error}</Notice>
        <button type="button" className="lx-btn lx-btn--danger" onClick={remove} disabled={del.busy}>Delete this course</button>
      </section>
    </div>
  );
}

function People({ view }: TabProps) {
  const c = view.course;
  const { data, error, loading, reload } = useApi<{ students: User[]; lecturers: string[] }>('people', { courseId: c.id });
  const act = useAction();
  const [msg, setMsg] = useState('');
  const addLecturer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setMsg('');
    if (await act.run(() => call('courseAddLecturer', { courseId: c.id, email: new FormData(form).get('email') }))) { setMsg('Lecturer added.'); form.reset(); reload(); }
  };
  const removeStudent = async (u: User) => {
    if (!window.confirm(`Remove ${u.name} from ${c.code}?`)) return;
    if (await act.run(() => call('removeStudent', { courseId: c.id, userId: u.id }))) reload();
  };
  return (
    <div className="lx-dash">
      <section className="lx-dash-main" aria-labelledby="lx-students">
        <h2 id="lx-students">Students {data && `(${data.students.length})`}</h2>
        <Notice kind="error">{act.error}</Notice>
        {loading ? <Loading /> : error ? <Notice kind="error">{error}</Notice> : data && (data.students.length ? (
          <ScrollRegion label="Enrolled students">
            <table className="lx-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.students.map((u) => (
                  <tr key={u.id}><th scope="row">{u.name}</th><td><a href={`mailto:${u.email}`}>{u.email}</a></td>
                    <td><button type="button" className="lx-linkbtn" onClick={() => removeStudent(u)}>Remove<span className="sr-only"> {u.name}</span></button></td></tr>
                ))}
              </tbody>
            </table>
          </ScrollRegion>
        ) : <Empty>No students are enrolled yet. Share the course link{view.enrolKey ? ' and enrolment key' : ''} with your class.</Empty>)}
      </section>
      <aside className="lx-dash-side">
        <div className="lx-card">
          <h2>Lecturers</h2>
          <ul className="lx-list">{c.lecturerNames.map((n) => <li key={n}>{n}</li>)}</ul>
          <form className="lx-form" onSubmit={addLecturer}>
            <Field label="Add a co-lecturer by email" name="email" type="email" required />
            <Notice kind="success">{msg}</Notice>
            <button type="submit" className="lx-btn" disabled={act.busy}>Add lecturer</button>
          </form>
        </div>
      </aside>
    </div>
  );
}

export function CoursePage({ courseId, tab = '', sub }: { courseId: string; tab?: string; sub?: string }) {
  const { ready } = useSession();
  const { data, error, reload } = useApi<CourseView>('courseGet', { courseId }, ready);
  const base = `/learn/course/${courseId}`;

  if (!ready || (!data && !error)) return <LearnShell title="Loading course…"><Loading /></LearnShell>;
  if (error || !data) {
    return (
      <LearnShell title={<>Course <em>unavailable</em></>} crumbs={[{ label: 'All courses', path: '/learn/courses' }]}>
        <Notice kind="error">{error || 'Course not found.'}</Notice>
        <p><a href="/learn/courses">Back to the course catalogue</a></p>
      </LearnShell>
    );
  }
  const c = data.course;
  const crumbs = [{ label: 'All courses', path: '/learn/courses' }, { label: c.code, path: base }];
  if (data.role === 'guest') {
    return <LearnShell eyebrow={c.code} title={c.title} subtitle={c.summary} crumbs={crumbs}><GuestCourse view={data} reload={reload} /></LearnShell>;
  }
  const tabs = TABS.filter((t) => !t.teacher || data.role === 'teacher');
  const current = tabs.find((t) => t.id === tab) || tabs[0];
  const props: TabProps = { view: data, reload, sub, base };
  const panels: Record<string, (p: TabProps) => JSX.Element> = {
    '': Overview, modules: Modules, announcements: Announcements, assignments: Assignments,
    quizzes: Quizzes, calendar: Calendar, discussions: Discussions, grades: Grades, people: People, settings: Settings,
  };
  const Panel = panels[current.id];
  return (
    <LearnShell eyebrow={`${c.code}${data.role === 'teacher' && !c.published ? ' · Draft' : ''}`} title={c.title} subtitle={c.summary}
      crumbs={current.id ? [...crumbs, { label: current.label, path: `${base}/${current.id}` }] : crumbs}>
      <nav className="lx-tabs" aria-label={`${c.code} sections`}>
        <ul>
          {tabs.map((t) => (
            <li key={t.id}><a href={t.id ? `${base}/${t.id}` : base} aria-current={t.id === current.id ? 'page' : undefined}>{t.label}</a></li>
          ))}
        </ul>
      </nav>
      <Panel {...props} />
    </LearnShell>
  );
}
