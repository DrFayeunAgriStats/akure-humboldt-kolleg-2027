'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import type {PublicationStatus} from '@/lib/publication-status';
import {INSTITUTIONS} from '@/lib/site-content';
import {InstitutionLogo} from './InstitutionLogo';

const NAV: {href: string; label: string; publication?: keyof PublicationStatus; more?: boolean}[] = [
  {href: '/about', label: 'About'},
  {href: '/subthemes', label: 'Sub-themes'},
  {href: '/programme', label: 'Programme'},
  {href: '/speakers', label: 'Speakers', publication: 'speakers', more: true},
  {href: '/venue', label: 'Venue'},
  {href: '/committees', label: 'Committees', more: true},
  {href: '/partners', label: 'Partners', more: true},
  {href: '/participation', label: 'Participation'},
  {href: '/contact', label: 'Contact', more: true},
  {href: '/abstracts', label: 'Abstract book', publication: 'abstracts', more: true}
];

export function SiteNavigation({publication}: {publication: PublicationStatus}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const current = (href: string) => !href.includes('#') && (pathname === href || pathname.startsWith(href + '/')) ? 'page' : undefined;
  const reviewerCurrent = current('/dashboard/reviewer');
  const portalCurrent = reviewerCurrent ? undefined : current('/dashboard');
  const links = NAV.filter(link => !link.publication || publication[link.publication]);
  const moreLinks = links.filter(link => link.more);
  const sponsor = INSTITUTIONS.sponsor;

  return <header className="site-header">
    <div className="container site-header-inner">
      <div className="site-branding">
        <a className="site-sponsor" href={sponsor.url} aria-label={sponsor.logoAlt}>
          <InstitutionLogo src={sponsor.logo} alt={sponsor.logoAlt} fallback={sponsor.short}
            width={sponsor.logoWidth} height={sponsor.logoHeight} loading="eager" />
        </a>
        <Link href="/" className="brand" aria-label="FUTA Humboldt Kolleg, 2027 — home">
          <span className="brand-text"><span className="brand-name">FUTA Humboldt Kolleg, <span className="brand-year">2027</span></span>
            <span className="brand-meta">15–18 Mar 2027 · FUTA, Akure</span></span>
        </Link>
      </div>
      <button ref={toggleRef} type="button" className="nav-toggle" aria-expanded={open} aria-controls="site-nav"
        onClick={() => setOpen(v => !v)}>
        <span className="nav-toggle-bars" aria-hidden="true" /><span className="nav-toggle-label">{open ? 'Close' : 'Menu'}</span>
      </button>
      <nav id="site-nav" aria-label="Main" className={'site-nav' + (open ? ' is-open' : '')}>
        <ul className="site-nav-links">
          {links.map(l => <li key={l.href} className={l.more ? 'nav-menu-only' : undefined}><Link href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)}>{l.label}</Link></li>)}
          <li className="nav-more">
            <details onBlur={e => {
              if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
            }} onKeyDown={e => {
              if (e.key !== 'Escape' || !e.currentTarget.open) return;
              e.currentTarget.open = false;
              e.currentTarget.querySelector('summary')?.focus();
            }}>
              <summary className={moreLinks.some(l => current(l.href)) ? 'nav-more-current' : undefined}>More</summary>
              <ul>
                {moreLinks.map(l => <li key={l.href}><Link href={l.href} aria-current={current(l.href)}
                  onClick={e => e.currentTarget.closest('details')?.removeAttribute('open')}>{l.label}</Link></li>)}
              </ul>
            </details>
          </li>
        </ul>
        <div className="site-nav-actions">
          <Link href="/dashboard" className="nav-portal" aria-current={portalCurrent} onClick={() => setOpen(false)}>My portal</Link>
          <Link href="/login?mode=review" className="nav-portal" aria-current={reviewerCurrent} onClick={() => setOpen(false)}>Reviewer sign-in</Link>
          <Link href="/submit" className="btn btn-secondary btn-sm" aria-current={current('/submit')}>Submit abstract</Link>
          <Link href="/register" className="btn btn-primary btn-sm" aria-current={current('/register')}>Register</Link>
        </div>
      </nav>
    </div>
  </header>;
}
