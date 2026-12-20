import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { referenceTables } from '../data';
import type { ReferenceTable } from '../types';
import { GrammarLegend } from './GrammarBadge';

const CATEGORIES: Array<'Alla' | ReferenceTable['category']> = [
  'Alla',
  'Artiklar & Genus',
  'Kasus',
  'Verb',
  'Pronomen',
  'Uttal',
];

export function ReferenceView() {
  const [category, setCategory] =
    useState<'Alla' | ReferenceTable['category']>('Alla');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return referenceTables.filter((t) => {
      if (category !== 'Alla' && t.category !== category) return false;
      if (!q) return true;
      const haystack = [
        t.title,
        t.description,
        t.tip ?? '',
        ...t.headers,
        ...t.rows.flatMap((r) => r.cells),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, query]);

  return (
    <div>
      <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.65rem' }}>
        Mönsterbank & Grammatikreferens
      </h1>
      <p className="muted" style={{ margin: '0 0 1.25rem' }}>
        Snabba, färgkodade fusklappar över rumänskans kärnmönster. Perfekt att
        ha uppe när du läser eller skriver.
      </p>

      <GrammarLegend />

      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'center',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 380 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-muted)',
            }}
          />
          <input
            type="search"
            className="text-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Sök t.ex. genitiv, să, -ul, neutrum..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="pill-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pill-tab ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {filtered.length === 0 ? (
          <div className="card">
            <p className="muted" style={{ margin: 0 }}>
              Inga tabeller matchade „{query}”. Testa ett annat sökord.
            </p>
          </div>
        ) : (
          filtered.map((table) => (
            <section key={table.id} className="card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.35rem',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.22rem' }}>{table.title}</h2>
                <span className="tag-pill tag-general">{table.category}</span>
              </div>
              <p
                className="muted"
                style={{ margin: '0 0 0.9rem', fontSize: '0.88rem' }}
              >
                {table.description}
              </p>

              <div className="table-wrap">
                <table className="grammar-table">
                  <thead>
                    <tr>
                      {table.headers.map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={row.tag ? `row-tag-${row.tag}` : undefined}
                      >
                        {row.cells.map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {table.tip && <p className="table-caption">Tips: {table.tip}</p>}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
