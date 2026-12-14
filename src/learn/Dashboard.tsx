import { useState, type FormEvent } from 'react';
import { CalendarClock, Megaphone, Plus } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { call, fmtDate, type Announcement, type CourseCard } from './api';
import { useSession } from './session';
import { LearnShell } from './shell';
import { CourseGrid } from './Home';
import { Empty, Field, Loading, Notice, Prose, useAction, useApi } from './ui';

type DashboardData = {
  courses: CourseCard[];
  todo: { courseId: string; courseCode: string; id: string; title: string; due: string }[];
  announcements: Announcement[];
};

function NewCourse({ onDone }: { onDone: () => void }) {
  const { navigate } = useRouter();
  const { busy, error, run } = useAction();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = await run(() => call<{ course: CourseCard }>('courseCreate', Object.fromEntries(new FormData(e.currentTarget).entries())));
    if (r) { onDone(); navigate(`/learn/course/${r.course.id}/settings`); }
  };
  return (
    <form className="lx-card lx-form" onSubmit={submit} aria-labelledby="lx-new-course">
      <h2 id="lx-new-course">Create a course</h2>
      <div className="lx-row">
        <Field label="Course code" name="code" required maxLength={20} placeholder="e.g. BIT 1101" />
        <Field label="Course title" name="title" required maxLength={160} />
      </div>
      <Field label="Short summary" name="summary" maxLength={400} hint="Shown in the course catalogue." />
      <Notice kind="error">{error}</Notice>
      <button type="submit" className="lx-btn lx-btn--primary" disabled={busy}>{busy ? 'Creating…' : 'Create course'}</button>
      <p className="lx-small">New courses start as drafts. Publish from the course's Settings when it is ready.</p>
    </form>
  );
}

export function Dashboard() {
  const { user } = useSession();
  const { data, error, loading, reload } = useApi<DashboardData>('dashboard', {});
  const [creating, setCreating] = useState(false);
  const staff = user?.role === 'lecturer' || user?.role === 'admin';
  const first = user?.name.split(' ')[0] || '';

  return (
    <LearnShell title={<>Welcome, <em>{first}</em></>} subtitle="Your courses, deadlines and latest announcements." crumbs={[{ label: 'Dashboard', path: '/learn/dashboard' }]}>
      {loading ? <Loading /> : error ? <Notice kind="error">{error}</Notice> : data && (
        <div className="lx-dash">
          <section aria-labelledby="lx-my-courses" className="lx-dash-main">
            <div className="lx-section-head">
              <h2 id="lx-my-courses">{staff ? 'Courses you teach and study' : 'My courses'}</h2>
              {staff && (
                <button type="button" className="lx-btn" aria-expanded={creating} onClick={() => setCreating(!creating)}>
                  <Plus size={16} aria-hidden="true" /> New course
                </button>
              )}
            </div>
            {creating && <NewCourse onDone={reload} />}
            {data.courses.length ? <CourseGrid courses={data.courses} showOpen /> : (
              <Empty>
                {staff ? 'You have no courses yet. Create your first course above.' : <>You are not enrolled in any courses yet. <a href="/learn/courses">Browse the course catalogue</a> to enrol.</>}
              </Empty>
            )}
          </section>
          <aside className="lx-dash-side">
            <section className="lx-card" aria-labelledby="lx-todo">
              <h2 id="lx-todo"><CalendarClock size={18} aria-hidden="true" /> To do</h2>
              {data.todo.length ? (
                <ul className="lx-list">
                  {data.todo.map((t) => (
                    <li key={t.id}>
                      <a href={`/learn/course/${t.courseId}/assignments/${t.id}`}>{t.title}</a>
                      <span className="lx-meta">{t.courseCode}{t.due ? ` · due ${fmtDate(t.due)}` : ''}{t.due && new Date(t.due) < new Date() ? ' · overdue' : ''}</span>
                    </li>
                  ))}
                </ul>
              ) : <Empty>Nothing due. Well done!</Empty>}
            </section>
            <section className="lx-card" aria-labelledby="lx-news">
              <h2 id="lx-news"><Megaphone size={18} aria-hidden="true" /> Announcements</h2>
              {data.announcements.length ? (
                <ul className="lx-list">
                  {data.announcements.map((a) => (
                    <li key={a.id}>
                      <a href={`/learn/course/${a.courseId}/announcements`}>{a.title}</a>
                      <span className="lx-meta">{a.courseCode} · {fmtDate(a.at)}</span>
                      <Prose text={a.body.length > 160 ? `${a.body.slice(0, 160)}…` : a.body} />
                    </li>
                  ))}
                </ul>
              ) : <Empty>No announcements yet.</Empty>}
            </section>
          </aside>
        </div>
      )}
    </LearnShell>
  );
}
