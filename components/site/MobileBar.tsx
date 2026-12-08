import type { Lang } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { Icon } from '../icons';

export function MobileBar({ lang, phone }: { lang: Lang; phone: string }) {
  const t = DICT[lang];
  return (
    <nav className="mbar glass" aria-label="Quick links">
      <a href="#menu"><Icon.menu />{t.nav.menu}</a>
      <a className="b" href="#book"><Icon.cal />{t.nav.book}</a>
      <a href="#location"><Icon.pin />{t.nav.location}</a>
      <a href={`tel:${phone.replace(/\s/g, '')}`}><Icon.phone />{t.location.call}</a>
    </nav>
  );
}
