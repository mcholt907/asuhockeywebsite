import React from 'react';
import { Helmet } from 'react-helmet-async';
import PageHeader from '../components/PageHeader';
import './About.css';

const contributors = [
  { name: 'John Doe', role: 'Lead Writer & Analyst', photo: '/assets/contributors/john-doe.jpg' },
  { name: 'Jane Smith', role: 'Recruiting Expert', photo: '/assets/contributors/jane-smith.jpg' },
];

function About() {
  return (
    <div className="page about-page">
      <Helmet>
        <title>About Forks Up Pucks | Independent ASU Hockey Fan Site</title>
        <meta name="description" content="Learn about Forks Up Pucks, the premier fan-run site dedicated to covering Arizona State University Men's Ice Hockey." />
        <meta property="og:title" content="About Forks Up Pucks | Independent ASU Hockey Fan Site" />
        <meta property="og:description" content="Learn about Forks Up Pucks, the premier fan-run site dedicated to covering Arizona State University Men's Ice Hockey." />
        <meta property="og:url" content="https://forksuppucks.com/about" />
        <link rel="canonical" href="https://forksuppucks.com/about" />
      </Helmet>
      <PageHeader title="About ASU Men's Hockey & Our Mission" />

      <section>
        <div className="section-header">
          <h2>Our Mission</h2>
        </div>
        <p className="about-mission">
          This fan-run site is dedicated to providing the most comprehensive coverage
          of Arizona State University's NCAA Division I men's ice hockey team.
          We aim to keep fans informed about games, recruits, and team news while
          fostering a passionate community of Sun Devil supporters.
        </p>
      </section>

      <div className="grid page-section">
        <section className="card span-12">
          <h2>Program History</h2>
          <dl>
            <div><dt>Founded</dt><dd>2015 (NCAA Division I)</dd></div>
            <div><dt>Home arena</dt><dd>Mullett Arena (Tempe, AZ)</dd></div>
            <div><dt>Conference</dt><dd>Independent (2023-2024)</dd></div>
            <div><dt>Rivalries</dt><dd>University of Arizona (Battle for the Desert)</dd></div>
          </dl>
        </section>

        <section className="card span-12">
          <h2>Disclaimer</h2>
          <p>
            This site is not officially affiliated with Arizona State University
            or its athletics department. All data is sourced from publicly available
            information and may contain unofficial analysis.
          </p>
        </section>
      </div>

      <section className="page-section">
        <div className="section-header">
          <h2>Meet the Team</h2>
        </div>
        <div className="grid">
          {contributors.map(({ name, role, photo }) => (
            <article key={name} className="card span-m-12 span-8 span-l-6">
              <div className="player-identity">
                <div className="player-photo-frame">
                  <img src={photo} alt="" />
                </div>
                <div>
                  <h3>{name}</h3>
                  <p className="row-detail">{role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default About;
