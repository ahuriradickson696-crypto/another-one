import { useEffect, useRef, useState } from 'react';
import { Home, GraduationCap, Search, Users, MessageCircle } from 'lucide-react';
import { useRouter } from '@/router/Router';
import { OPEN_SEARCH_EVENT } from '@/components/Header';

const tabs = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: GraduationCap, label: 'Programmes', path: '/study' },
  { icon: Users, label: 'Student Life', path: '/student-life' },
  { icon: MessageCircle, label: 'Contact', path: '/contact' },
];

export function MobileTabBar() {
  const { path: pathname } = useRouter();
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  // Hide while scrolling down, show while scrolling up. One listener for the life of the component.
  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY.current;
        if (y < 80) setHidden(false);
        else if (delta > 8) setHidden(true);
        else if (delta < -8) setHidden(false);
        lastY.current = y;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const renderTab = (tab: (typeof tabs)[number]) => {
    const active = pathname === tab.path || (tab.path !== '/' && pathname.startsWith(tab.path));
    const Icon = tab.icon;
    return (
      <a
        key={tab.path}
        href={tab.path}
        className={`mobile-tab ${active ? 'is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <Icon size={22} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
        <span>{tab.label}</span>
      </a>
    );
  };

  return (
    <nav className={`mobile-tab-bar ${hidden ? 'is-hidden' : ''}`} aria-label="Quick navigation">
      {tabs.slice(0, 2).map(renderTab)}
      {/* Was a link to the Gallery page; it now opens the real site search */}
      <button
        type="button"
        className="mobile-tab"
        onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
      >
        <Search size={22} strokeWidth={1.8} aria-hidden="true" />
        <span>Search</span>
      </button>
      {tabs.slice(2).map(renderTab)}
    </nav>
  );
}
