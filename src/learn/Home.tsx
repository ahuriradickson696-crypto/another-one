import { useState, type FormEvent } from 'react';
import { BookOpen, Lock } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { call, type CourseCard, type User } from './api';
import { useSession } from './session';
import { LearnShell } from './shell';
import { Empty, Field, Loading, Notice, useAction, useApi } from './ui';

/** Sign-in and registration in one panel. */
export function SignIn() {
  const { setUser } = useSession();
  const { navigate } = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const { busy, error, setError, run } = useAction();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = Object.fromEntries(f.entries());
    if (mode === 'register' && data.password !== data.confirm) { setError('The two passwords do not match.'); return; }
    const r = await run(() => call<{ user: User }>(mode, data));
    if (r) { setUser(r.user); navigate('/learn/dashboard'); }
  };

  return (
    <div className="lx-signin">
      <h2 id="lx-signin-title">{mode === 'login' ? 'Sign in to AVIU Learn' : 'Create your account'}</h2>
      <form onSubmit={submit} noValidate={false}>
        {mode === 'register' && <Field label="Full name" name="name" autoComplete="name" required maxLength={100} />}
        <Field label="Email address" name="email" type="email" autoComplete="email" required maxLength={200} />
        <Field
          label="Password" name="password" type="password" required minLength={8}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          hint={mode === 'register' ? 'At least 8 characters, with letters and a number.' : undefined}
        />
        {mode === 'register' && <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required minLength={8} />}
        <Notice kind="error">{error}</Notice>
        <button type="submit" className="lx-btn lx-btn--primary lx-btn--block" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      <p className="lx-switch">
        {mode === 'login' ? 'New to AVIU Learn?' : 'Already have an account?'}{' '}
        <button type="button" className="lx-linkbtn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
      {mode === 'register' && <p className="lx-small">New accounts are student accounts. Lecturers: register, then ask the ICT office to give your account lecturer access.</p>}
    </div>
  );
}

function CourseTile({ c, showOpen }: { c: CourseCard; showOpen: boolean }) {
  return (
    <li className="lx-card lx-course">
      <div className="lx-course-code">{c.code}{!c.published && <span className="lx-tag lx-tag--warn">Draft</span>}</div>
      <h3><a href={`/learn/course/${c.id}`}>{c.title}</a></h3>
      {c.summary && <p>{c.summary}</p>}
      <p className="lx-meta">{c.lecturers.join(', ') || 'AVIU'} · {c.modules} module{c.modules === 1 ? '' : 's'}</p>
      {typeof c.progress === 'number' && !c.teaching && (
        <div className="lx-progress" role="progressbar" aria-label={`${c.code} progress`} aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={100}>
          <span className="lx-progress-track"><span style={{ width: `${c.progress}%` }} /></span> <em>{c.progress}% complete</em>
        </div>
      )}
      <div className="lx-course-foot">
        {c.teaching ? <span className="lx-tag">You teach this</span> : c.enrolled ? <span className="lx-tag lx-tag--ok">Enrolled</span> : c.needsKey ? <span className="lx-tag"><Lock size={12} aria-hidden="true" /> Enrolment key</span> : null}
        {showOpen && <a className="lx-btn lx-btn--small" href={`/learn/course/${c.id}`}>{c.enrolled || c.teaching ? 'Open' : 'View & enrol'}</a>}
      </div>
    </li>
  );
}

export function CourseGrid({ courses, showOpen = false }: { courses: CourseCard[]; showOpen?: boolean }) {
  return (
    <ul className="lx-grid">
      {courses.map((c) => <CourseTile key={c.id} c={c} showOpen={showOpen} />)}
    </ul>
  );
}

/** Public list of published courses. */
export function Catalogue() {
  const { data, error, loading } = useApi<{ courses: CourseCard[] }>('catalogue', {});
  const [q, setQ] = useState('');
  const list = (data?.courses || []).filter((c) => `${c.code} ${c.title} ${c.summary}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <LearnShell title={<>Course <em>catalogue</em></>} subtitle="Browse AVIU Learn courses and enrol in the ones you study." crumbs={[{ label: 'All courses', path: '/learn/courses' }]}>
      <div className="lx-toolbar">
        <Field label="Search courses" type="search" value={q} onChange={(e: { target: HTMLInputElement }) => setQ(e.target.value)} placeholder="Course code or title" />
      </div>
      {loading ? <Loading /> : error ? <Notice kind="error">{error}</Notice> : list.length === 0 ? (
        <Empty><BookOpen size={18} aria-hidden="true" /> {q ? 'No courses match your search.' : 'No courses have been published yet.'}</Empty>
      ) : (
        <>
          <p className="lx-meta" role="status">{list.length} course{list.length === 1 ? '' : 's'}</p>
          <CourseGrid courses={list} showOpen />
        </>
      )}
    </LearnShell>
  );
}
