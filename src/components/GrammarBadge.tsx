import type { GrammarTag } from '../types';

const TAG_LABELS: Record<GrammarTag, string> = {
  masc: 'Maskulinum',
  fem: 'Femininum',
  neut: 'Neutrum',
  verb: 'Verb',
  case: 'Kasus',
  pronoun: 'Pronomen',
  general: 'Grund',
};

export function GrammarBadge({ tag }: { tag: GrammarTag }) {
  return <span className={`tag-pill tag-${tag}`}>{TAG_LABELS[tag]}</span>;
}

export function GrammarLegend() {
  const keys: GrammarTag[] = ['masc', 'fem', 'neut', 'verb', 'case', 'pronoun'];
  return (
    <div className="legend-bar" aria-label="Färgkodning för grammatik">
      <strong style={{ marginRight: '0.25rem' }}>Färgkod:</strong>
      {keys.map((tag) => (
        <GrammarBadge key={tag} tag={tag} />
      ))}
    </div>
  );
}
