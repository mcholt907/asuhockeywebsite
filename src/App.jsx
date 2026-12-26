// App.jsx
import { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from './hooks/queries/queryClient';
import GlobalNotificationBanner from './components/GlobalNotificationBanner';
import MobileBottomNav from './components/MobileBottomNav';
import DataFreshnessBanner from './components/DataFreshnessBanner';
import { navigation } from './config/navigation';
import { socialLinks } from './config/socialLinks';
import { lazyRoute } from './utils/lazyRoute';
import './App.css';

// Page Components — code-split per route
const Home = lazyRoute(() => import('./pages/Home'));
const News = lazyRoute(() => import('./pages/News'));
const Roster = lazyRoute(() => import('./pages/Roster'));
const Schedule = lazyRoute(() => import('./pages/Schedule'));
const Recruiting = lazyRoute(() => import('./pages/Recruiting'));
const Stats = lazyRoute(() => import('./pages/Stats'));
const Analytics = lazyRoute(() => import('./pages/Analytics'));
const Alumni = lazyRoute(() => import('./pages/Alumni'));

function AppInner() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "Forks Up Pucks",
            "alternateName": "ASU Hockey Fan Site",
            "url": "https://forksuppucks.com",
            "description": "The ultimate fan site for ASU Sun Devils Men's Hockey. Live scores, schedule, roster, stats, recruiting news and more."
          })
        }}
      />
      <div className="app">
        <a href="#main-content" className="button button--filled skip-to-main">Skip to main content</a>

        <header className="app-header appearance-dark">
          <div className="page app-header-inner">
            <Link to="/" className="brand">
              <img src="/assets/asu-hockey-logo.webp" alt="ASU Hockey" width="67" height="130" />
              <span>Forks Up Pucks</span>
            </Link>

            <nav className="main-nav" aria-label="Main">
              <ul>
                {navigation.map(({ path, label }) => (
                  <li key={path}><NavLink to={path}>{label}</NavLink></li>
                ))}
              </ul>
            </nav>
          </div>
        </header>

        <main id="main-content">
          <DataFreshnessBanner />
          <Suspense fallback={<div className="page"><p className="loading-message" role="status">Loading…</p></div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/news" element={<News />} />
              <Route path="/roster" element={<Roster />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/recruiting" element={<Recruiting />} />
              <Route path="/alumni" element={<Alumni />} />
              <Route path="/stats" element={<Stats />} />
              <Route path="/analytics" element={<Analytics />} />
              {/* Hidden for now
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              */}
            </Routes>
          </Suspense>
        </main>

        {!isHome && <footer className="app-footer">
          <div className="page app-footer-inner">
            <nav className="footer-nav" aria-label="Footer">
              <ul>
                {navigation.map(({ path, label }) => (
                  <li key={path}><NavLink to={path}>{label}</NavLink></li>
                ))}
              </ul>
            </nav>
            <ul className="social-links">
              {socialLinks.map(({ name, href, icon }) => (
                <li key={name}>
                  <a className="button" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Sun Devil Hockey on ${name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
                  </a>
                </li>
              ))}
            </ul>
            <p className="footnote">© {new Date().getFullYear()} ASU Hockey Fan Site.</p>
          </div>
        </footer>}

        <GlobalNotificationBanner />
        <MobileBottomNav />
      </div>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppInner />
      </BrowserRouter>
      {process.env.NODE_ENV !== 'production' && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}

export default App;
