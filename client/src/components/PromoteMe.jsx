// Driver "Promote me" tab: the driver's own public link, a QR code, a printable card, and one-tap share.
// Everything points at the real production site, whatever domain the dashboard is open on.
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { QRCodeCanvas } from 'qrcode.react';
import { driverAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import { shareLink, SITE_URL, WHATSAPP_NUMBER } from '../services/share';
import { trackEvent } from './Analytics';
import Icon from '../ui/Icon';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export default function PromoteMe() {
  const { user } = useAuth();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const qrRef = useRef(null);
  const [stats, setStats] = useState(null);
  useEffect(() => { driverAPI.myStats().then((r) => setStats(r.data)).catch(() => {}); }, []);
  const first = String(user?.name || '').trim().split(/\s+/)[0] || 'MithilaVahan driver';
  const link = `${SITE_URL}/d/${user?.id}`;
  const tagged = (src) => `${link}?utm_source=${src}&utm_medium=driver`;
  const msgEn = `Need a ride in ${user?.city || 'Darbhanga / Muzaffarpur'}? Book me, ${first}, on MithilaVahan. Verified driver, no commission, fare agreed upfront.`;
  const msgHi = `${user?.city || 'दरभंगा / मुज़फ़्फ़रपुर'} में गाड़ी चाहिए? MithilaVahan पर मुझे बुक करें: ${first}। वेरिफ़ाइड ड्राइवर, कोई कमीशन नहीं।`;
  const text = lang === 'hi' ? msgHi : msgEn;
  const copy = async (value, label) => {
    try { await navigator.clipboard.writeText(value); toast.success(`${label} ${L('copied', 'कॉपी हो गया')}`); }
    catch { toast.error(L('Could not copy', 'कॉपी नहीं हुआ')); }
  };
  const share = () => shareLink({ title: `${first} on MithilaVahan`, text, url: tagged('driver_share'), from: 'driver_promote' });
  const sms = `sms:?&body=${encodeURIComponent(`${text} ${tagged('driver_sms')}`)}`;
  const qrPng = () => qrRef.current?.toDataURL('image/png');
  const downloadQr = () => {
    const a = document.createElement('a');
    a.href = qrPng(); a.download = `mithilavahan-${first.toLowerCase()}-qr.png`; a.click();
    trackEvent('driver_qr_download');
  };
  const printCard = () => {
    const w = window.open('', '_blank');
    if (!w) return toast.error(L('Allow pop-ups to print the card', 'कार्ड प्रिंट करने के लिए पॉप-अप की अनुमति दें'));
    const phone = user?.phone ? esc(user.phone) : '';
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>MithilaVahan card</title>
<style>@page{size:A5;margin:0}body{margin:0;font-family:system-ui,sans-serif;color:#3b1c12;background:#fff8ec}
.c{width:148mm;height:210mm;box-sizing:border-box;padding:14mm;text-align:center;border:6mm solid #f2a516;display:flex;flex-direction:column;align-items:center;justify-content:center}
h1{font-size:26pt;margin:0 0 2mm}h1 span{color:#d98b00}h2{font-size:20pt;margin:6mm 0 1mm}p{font-size:13pt;margin:1mm 0}
img{width:70mm;height:70mm;margin:6mm 0}.s{font-size:10pt;color:#6b4a3a}</style></head><body><div class="c">
<h1>Mithila<span>Vahan</span></h1><p>मिथिलावाहन · ${esc(user?.city || '')}</p>
<h2>${esc(first)}</h2><p>स्कैन करके मुझे बुक करें<br>Scan to book me</p>
<img src="${qrPng()}" alt="QR"><p class="s">${esc(SITE_URL.replace('https://', ''))}/d/…</p>
${phone ? `<p><b>${phone}</b></p>` : ''}<p class="s">कोई कमीशन नहीं · No commission</p></div>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>`);
    w.document.close();
    trackEvent('driver_card_print');
  };
  const card = 'card p-5 mb-4';
  return (
    <div className="max-w-xl">
      <p className="text-sm text-ink-900/65 mb-4">
        {L('Get your own booking link. Put the QR on your vehicle or shop, and send the link to people who already know you.',
          'अपना खुद का बुकिंग लिंक पाएँ। QR अपनी गाड़ी या दुकान पर लगाएँ और जान-पहचान के लोगों को लिंक भेजें।')}
      </p>
      {stats && (
        <div className="mb-4">
          <div className="text-xs font-semibold text-ink-900/55 mb-2">{L('This month', 'इस महीने')}</div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              [stats.views, L('Profile visits', 'प्रोफ़ाइल विज़िट')],
              [stats.requestsForMyVehicles, L('Requests for your vehicles', 'आपके वाहनों के अनुरोध')],
              [stats.tripsCompleted, L('Trips completed', 'पूरी हुई ट्रिप')],
              [`₹${(stats.earned || 0).toLocaleString('en-IN')}`, L('Fares collected', 'कमाया किराया')],
            ].map(([n, label]) => (
              <div key={label} className="card p-3.5">
                <div className="font-display text-2xl font-extrabold text-ink-900">{n}</div>
                <div className="text-xs text-ink-900/55 leading-snug">{label}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-ink-900/45 mt-1.5">
            {L(`Total profile visits so far: ${stats.viewsTotal}. Your own visits are not counted.`, `अब तक कुल विज़िट: ${stats.viewsTotal}। आपकी अपनी विज़िट नहीं गिनी जातीं।`)}
          </p>
        </div>
      )}
      <div className={card}>
        <div className="text-xs font-semibold text-ink-900/55 mb-1">{L('Your link', 'आपका लिंक')}</div>
        <div className="text-sm break-all mb-3">{link}</div>
        <div className="flex flex-wrap gap-2">
          <button onClick={share} className="btn-primary !py-2 !px-4 text-sm"><Icon name="share" className="w-4 h-4" /> {L('Share', 'शेयर करें')}</button>
          <a href={sms} onClick={() => trackEvent('share_click', { from: 'driver_sms' })} className="btn-outline !py-2 !px-4 text-sm">SMS</a>
          <button onClick={() => copy(tagged('driver_copy'), L('Link', 'लिंक'))} className="btn-outline !py-2 !px-4 text-sm">{L('Copy link', 'लिंक कॉपी करें')}</button>
          <button onClick={() => copy(`${text} ${tagged('driver_copy')}`, L('Message', 'संदेश'))} className="btn-outline !py-2 !px-4 text-sm">{L('Copy message', 'संदेश कॉपी करें')}</button>
        </div>
        <p className="text-xs text-ink-900/50 mt-3">{L('Instagram or Facebook: copy the message and paste it into your post or story.', 'Instagram या Facebook: संदेश कॉपी करके पोस्ट या स्टोरी में डालें।')}</p>
      </div>
      <div className={`${card} text-center`}>
        <div className="inline-block bg-white p-3 rounded-2xl border border-ink-900/10">
          <QRCodeCanvas ref={qrRef} value={tagged('driver_qr')} size={200} level="M" marginSize={1} />
        </div>
        <div className="text-sm font-semibold mt-2">{first}</div>
        <div className="flex flex-wrap gap-2 justify-center mt-3">
          <button onClick={downloadQr} className="btn-outline !py-2 !px-4 text-sm"><Icon name="download" className="w-4 h-4" /> {L('Download QR', 'QR डाउनलोड')}</button>
          <button onClick={printCard} className="btn-outline !py-2 !px-4 text-sm">{L('Print card', 'कार्ड प्रिंट करें')}</button>
        </div>
      </div>
      {WHATSAPP_NUMBER && (
        <p className="text-xs text-ink-900/50">{L('Customers who book through your link choose you directly. Anything not working? Message us on WhatsApp.', 'आपके लिंक से बुक करने वाले ग्राहक सीधे आपको चुनते हैं। कोई दिक्कत हो तो WhatsApp करें।')}</p>
      )}
    </div>
  );
}
