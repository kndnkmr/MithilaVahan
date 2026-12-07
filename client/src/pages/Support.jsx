// Support / Grievance page — a logged-in user files a complaint and sees status.

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { complaintAPI } from '../services/api';
import { getSocket } from '../services/socket';
import { useLang } from '../services/i18n';

const STATUS_LABEL = { open: ['Open', 'खुली'], 'in-progress': ['In progress', 'काम चल रहा है'], resolved: ['Resolved', 'हल हो गई'] };
const STATUS_STYLES = {
  open: 'bg-yellow-100 text-yellow-700',
  'in-progress': 'bg-blue-100 text-blue-700',
  resolved: 'bg-green-100 text-green-700',
};

export default function Support() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [complaints, setComplaints] = useState([]);

  const load = () => complaintAPI.mine().then((r) => setComplaints(r.data.complaints)).catch(() => {});

  useEffect(() => {
    load();
    const socket = getSocket();
    if (socket) {
      const onUpdate = () => load();
      socket.on('complaint:updated', onUpdate);
      return () => socket.off('complaint:updated', onUpdate);
    }
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return toast.error(L('Please fill both fields', 'कृपया दोनों जानकारी भरें'));
    setSaving(true);
    try {
      await complaintAPI.file({ subject, message });
      toast.success(L('Complaint submitted', 'शिकायत दर्ज हो गई'));
      setSubject('');
      setMessage('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || L('Failed to submit', 'दर्ज नहीं हो पाई'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <span className="eyebrow">{L('Help', 'मदद')}</span>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2 mt-1">{L('Support & Grievance', 'सहायता और शिकायत')}</h1>
      <p className="text-ink-900/70 mb-4">
        {L('Have a problem with a trip, a driver, or the app? File a complaint and our team will respond. For emergencies during a trip, use the SOS button instead.', 'ट्रिप, ड्राइवर या ऐप से कोई परेशानी? शिकायत दर्ज करें, हमारी टीम जवाब देगी। यात्रा के दौरान आपात स्थिति में SOS बटन दबाएँ।')}
      </p>
      <p className="text-sm text-ink-900/55 mb-6">
        {L('You can also email us at', 'आप हमें ईमेल भी कर सकते हैं:')}{' '}
        <a href="mailto:support@mithilavahan.in" className="text-brand-600 font-medium">
          support@mithilavahan.in
        </a>
        .
      </p>

      <form onSubmit={submit} className="card p-5 sm:p-6 space-y-4 mb-8 shadow-lift">
        <div>
          <label className="block text-sm font-semibold mb-1.5">{L('Subject', 'विषय')}</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)}
            placeholder={L('e.g. Driver did not arrive', 'जैसे: ड्राइवर नहीं आया')} className="input" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1.5">{L('Details', 'विवरण')}</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
            placeholder={L('Describe what happened…', 'बताइए क्या हुआ…')} className="input" />
        </div>
        <button disabled={saving} className="btn-primary">
          {saving ? L('Submitting…', 'दर्ज हो रही है…') : L('Submit complaint', 'शिकायत दर्ज करें')}
        </button>
      </form>

      <h2 className="font-display text-2xl font-bold mb-3">{L('Your complaints', 'आपकी शिकायतें')}</h2>
      {complaints.length === 0 ? (
        <p className="text-gray-500 text-sm">{L('You haven’t filed any complaints.', 'आपने अभी कोई शिकायत दर्ज नहीं की।')}</p>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c._id} className="card p-4">
              <div className="flex items-center justify-between">
                <div className="font-medium">{c.subject}</div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLES[c.status]}`}>
                  {STATUS_LABEL[c.status] ? L(...STATUS_LABEL[c.status]) : c.status}
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-1">{c.message}</p>
              {c.adminResponse && (
                <div className="mt-3 bg-brand-50 border border-brand-100 rounded-xl p-3 text-sm">
                  <span className="font-medium text-brand-700">{L('Response:', 'जवाब:')} </span>
                  {c.adminResponse}
                </div>
              )}
              <div className="text-xs text-gray-500 mt-2">
                {new Date(c.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
