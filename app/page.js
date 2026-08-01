'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CheckCircle2, ChevronLeft, CircleAlert, Clock3, FileText, History, Inbox, LoaderCircle, Mail, PencilLine, Search, Send, Trash2, UserRound } from 'lucide-react';

const navigation = [
  { label: 'Compose', icon: PencilLine },
  { label: 'Sent', icon: Send },
  { label: 'History', icon: History },
];

const statusStyles = {
  PENDING: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  SENT: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  FAILED: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
};

function formatDate(value, options = {}) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', ...options }).format(new Date(value));
}

function preview(html) {
  return html?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || 'No message preview';
}

function StatusIcon({ status }) {
  if (status === 'SENT') return <CheckCircle2 className="size-4 text-emerald-500" />;
  if (status === 'FAILED') return <CircleAlert className="size-4 text-red-500" />;
  return <Clock3 className="size-4 text-amber-500" />;
}

export default function Home() {
  const [activeView, setActiveView] = useState('Compose');
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ to: '', subject: '', html: '' });
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadEmails() {
    const response = await fetch('/emails');
    if (!response.ok) return;
    const { emails: records } = await response.json();
    setEmails(records);
  }

  useEffect(() => { loadEmails(); }, []);

  const visibleEmails = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    let results = activeView === 'Sent' ? emails.filter((email) => email.status === 'SENT') : emails;
    if (normalized) results = results.filter((email) => [email.toEmail, email.subject, preview(email.html)].join(' ').toLowerCase().includes(normalized));
    return results;
  }, [activeView, emails, query]);

  async function sendEmail(event) {
    event.preventDefault();
    setSending(true);
    setNotice('');
    try {
      const response = await fetch('/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const responseText = await response.text();
      let result = {};
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        // A platform/server error may return an empty or non-JSON response.
      }
      if (!response.ok) {
        throw new Error(result.error || `Unable to send email (server returned ${response.status}).`);
      }
      setForm({ to: '', subject: '', html: '' });
      setNotice('Email sent successfully.');
      await loadEmails();
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSending(false);
    }
  }

  function selectView(label) {
    setActiveView(label);
    setSelectedEmail(null);
  }

  const showHistory = activeView !== 'Compose';

  return (
    <main className="min-h-screen bg-[#f8f9fa]">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-5 border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex min-w-fit items-center gap-2.5 text-slate-900">
          <div className="grid size-8 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white">I</div>
          <span className="text-base font-semibold tracking-tight">Infinity Outreach</span>
        </div>
        <label className="relative mx-auto hidden w-full max-w-xl md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search emails" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100" />
        </label>
        <div className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-500"><UserRound className="size-4" /></div>
      </header>

      <div className="flex">
        <aside className="w-[76px] shrink-0 border-r border-slate-200 bg-white px-2 py-4 sm:w-56 sm:px-3">
          <nav className="space-y-1">
            {navigation.map(({ label, icon: Icon }) => (
              <button key={label} onClick={() => selectView(label)} className={cn('flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors', activeView === label ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950')}>
                <Icon className="size-[18px] shrink-0" /><span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 flex-1 p-4 sm:p-6">
          {activeView === 'Compose' ? (
            <div className="mx-auto max-w-3xl">
              <div className="mb-6"><p className="text-sm font-medium text-blue-600">New message</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Compose email</h1></div>
              <form onSubmit={sendEmail} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="space-y-4 p-5 sm:p-6">
                  <label className="block text-sm font-medium text-slate-700">To<input required type="email" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} placeholder="recipient@company.com" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
                  <label className="block text-sm font-medium text-slate-700">Subject<input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="A concise subject line" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
                  <label className="block text-sm font-medium text-slate-700">Message<textarea required value={form.html} onChange={(e) => setForm({ ...form, html: e.target.value })} placeholder="Write your message here..." className="mt-1.5 min-h-72 w-full resize-y rounded-lg border border-slate-200 p-3 text-sm leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
                  {notice && <p className={cn('text-sm', notice === 'Email sent successfully.' ? 'text-emerald-600' : 'text-red-600')}>{notice}</p>}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6"><Button type="submit" disabled={sending}>{sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}{sending ? 'Sending…' : 'Send'}</Button><Button type="button" variant="ghost" onClick={() => { setForm({ to: '', subject: '', html: '' }); setNotice(''); }}><Trash2 className="size-4" />Clear</Button></div>
              </form>
            </div>
          ) : (
            <div className="mx-auto max-w-7xl">
              <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-sm font-medium text-blue-600">Email activity</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{activeView}</h1></div><span className="text-sm text-slate-500">{visibleEmails.length} email{visibleEmails.length === 1 ? '' : 's'}</span></div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex min-h-[520px]">
                  <div className={cn('min-w-0 flex-1', selectedEmail && 'hidden lg:block')}>
                    <div className="border-b border-slate-100 px-4 py-3 md:hidden"><label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search emails" className="h-9 w-full rounded-lg border border-slate-200 pl-9 text-sm outline-none" /></label></div>
                    {visibleEmails.length ? visibleEmails.map((email) => <button key={email.id} onClick={() => setSelectedEmail(email)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-4 text-left hover:bg-slate-50 last:border-b-0"><StatusIcon status={email.status} /><div className="min-w-0 flex-1"><div className="flex items-center gap-3"><span className="truncate text-sm font-medium text-slate-800">{email.toEmail}</span><Badge className={statusStyles[email.status]}>{email.status.toLowerCase()}</Badge></div><div className="mt-1 flex gap-2 text-sm"><span className="shrink-0 font-medium text-slate-600">{email.subject}</span><span className="truncate text-slate-400">— {preview(email.html)}</span></div></div><time className="shrink-0 text-xs text-slate-400">{formatDate(email.createdAt, { month: 'short', day: 'numeric' })}</time></button>) : <div className="grid min-h-96 place-items-center p-8 text-center"><div><Inbox className="mx-auto mb-3 size-8 text-slate-300" /><p className="text-sm font-medium text-slate-600">No emails found</p><p className="mt-1 text-sm text-slate-400">Send a message to see it here.</p></div></div>}
                  </div>
                  {selectedEmail && <EmailDetails email={selectedEmail} onClose={() => setSelectedEmail(null)} />}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function EmailDetails({ email, onClose }) {
  const updatedAt = email.openedAt || email.deliveredAt || email.createdAt;
  return <aside className="w-full shrink-0 border-l border-slate-200 bg-white lg:w-[45%]"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><span className="text-sm font-semibold">Email details</span><Button variant="ghost" className="px-2 lg:hidden" onClick={onClose}><ChevronLeft className="size-4" />Back</Button></div><div className="space-y-6 p-5"><div><h2 className="text-lg font-semibold text-slate-900">{email.subject}</h2><p className="mt-1 text-sm text-slate-500">To: {email.toEmail}</p></div><div className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm"><Detail label="Status"><Badge className={statusStyles[email.status]}>{email.status.toLowerCase()}</Badge></Detail><Detail label="Resend ID"><span className="block truncate font-mono text-xs text-slate-600" title={email.resendId}>{email.resendId || '—'}</span></Detail><Detail label="Created date">{formatDate(email.createdAt, { hour: 'numeric', minute: '2-digit' })}</Detail><Detail label="Updated date">{formatDate(updatedAt, { hour: 'numeric', minute: '2-digit' })}</Detail></div><div><p className="mb-2 text-sm font-medium text-slate-700">Rendered HTML preview</p><div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50"><iframe title="Email preview" sandbox="" srcDoc={email.html} className="h-56 w-full bg-white" /></div></div></div></aside>;
}

function Detail({ label, children }) { return <div><p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p><div className="text-slate-700">{children}</div></div>; }
