import { NhswPagination, type PageNumber } from '@dhcw/design-system-react';
import { useAddress } from '../router.js';

const LAST = 10;
const href = (page: number) => `?page=${page}`;

export default function PaginationPage() {
  const current = Number(useAddress().searchParams.get('page') ?? 1);
  // The first and last page, the current one and those beside it, with a gap where pages are left out.
  const pages: PageNumber[] = [];
  for (let page = 1; page <= LAST; page++) {
    if (page === 1 || page === LAST || Math.abs(page - current) <= 1) {
      pages.push({ number: page, href: href(page), current: page === current });
    } else if (pages.at(-1) !== 'gap') {
      pages.push('gap');
    }
  }
  return (
    <>
      <p className="nhsw-body">{`This is page ${current} of ${LAST}.`}</p>
      <NhswPagination
        aria-label="Results"
        pages={pages}
        previous={current > 1 ? { href: href(current - 1) } : undefined}
        next={current < LAST ? { href: href(current + 1) } : undefined}
      />
      <NhswPagination previous={{ href: '/panel', label: 'Panel' }} next={{ href: '/radios', label: 'Radios' }} />
    </>
  );
}
