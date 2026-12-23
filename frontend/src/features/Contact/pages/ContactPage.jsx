import { createElement, useState } from 'react';
import { Clock3, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { submitContactMessage } from '../services/contactApi';

const CONTACT_OPTIONS = [
  { Icon: Mail, label: 'Email us', value: 'hello@pawcare.com', href: 'mailto:hello@pawcare.com' },
  { Icon: Phone, label: 'Call us', value: '+1 (555) 014-2729', href: 'tel:+15550142729' },
  { Icon: MapPin, label: 'Serving pet families', value: 'Wherever you are', href: '/find-vets' },
];

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const isTenantInquiry = searchParams.get('scope') === 'tenant';
  const clinicId = searchParams.get('clinicId') || '';
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isTenantInquiry && !clinicId) {
      setError('Open this form from a clinic page to contact its team.');
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData(form);
    setLoading(true);
    setError('');
    setSent(false);
    try {
      await submitContactMessage({
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        subject: formData.get('subject'),
        category: formData.get('category'),
        message: formData.get('message'),
        scope: isTenantInquiry ? 'tenant' : 'platform',
        ...(isTenantInquiry ? { clinicId } : {}),
      });
      setSent(true);
      form.reset();
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Could not send your message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[70vh] bg-[var(--theme-bg)]">
      <section className="border-b border-slate-200 bg-white"><div className="mx-auto max-w-[1400px] px-6 py-16 md:px-12 md:py-20"><p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-teal-700"><MessageCircle size={17} /> {isTenantInquiry ? 'Contact a clinic' : 'Contact PawCare'}</p><h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight text-slate-950 sm:text-5xl">{isTenantInquiry ? 'Ask the clinic team a question.' : "We're here for the questions between appointments."}</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">{isTenantInquiry ? "Your message will be delivered to this clinic's admin team." : 'Need help finding a clinic, managing your account, or understanding what comes next? Send us a note and our team will get back to you.'}</p></div></section>
      <section className="mx-auto grid max-w-[1400px] gap-10 px-6 py-12 md:px-12 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
        <div><div className="grid gap-3">{CONTACT_OPTIONS.map(({ Icon, label, value, href }) => <a key={label} href={href} className="group flex items-center gap-4 border-b border-slate-200 py-5 transition-colors hover:border-teal-400"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">{createElement(Icon, { size: 20 })}</span><span><span className="block text-xs font-bold uppercase tracking-[0.14em] text-slate-500">{label}</span><span className="mt-1 block text-sm font-bold text-slate-800 group-hover:text-teal-700">{value}</span></span></a>)}</div><div className="mt-10 border-l-2 border-teal-500 pl-5"><div className="flex items-center gap-2 text-sm font-bold text-slate-900"><Clock3 size={17} className="text-teal-700" /> Support hours</div><p className="mt-2 text-sm leading-6 text-slate-600">Monday to Friday, 9:00 AM to 6:00 PM</p><p className="text-sm leading-6 text-slate-600">We usually reply within one business day.</p></div></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">Send a message</p><h2 className="mt-2 text-2xl font-black text-slate-950">How can we help?</h2></div><Send size={24} className="text-teal-600" /></div>{sent && <p role="status" className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{isTenantInquiry ? 'Thanks for contacting this clinic. Your message has been sent to its team.' : 'Thanks for reaching out. Your message has been sent to our support team.'}</p>}{error && <p role="alert" className="mt-6 rounded-lg bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}{isTenantInquiry && !clinicId && <p role="alert" className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">Choose a clinic from Find Vets to send a tenant-specific message.</p>}<form onSubmit={handleSubmit} className="mt-7 space-y-5"><div className="grid gap-5 sm:grid-cols-2"><Field label="Your name" name="name" required maxLength={100} /><Field label="Email address" name="email" type="email" required maxLength={254} /><Field label="Phone (optional)" name="phone" type="tel" maxLength={32} /></div><Field label="Subject" name="subject" required maxLength={180} /><label className="block text-sm font-semibold text-slate-700" htmlFor="category">Category<select id="category" name="category" defaultValue="general" className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"><option value="general">General inquiry</option><option value="technical_support">Technical support</option><option value="account">Account</option><option value="partnership">Partnership</option><option value="complaint">Complaint</option><option value="other">Other</option></select></label><label className="block text-sm font-semibold text-slate-700" htmlFor="message">Message<textarea id="message" name="message" required maxLength={5000} rows="5" className="mt-2 block w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100" placeholder="Tell us what you need help with..." /></label><button type="submit" disabled={loading || (isTenantInquiry && !clinicId)} className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"><Send size={17} /> {loading ? 'Sending...' : 'Send message'}</button></form></div>
      </section>
    </main>
  );
}

function Field({ label, name, type = 'text', required = false, maxLength }) {
  return <label className="block text-sm font-semibold text-slate-700" htmlFor={name}>{label}<input id={name} name={name} type={type} required={required} maxLength={maxLength} className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100" /></label>;
}
