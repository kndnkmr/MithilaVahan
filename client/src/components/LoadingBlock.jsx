// Shared loading UI so every page loads the same way.
//   <Spinner />                      inline spinner
//   <LoadingBlock label="..." />     centered block for a whole page/section
//   <Skeleton className="h-4 w-1/2" /> grey placeholder bar
import { useLang } from '../services/i18n';

export function Spinner({ size = 20, className = '' }) {
  return (
    <svg className={`animate-spin text-brand-500 ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" role="status" aria-label="Loading">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} aria-hidden="true" />;
}

export default function LoadingBlock({ label, className = 'py-16' }) {
  const lang = useLang();
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-gray-500 text-sm ${className}`}>
      <Spinner size={28} />
      <span>{label || (lang === 'hi' ? 'लोड हो रहा है…' : 'Loading…')}</span>
    </div>
  );
}
