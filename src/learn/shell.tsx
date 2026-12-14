import { type ReactNode } from 'react';
import { BookOpen, LayoutDashboard, LogOut, UserCog, Users } from 'lucide-react';
import { SubPageHero } from '@/components/SubPageHero';
import { useRouter } from '@/router/Router';
import { useSession } from './session';

type Crumb = { label: string; path: string };

/** Frame for every AVIU Learn screen: the site's photo banner, then the Learn menu, then the screen. */
export function LearnShell({ title, eyebrow = 'AVIU Learn', subtitle, crumbs = [], children }: {
  title: ReactNode; eyebrow?: string; subtitle?: string; crumbs?: Crumb[]; children: ReactNode;
}) {
  const { user, signOut } = useSession();
  const { path, navigate } = useRouter();
  const links = user
    ? [
        { href: '/learn/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/learn/courses', label: 'All courses', icon: BookOpen },
        ...(user.role === 'admin' ? [{ href: '/learn/admin', label: 'Users', icon: Users }] : []),
        { href: '/learn/account', label: 'My account', icon: UserCog },
      ]
    : [{ href: '/learn', label: 'Sign in', icon: LayoutDashboard }, { href: '/learn/courses', label: 'All courses', icon: BookOpen }];
  return (
    <>
      <SubPageHero compact eyebrow={eyebrow} title={title} subtitle={subtitle} crumbs={[{ label: 'AVIU Learn', path: '/learn' }, ...crumbs]} />
      <nav className="lx-bar" aria-label="AVIU Learn">
        <div className="lx-bar-inner">
          <ul>
            {links.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <a href={href} aria-current={path === href || (href !== '/learn' && path.startsWith(href)) ? 'page' : undefined}>
                  <Icon size={16} aria-hidden="true" /> {label}
                </a>
              </li>
            ))}
          </ul>
          {user && (
            <div className="lx-bar-user">
              <span><strong>{user.name}</strong> · {user.role === 'admin' ? 'Administrator' : user.role === 'lecturer' ? 'Lecturer' : 'Student'}</span>
              <button type="button" className="lx-btn lx-btn--ghost" onClick={async () => { await signOut(); navigate('/learn'); }}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          )}
        </div>
      </nav>
      <div className="lx-main">{children}</div>
    </>
  );
}
