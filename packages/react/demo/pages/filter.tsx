import { CheckboxesField, NhswFilter, NhswTable, SelectField } from '@dhcw/design-system-react';
import { useMemo } from 'react';
import { goTo, useAddress } from '../router.js';

// These results are made up.
const RESULTS = [
  { test: 'Blood test', date: '12 January 2026', status: 'Final' },
  { test: 'ECG', date: '9 January 2026', status: 'Draft' },
  { test: 'X-ray', date: '18 December 2025', status: 'Final' },
  { test: 'Blood test', date: '3 November 2025', status: 'Draft' },
];

const option = (text: string) => ({ value: text, text });

const addressOf = (status: string | null, tests: readonly string[]) =>
  `?${new URLSearchParams([...tests.map((t) => ['test', t]), ...(status ? [['status', status]] : [])])}`;

export default function FilterPage() {
  const { search } = useAddress();

  // The address says which filters are applied, so users can go back or save a link.
  const { status, test } = useMemo(() => {
    const applied = new URLSearchParams(search);
    return {
      status: new SelectField('status', 'Status', [{ value: '', text: 'Any status' }, option('Final'), option('Draft')], {
        value: applied.get('status') ?? '',
      }),
      test: new CheckboxesField('test', 'Test', ['Blood test', 'ECG', 'X-ray'].map(option), { value: applied.getAll('test') }),
    };
  }, [search]);

  // Worked out when the address changes, not while the user is choosing.
  const { applied, results } = useMemo(() => {
    const [chosen, tests] = [status.value, test.value ?? []];
    return {
      applied: [
        ...(chosen ? [{ text: chosen, removeHref: addressOf(null, tests) }] : []),
        ...tests.map((t) => ({ text: t, removeHref: addressOf(chosen, tests.filter((other) => other !== t)) })),
      ],
      results: RESULTS.filter((r) => (!chosen || r.status === chosen) && (tests.length === 0 || tests.includes(r.test))),
    };
  }, [status, test]);

  return (
    <>
      <NhswFilter
        id="results-filter"
        groups={[{ fields: [status] }, { fields: [test] }]}
        applied={applied}
        onApply={() => goTo(addressOf(status.value, test.value ?? []))}
      />
      <NhswTable
        caption={`${results.length} ${results.length === 1 ? 'result' : 'results'}`}
        head={['Test', 'Date', 'Status']}
        rows={results.map((r) => [r.test, r.date, r.status])}
      />
    </>
  );
}
