// Blog index — list of local travel articles.

import { Link } from 'react-router-dom';
import { ARTICLES } from '../data/blogData';
import SEO from '../components/SEO';
import PageHero from '../ui/PageHero';
import { useLang } from '../services/i18n';
import { PHOTOS } from '../data/placePhotos';
import { BLOG_HI } from '../data/blogHi';
import { PhotoCredits } from '../components/PhotoCredit';

export default function BlogList() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  // newest first (copy, don't mutate the imported array)
  const posts = [...ARTICLES].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div>
      <SEO path="/blog" />
      <PageHero
        title={L('Travel Guide & Blog', 'यात्रा गाइड और ब्लॉग')}
        sub={L('Tips and guides for travelling around Mithilanchal (articles in English)', 'मिथिलांचल में यात्रा के सुझाव और गाइड (लेख अंग्रेज़ी में हैं)')}
      />

      <div className="max-w-5xl mx-auto px-4 py-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {posts.map((p) => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="card overflow-hidden hover:shadow-md transition flex flex-col">
            <div className="h-40 bg-brand-100">
              {PHOTOS[p.photo] && (
                <img src={PHOTOS[p.photo].src} alt={PHOTOS[p.photo].alt} loading="lazy" width="1200" height="675" className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              )}
            </div>
            <div className="p-4 flex flex-col flex-1">
              <div className="text-xs text-gray-500 mb-1">{p.readTime} {L('read', 'पढ़ने का समय')}{lang === 'hi' ? ' · अंग्रेज़ी में' : ''}</div>
              <div className="font-semibold leading-snug">{lang === 'hi' && BLOG_HI[p.slug] ? BLOG_HI[p.slug][0] : p.title}</div>
              <p className="text-sm text-gray-600 mt-1 flex-1">{lang === 'hi' && BLOG_HI[p.slug] ? BLOG_HI[p.slug][1] : p.description}</p>
              <span className="text-brand-600 text-sm font-medium mt-3">{L('Read more', 'आगे पढ़ें')} →</span>
            </div>
          </Link>
        ))}
      </div>
      <PhotoCredits keys={posts.map((p) => p.photo)} className="max-w-5xl mx-auto px-4 pb-10" />
    </div>
  );
}
