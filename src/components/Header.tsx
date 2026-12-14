import { useState, useCallback, useEffect } from 'react';
import { Menu, X, Search, ChevronDown, Compass } from 'lucide-react';
import { navGroups, type NavGroup } from '@/data/nav';
import { SiteSearch } from '@/components/SiteSearch';
import { useRouter } from '@/router/Router';
import { useApply } from '@/components/ApplyContext';
import { LiveClock } from '@/components/LiveClock';

/** Other components (e.g. the mobile tab bar) can open the site search with this event. */
export const OPEN_SEARCH_EVENT = 'aviu:open-search';

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const { path } = useRouter();
  const { openApply } = useApply();

  // Links are real <a href> elements and the router handles the click; we only close the menus.
  const closeMenus = useCallback(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
  }, []);

  // Close menus after any page change (including the browser Back button)
  useEffect(() => closeMenus(), [path, closeMenus]);

  useEffect(() => {
    const open = () => setSearchOpen(true);
    window.addEventListener(OPEN_SEARCH_EVENT, open);
    return () => window.removeEventListener(OPEN_SEARCH_EVENT, open);
  }, []);

  // Escape closes an open dropdown or the mobile menu (WCAG 1.4.13 / 2.1.1)
  useEffect(() => {
    if (!menuOpen && !openDropdown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen, openDropdown, closeMenus]);

  const isActive = (group: NavGroup) =>
    group.items.some((item) => path === item.path);

  return (
    <>
      <div className="top-meta-bar">
        <LiveClock />
        <button type="button" className="top-meta-apply" onClick={() => openApply()}>Apply now</button>
      </div>
      <div className="notice-bar" role="region" aria-label="Notices">
        <div className="notice-bar-inner">
          <span className="notice-dot" aria-hidden="true" />
          <span className="notice-text">
            <strong>August intake open</strong> — Apply now · Admissions:{' '}
            <a href="tel:+256700670691">+256 700 670 691</a>
          </span>
          <div className="notice-links">
            <a href="/admissions/how-to-apply">How to apply</a>
            <a href="/fees">Fees</a>
            <a href="/contact">Contact</a>
          </div>
        </div>
      </div>
      <header
        className="header"
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <a className="brand" href="/" onClick={closeMenus} aria-label="AVIU International University, home">
          <img src="/images/aviu-logo.png" alt="" width={48} height={48} />
          <span aria-hidden="true">
            <strong>AVIU</strong>
            <small>INTERNATIONAL UNIVERSITY</small>
          </span>
        </a>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} id="main-nav" aria-label="Main">
          {navGroups.map((group) => {
            const hasChildren = group.items.length > 1;
            const isOpen = openDropdown === group.label;
            const menuId = `nav-menu-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <div
                className={`nav-group ${isOpen ? 'dropdown-open' : ''}`}
                key={group.label}
                onMouseEnter={() => {
                  if (window.matchMedia('(min-width: 961px)').matches) {
                    setOpenDropdown(group.label);
                  }
                }}
              >
                <a
                  href={group.items[0].path}
                  className={isActive(group) ? 'nav-active' : ''}
                  aria-expanded={hasChildren ? isOpen : undefined}
                  aria-controls={hasChildren ? menuId : undefined}
                  aria-current={!hasChildren && path === group.items[0].path ? 'page' : undefined}
                  onClick={(e) => {
                    if (hasChildren) {
                      // Opens the submenu; its first item links to the same page
                      e.preventDefault();
                      setOpenDropdown((prev) => (prev === group.label ? null : group.label));
                    } else {
                      closeMenus();
                    }
                  }}
                >
                  {group.label}
                  {hasChildren && (
                    <ChevronDown
                      size={13}
                      aria-hidden="true"
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : undefined,
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  )}
                </a>
                {hasChildren && isOpen && (
                  <div className="nav-dropdown" id={menuId}>
                    {group.items.map((item) => (
                      <a
                        key={item.path}
                        href={item.path}
                        className={path === item.path ? 'dropdown-active' : ''}
                        aria-current={path === item.path ? 'page' : undefined}
                        onClick={closeMenus}
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="icon-button"
            aria-label="Search the website"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
          >
            <Search size={19} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="nav-apply"
            onClick={() => openApply()}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          >Apply</button>

          <a
            className="nav-icon-btn"
            href="/study/course-finder"
            aria-label="Course finder"
            title="Course finder"
            onClick={closeMenus}
          >
            <Compass size={18} aria-hidden="true" />
          </a>
          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </header>
      {searchOpen && <SiteSearch onClose={() => setSearchOpen(false)} />}
    </>
  );
}
