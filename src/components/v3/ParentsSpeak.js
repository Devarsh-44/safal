'use client';
import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { school } from '@/lib/content';
import { listTestimonials } from '@/lib/store';

/** A testimonial field in the visitor's language, falling back to English. */
const tr = (row, k, lang) => (lang !== 'en' && row[`${k}_${lang}`]) || row[k] || '';

/**
 * "Parents speak": testimonials the school added (with the parents' permission) in the admin panel,
 * and always a link to the school's own Google reviews. `variant`: 'marquee' (home) or 'cards' (Life).
 */
export default function ParentsSpeak({ variant = 'marquee', Wrap }) {
  const { t, lang } = useLang();
  const v = t.v3.voices.google;
  const [items, setItems] = useState([]);
  useEffect(() => {
    let on = true;
    listTestimonials().then((rows) => on && setItems(rows)).catch(() => on && setItems([]));
    return () => { on = false; };
  }, []);

  const card = (q, cls, dup) => (
    <figure key={(dup ? 'd' : '') + q.id} className={cls} aria-hidden={dup || undefined}>
      <blockquote>{tr(q, 'quote', lang)}</blockquote>
      <figcaption>{tr(q, 'name', lang)}</figcaption>
    </figure>
  );
  const link = (
    <p className="g-source">
      {!items.length && <span>{v.none}</span>}
      <a className="btn btn-line" href={school.googleReviews} target="_blank" rel="noopener noreferrer">{v.link} ↗</a>
    </p>
  );

  if (!items.length) return <Wrap>{link}</Wrap>;
  return (
    <Wrap>
      {variant === 'cards' ? (
        <div className="cards-notes">{items.map((q) => card(q, 'index-card'))}</div>
      ) : (
        <div className="marquee">
          <div className="track">
            {items.map((q) => card(q, 'quote'))}
            {items.map((q) => card(q, 'quote dup', true))}
          </div>
        </div>
      )}
      {link}
    </Wrap>
  );
}
