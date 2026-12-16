import { useEffect, type ReactNode } from 'react';
import { BookOpen, ClipboardCheck, GraduationCap, MessagesSquare, ShieldCheck, Smartphone } from 'lucide-react';
import { LearnShell } from './shell';
import { useRouter } from '@/router/Router';
import { SessionProvider, useSession } from './session';
import { Loading } from './ui';
import { Catalogue, SignIn } from './Home';
import { Dashboard } from './Dashboard';
import { CoursePage } from './Course';
import { AdminPage, AccountPage } from './Admin';
import './learn.css';

function Landing() {
  const { user } = useSession();
  const { navigate } = useRouter();
  useEffect(() => { if (user) navigate('/learn/dashboard'); }, [user, navigate]);
  const features = [
    { icon: BookOpen, title: 'Structured courses', text: 'Weekly modules with readings, recorded lectures and links, and progress you can see.' },
    { icon: ClipboardCheck, title: 'Assignments & feedback', text: 'Submit work online, see deadlines in one place, and get grades with written feedback.' },
    { icon: GraduationCap, title: 'Quizzes & gradebook', text: 'Instantly marked quizzes with explanations, and a gradebook for every course.' },
    { icon: MessagesSquare, title: 'Announcements & discussion', text: 'Hear from your lecturers and discuss topics with your class.' },
    { icon: Smartphone, title: 'Any device', text: 'Works on phones, tablets and computers, including slow connections.' },
    { icon: ShieldCheck, title: 'Private & accessible', text: 'Secure accounts, encrypted passwords, keyboard and screen-reader friendly.' },
  ];
  return (
    <LearnShell
      eyebrow="Online learning"
      title={<>AVIU <em>Learn</em></>}
      subtitle="Avance International University's virtual learning environment: your courses, materials, assignments, quizzes and grades in one place."
    >
      <div className="lx-landing">
        <section aria-labelledby="lx-why" className="lx-features">
          <h2 id="lx-why">Everything for your studies, in one place</h2>
          <ul className="lx-feature-grid">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="lx-card">
                <Icon size={26} aria-hidden="true" className="lx-feature-icon" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>
        <aside className="lx-card lx-signin-card" aria-labelledby="lx-signin-title">
          <SignIn />
        </aside>
      </div>
    </LearnShell>
  );
}

function RequireUser({ children }: { children: ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <LearnShell title="AVIU Learn"><Loading /></LearnShell>;
  if (!user) {
    return (
      <LearnShell title={<>Please <em>sign in</em></>} subtitle="You need an AVIU Learn account to see this page.">
        <div className="lx-narrow lx-card"><SignIn /></div>
      </LearnShell>
    );
  }
  return <>{children}</>;
}

function LearnRoutes() {
  const { path } = useRouter();
  const parts = path.split('/').filter(Boolean).slice(1); // after "learn"
  const [section, a, b, c] = parts;
  switch (section) {
    case undefined: return <Landing />;
    case 'login':
    case 'register': return <Landing />;
    case 'courses': return <Catalogue />;
    case 'dashboard': return <RequireUser><Dashboard /></RequireUser>;
    case 'admin': return <RequireUser><AdminPage /></RequireUser>;
    case 'account': return <RequireUser><AccountPage /></RequireUser>;
    case 'course': return a ? <CoursePage courseId={a} tab={b} sub={c} /> : <Catalogue />;
    default:
      return (
        <LearnShell title={<>Page <em>not found</em></>}>
          <p>That AVIU Learn page does not exist. <a href="/learn/dashboard">Go to your dashboard</a>.</p>
        </LearnShell>
      );
  }
}

/** Entry for every /learn address. */
export function Learn() {
  return (
    <SessionProvider>
      <LearnRoutes />
    </SessionProvider>
  );
}
