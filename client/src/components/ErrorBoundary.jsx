// Catches a crash on one page so the rider sees a friendly message instead of a blank screen.
// A page file that fails to download after a new release is retried once by services/lazyPage.js; if that fails too, it lands here.
import { Component } from 'react';
import { getLang } from '../services/i18n';
import { WHATSAPP_NUMBER } from '../services/share';

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.error('[page crashed]', error);
  }
  componentDidUpdate(prevProps) {
    // Moving to another page clears the error so the rest of the app keeps working.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    const hi = getLang() === 'hi';
    const wa = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi, the MithilaVahan page showed an error.')}` : '';
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <div className="text-5xl mb-3" aria-hidden="true">🛠️</div>
        <h1 className="font-display text-2xl font-extrabold mb-2">{hi ? 'कुछ गड़बड़ हो गई' : 'Something went wrong'}</h1>
        <p className="text-ink-900/65 mb-6">
          {hi ? 'यह पेज खुल नहीं पाया। दोबारा कोशिश करें। आपका डेटा सुरक्षित है।' : 'This page could not open. Please try again. Your data is safe.'}
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          <button onClick={() => window.location.reload()} className="btn-primary">{hi ? 'फिर से खोलें' : 'Reload'}</button>
          <a href="/" className="btn-outline">{hi ? 'होम पर जाएँ' : 'Go home'}</a>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn-outline">WhatsApp</a>}
        </div>
      </div>
    );
  }
}
