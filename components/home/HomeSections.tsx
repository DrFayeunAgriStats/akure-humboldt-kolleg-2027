import {THEMES} from '@/lib/themes';
import Image from 'next/image';
import Link from 'next/link';
import {InstitutionLogo} from '@/components/InstitutionLogo';
import {RegistrationEligibility} from '@/components/RegistrationEligibility';
import {VenuePhoto} from '@/components/VenuePhoto';
import {
  ABOUT, CONFERENCE, CONTACT, INSTITUTIONS, SUBTHEMES, SUBTHEMES_INTRO, VENUE
} from '@/lib/site-content';
import {getPublicationStatus} from '@/lib/publication-status';
import type {PublicStatus} from '@/lib/public-settings';

export function Hero({status}: {status: PublicStatus}) {
  return <section className="hero" aria-labelledby="hero-title">
    <div className="container hero-banner">
      <Image className="hero-photo" src="/images/forest/forest-tall-trunks-climbers.webp"
        alt="" fill priority sizes="(max-width: 1160px) 100vw, 1160px" />
      <div className="hero-copy">
        <p className="hero-theme-label">Theme</p>
        <h1 id="hero-title">{CONFERENCE.theme}</h1>
        <ul className="hero-facts" aria-label="Conference details">
          <li>{CONFERENCE.dates}</li>
          <li><Link href="/venue">{CONFERENCE.venueShort}</Link></li>
          <li>{CONFERENCE.participation}</li>
        </ul>
        <div className="hero-ctas">
          {status.registrationOfficiallyOpen
            ? <Link href="/register" className="btn btn-gold">Register Free</Link>
            : <Link href="/register" className="btn btn-gold">Registration information</Link>}
          <Link href="/submit" className="btn btn-ghost-light">Call for abstracts</Link>
          <Link href="/programme" className="text-link">Programme</Link>
        </div>
      </div>
    </div>
    <div className="container hero-hosts" aria-label="Host institution and sponsor">
      {[INSTITUTIONS.host, INSTITUTIONS.sponsor].map(inst =>
        <a key={inst.name} className="host-item" href={inst.url} target="_blank" rel="noopener noreferrer">
          <InstitutionLogo src={inst.logo} alt={inst.logoAlt} fallback={inst.short} width={inst.logoWidth} height={inst.logoHeight} />
          <span><span className="host-role">{inst.role}</span><span className="host-name">{inst.name}</span></span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>)}
    </div>
  </section>;
}

export function Convener() {
  return <div className="contact-card">
    <p className="eyebrow-small">{CONTACT.role}</p>
    <h3>{CONTACT.name}</h3>
    <p>{CONTACT.department}<br />{CONTACT.institution}</p>
    <p className="contact-email"><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
    <a className="text-link" href={CONTACT.profile} target="_blank" rel="noopener noreferrer">Official FUTA staff profile<span className="sr-only"> (opens in a new tab)</span></a>
  </div>;
}

export function About() {
  return <section id="about" className="section" aria-labelledby="about-title">
    <div className="container about-grid">
      <div>
        <h1 id="about-title">About the Kolleg</h1>
        <p className="lead">{CONFERENCE.theme}</p>
        <dl className="detail-list">
          {ABOUT.map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}
        </dl>
      </div>
      <Convener />
    </div>
  </section>;
}

export async function Subthemes() {
  const publication = await getPublicationStatus();
  return <section id="subthemes" className="section themes-section" aria-labelledby="themes-title">
    <div className="container">
      <div className="section-head">
        <div><p className="kicker kicker-light">Scientific programme</p><h2 id="themes-title">Scientific themes</h2></div>
        <p>{SUBTHEMES_INTRO}</p>
      </div>
      <ol className="theme-list-home">
        {THEMES.map((title, index) => {
          const {image, text, credit} = SUBTHEMES[index];
          return <li key={title} className="theme-item">
            <figure className="theme-photo">
              <div className="theme-image">
                <Image {...image} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 360px" />
              </div>
              {credit && <figcaption>
                Photo by {credit.source
                  ? <><a href={credit.source}>{credit.author}</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · resized and cropped</>
                  : credit.author}
              </figcaption>}
            </figure>
            <div className="theme-copy">
              <span className="theme-no">Track {String(index + 1).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>;
        })}
      </ol>
      <div className="themes-cta">
        <Link href="/submit" className="btn btn-gold">Read the call for abstracts</Link>
        {publication.abstracts && <Link href="/abstracts" className="btn btn-ghost-light">Browse the abstract book</Link>}
      </div>
    </div>
  </section>;
}

export function Participation({status}: {status: PublicStatus}) {
  return <section id="participation" className="section section-paper" aria-labelledby="participation-title">
    <div className="container participate-grid">
      <div>
        <p className="kicker">Participation</p>
        <h2 id="participation-title">Registration and abstracts</h2>
        <p>Participation is free. Create a portal account to submit an abstract, register or track your submission.</p>
        <RegistrationEligibility />
      </div>
      <div className="participate-card">
        <h3>Current status</h3>
        <p className="status-line"><b>Registration portal</b><span>{status.registration}</span></p>
        <p className="status-line"><b>Call for abstracts</b><span>{status.abstracts}</span></p>
        <div className="action-row">
          <Link href="/register" className="btn btn-gold">{status.registrationOfficiallyOpen ? 'Register as a Humboldtian' : 'Registration details'}</Link>
          <Link href="/submit" className="btn btn-ghost-light">Submit an abstract</Link>
        </div>
        {status.registrationOfficiallyOpen && <p className="signin-line">Already submitted an abstract? <Link href="/register">Continue to registration</Link>.</p>}
        <p className="signin-line">Already registered? <Link href="/login?next=/dashboard">Sign in to your portal</Link>.</p>
      </div>
    </div>
  </section>;
}

export function Venue() {
  return <section id="venue" className="section" aria-labelledby="venue-title">
    <div className="container">
      <div className="venue-grid">
        <div>
          <p className="kicker">Akure, Ondo State</p>
          <h1 id="venue-title">{CONFERENCE.venueShort}</h1>
          <p>For travel and accommodation enquiries, contact the <a href={`mailto:${CONTACT.secretariatEmail}`}>conference secretariat</a>.</p>
          <dl className="venue-details">
            <div><dt>Host</dt><dd>{INSTITUTIONS.host.name}</dd></div>
            <div><dt>City</dt><dd>{CONFERENCE.city}</dd></div>
            <div><dt>Dates</dt><dd>{CONFERENCE.datesLong}</dd></div>
          </dl>
          <div className="action-row">
            <a className="btn btn-primary" href={VENUE.googleMaps} target="_blank" rel="noopener noreferrer">Open in Google Maps<span className="sr-only"> (opens Google Maps in a new tab)</span></a>
            <a className="text-link" href={VENUE.gallery} target="_blank" rel="noopener noreferrer">See inside the auditorium<span className="sr-only"> (opens the GNext Initiative photo gallery in a new tab)</span></a>
          </div>
        </div>
        <figure className="venue-photo">
          <VenuePhoto src={VENUE.photo.src} alt={VENUE.photo.alt} />
          <figcaption>FUTA main entrance gate</figcaption>
        </figure>
      </div>
      <div className="venue-landmark">
        <a className="venue-landmark-image" href={VENUE.monument.src} target="_blank" rel="noopener noreferrer" aria-label="View the FUTA monument photograph">
          {/* Original supplied photograph; no AI retouching or watermark removal. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={VENUE.monument.src} alt={VENUE.monument.alt} width={865} height={1536} loading="lazy" decoding="async" />
        </a>
        <div className="venue-landmark-copy">
          <p className="kicker">FUTA campus landmark</p>
          <h3>The university monument</h3>
          <p>A familiar expression of FUTA's identity, featuring its crest and the motto “Technology for Self Reliance.”</p>
        </div>
      </div>
      <div className="map-block">
        <h2 id="map-title">Find the auditorium</h2>
        <div className="map-frame">
          <iframe title="Map showing T. I. Francis Auditorium at FUTA, Akure" src={VENUE.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <div className="map-meta">
          <span>T. I. Francis Auditorium · Map data © OpenStreetMap contributors</span>
          <a href={VENUE.mapLarger} target="_blank" rel="noopener noreferrer">View larger map<span className="sr-only"> (opens in a new tab)</span></a>
        </div>
      </div>
    </div>
  </section>;
}

export function Partners() {
  return <section className="section section-paper" aria-labelledby="partners-title">
    <div className="container">
      <div className="section-head">
        <div><p className="kicker">Institutions</p><h2 id="partners-title">Host and support</h2></div>
      </div>
      <div className="partners-grid">
        {[INSTITUTIONS.host, INSTITUTIONS.sponsor].map(inst =>
          <a key={inst.name} className="partner" href={inst.url} target="_blank" rel="noopener noreferrer">
            <InstitutionLogo src={inst.logo} alt={inst.logoAlt} fallback={inst.short} width={inst.logoWidth} height={inst.logoHeight} />
            <span><span className="partner-role">{inst.role === 'Sponsored by' ? 'Sponsor' : inst.role}</span><span className="partner-name">{inst.name}</span></span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>)}
      </div>
    </div>
  </section>;
}

export function Contact() {
  return <section id="contact" className="section contact-band" aria-labelledby="contact-title">
    <div className="container contact-grid">
      <div>
        <p className="kicker kicker-light">Conference contact</p>
        <h2 id="contact-title">Contact the conference secretariat</h2>
        <p>{CONTACT.intro}</p>
        <p><a href={`mailto:${CONTACT.secretariatEmail}`}>{CONTACT.secretariatEmail}</a></p>
      </div>
      <Convener />
    </div>
  </section>;
}
