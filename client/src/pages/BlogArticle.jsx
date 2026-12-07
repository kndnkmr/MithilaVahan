// Single blog article page.

import { Link, useParams } from 'react-router-dom';
import { getArticle, ARTICLES } from '../data/blogData';
import SEO from '../components/SEO';
import ShareButton from '../components/ShareButton';
import { useLang } from '../services/i18n';
import { PHOTOS } from '../data/placePhotos';
import { PhotoCredit } from '../components/PhotoCredit';
import { BLOG_HI } from '../data/blogHi';
import { BLOG_BODY_HI } from '../data/blogBodyHi';

export default function BlogArticle() {
  const { slug } = useParams();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const hiBody = lang === 'hi' && BLOG_BODY_HI[slug] ? BLOG_BODY_HI[slug].body : null;
  const article = getArticle(slug);

  if (!article) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">
        {L('Article not found.', 'लेख नहीं मिला।')} <Link to="/blog" className="text-brand-600">{L('Back to blog', 'ब्लॉग पर वापस')}</Link>
      </div>
    );
  }

  const related = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <article className="max-w-3xl mx-auto px-4 py-10">
      <SEO path={`/blog/${slug}`} />
      <Link to="/blog" className="text-brand-600 text-sm inline-block py-1.5">← {L('Back to blog', 'ब्लॉग पर वापस')}</Link>
      <h1 className="text-3xl font-bold mt-3 leading-tight">{lang === 'hi' && BLOG_HI[slug] ? BLOG_HI[slug][0] : article.title}</h1>
      {lang === 'hi' && BLOG_HI[slug] && (
        <p className="mt-2 text-ink-900/70">{BLOG_HI[slug][1]}</p>
      )}
      <div className="text-sm text-gray-500 mt-2">
        {new Date(article.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        {' · '}{article.readTime} {L('read', 'पढ़ने का समय')}
      </div>
      <div className="mt-3"><ShareButton title={article.title} text={article.title} path={`/blog/${slug}`} from="blog" /></div>

      {PHOTOS[article.photo] && (
        <figure className="mt-5">
          <img src={PHOTOS[article.photo].src} alt={PHOTOS[article.photo].alt} width="1200" height="675"
            className="w-full rounded-2xl object-cover aspect-video" />
          <PhotoCredit k={article.photo} />
        </figure>
      )}

      <div className="mt-6 space-y-4">
        {article.body.map((block, i) => {
          // Hindi text lines up block by block with the English (data/blogBodyHi.js).
          const text = (hiBody && hiBody[i]) || block.text;
          return block.type === 'h' ? (
            <h2 key={i} className="text-xl font-bold text-gray-900 mt-6">{text}</h2>
          ) : (
            <p key={i} className="text-gray-700 leading-relaxed">{text}</p>
          );
        })}
      </div>

      {/* CTA */}
      {article.cta && (
        <div className="mt-8 card p-5 text-center bg-brand-50 border-brand-100">
          <Link to={article.cta.to} className="btn-primary inline-block">{(lang === 'hi' && BLOG_BODY_HI[slug]?.cta) || article.cta.label}</Link>
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-10">
          <h3 className="font-bold mb-3">{L('More travel reads', 'और यात्रा लेख')}</h3>
          <div className="space-y-2">
            {related.map((r) => (
              <Link key={r.slug} to={`/blog/${r.slug}`} className="block py-1.5 text-brand-600 hover:underline text-sm">
                {lang === 'hi' && BLOG_HI[r.slug] ? BLOG_HI[r.slug][0] : r.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
