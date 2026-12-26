import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import PageHeader from '../components/PageHeader';
import './Contact.css';

const details = [
  ['Mailing address', <>ASU Hockey Fan Site<br />123 Sun Devil Way<br />Tempe, AZ 85281</>],
  ['Email', 'contact@asuhockeyfans.com'],
  ['Phone', '(480) 123-4567'],
];

function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // Add your form submission logic here (e.g., emailJS, API call)
    alert('Thank you for your message! We\'ll respond within 48 hours.');
    setFormData({ name: '', email: '', message: '' });
  };

  return (
    <div className="page contact-page">
      <Helmet>
        <title>Contact Us | Forks Up Pucks</title>
        <meta name="description" content="Get in touch with the team behind Forks Up Pucks for inquiries, feedback, or to contribute to our ASU Hockey coverage." />
        <meta property="og:title" content="Contact Us | Forks Up Pucks" />
        <meta property="og:description" content="Get in touch with the team behind Forks Up Pucks for inquiries, feedback, or to contribute to our ASU Hockey coverage." />
        <meta property="og:url" content="https://forksuppucks.com/contact" />
        <link rel="canonical" href="https://forksuppucks.com/contact" />
      </Helmet>
      <PageHeader title="Contact Forks Up Pucks" />

      <div className="grid">
        <section className="card span-8">
          <h2>Get in Touch</h2>
          <dl>
            {details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <form className="card span-16" onSubmit={handleSubmit}>
          <label className="field">
            Name
            <input
              type="text"
              autoComplete="name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
            />
          </label>
          <label className="field">
            Email
            <input
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
          </label>
          <label className="field">
            Message
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({...formData, message: e.target.value})}
              rows="6"
              required
            ></textarea>
          </label>
          <button type="submit" className="button button--filled">
            Send Message
          </button>
        </form>
      </div>

      <section className="page-section">
        <div className="section-header">
          <h2>Mullett Arena Location</h2>
        </div>
        <iframe
          title="Mullett Arena Map"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3329.238029968545!2d-111.9265846848009!3d33.4245809807803!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x872b08d9c2d0f8a5%3A0x4e4577674e4982a7!2sMullett%20Arena!5e0!3m2!1sen!2sus!4v1624567890123!5m2!1sen!2sus"
          width="100%"
          allowFullScreen=""
          loading="lazy"
        ></iframe>
      </section>
    </div>
  );
}

export default Contact;
