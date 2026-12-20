import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Layers,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import { allBuiltInSrsCards, allLessons } from '../data';
import type {
  CustomSrsCard,
  GrammarTag,
  Lesson,
  SrsCardTemplate,
  UserProgress,
} from '../types';
import { speakRomanian } from '../utils/romanian';
import {
  createInitialSrsState,
  formatIntervalPreview,
  isCardDue,
  type SrsRating,
} from '../utils/srs';
import { DiacriticBar } from './DiacriticBar';
import { GrammarBadge } from './GrammarBadge';

interface SrsViewProps {
  progress: UserProgress;
  onRateCard: (cardId: string, rating: SrsRating) => void;
  onAddLessonSrs: (lesson: Lesson) => void;
  onAddCustomCard: (card: Omit<CustomSrsCard, 'id' | 'createdIso'>) => void;
  onDeleteCustomCard: (cardId: string) => void;
}

type SrsTab = 'review' | 'manage' | 'create';

interface UnifiedCard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  note: string;
  tag: GrammarTag;
  exampleRo?: string;
  exampleSv?: string;
  sourceLabel: string;
  isCustom?: boolean;
}

export function SrsView({
  progress,
  onRateCard,
  onAddLessonSrs,
  onAddCustomCard,
  onDeleteCustomCard,
}: SrsViewProps) {
  const [tab, setTab] = useState<SrsTab>('review');
  const [revealed, setRevealed] = useState(false);

  // Create custom card form state
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [note, setNote] = useState('');
  const [exampleRo, setExampleRo] = useState('');
  const [tag, setTag] = useState<GrammarTag>('general');
  const [activeField, setActiveField] = useState<'front' | 'back' | 'exampleRo'>('back');
  const backRef = useRef<HTMLInputElement | null>(null);
  const frontRef = useRef<HTMLInputElement | null>(null);
  const exampleRef = useRef<HTMLInputElement | null>(null);

  const activeCards: UnifiedCard[] = useMemo(() => {
    const builtInMap = new Map<string, SrsCardTemplate>(
      allBuiltInSrsCards.map((c) => [c.id, c]),
    );
    const list: UnifiedCard[] = [];

    for (const cardId of Object.keys(progress.srsStates)) {
      const tpl = builtInMap.get(cardId);
      if (tpl) {
        const lesson = allLessons.find((l) => l.id === tpl.lessonId);
        list.push({
          id: tpl.id,
          front: tpl.front,
          back: tpl.back,
          hint: tpl.hint,
          note: tpl.note,
          tag: tpl.tag,
          exampleRo: tpl.exampleRo,
          exampleSv: tpl.exampleSv,
          sourceLabel: lesson ? `${lesson.level} · Lektion ${lesson.number}` : tpl.level,
        });
      }
    }

    for (const custom of progress.customCards) {
      list.push({
        id: custom.id,
        front: custom.front,
        back: custom.back,
        hint: custom.hint,
        note: custom.note,
        tag: custom.tag,
        exampleRo: custom.exampleRo,
        exampleSv: custom.exampleSv,
        sourceLabel: 'Eget kort',
        isCustom: true,
      });
    }

    return list;
  }, [progress.srsStates, progress.customCards]);

  const dueCards = useMemo(() => {
    const now = new Date();
    return activeCards
      .filter((card) => {
        const st = progress.srsStates[card.id] ?? createInitialSrsState(card.id);
        return isCardDue(st, now);
      })
      .sort((a, b) => {
        const sa = progress.srsStates[a.id]?.nextReviewIso ?? '';
        const sb = progress.srsStates[b.id]?.nextReviewIso ?? '';
        return sa.localeCompare(sb);
      });
  }, [activeCards, progress.srsStates]);

  const currentCard = dueCards[0];
  const currentState = currentCard
    ? progress.srsStates[currentCard.id] ?? createInitialSrsState(currentCard.id)
    : null;

  function handleRate(rating: SrsRating) {
    if (!currentCard) return;
    onRateCard(currentCard.id, rating);
    setRevealed(false);
  }

  function handleInsertDiacritic(ch: string) {
    const map = {
      front: { val: front, set: setFront, ref: frontRef },
      back: { val: back, set: setBack, ref: backRef },
      exampleRo: { val: exampleRo, set: setExampleRo, ref: exampleRef },
    }[activeField];

    const el = map.ref.current;
    if (!el) {
      map.set(map.val + ch);
      return;
    }
    const start = el.selectionStart ?? map.val.length;
    const end = el.selectionEnd ?? map.val.length;
    const next = map.val.slice(0, start) + ch + map.val.slice(end);
    map.set(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    });
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    onAddCustomCard({
      front: front.trim(),
      back: back.trim(),
      note: note.trim(),
      exampleRo: exampleRo.trim() || undefined,
      tag,
    });
    setFront('');
    setBack('');
    setNote('');
    setExampleRo('');
    setTab('review');
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.65rem' }}>
            Spaced Repetition (SRS)
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Repetera ord, genus, verbformer och grammatikmönster precis innan du
            glömmer dem.
          </p>
        </div>
      </div>

      <div className="pill-tabs">
        <button
          type="button"
          className={`pill-tab ${tab === 'review' ? 'active' : ''}`}
          onClick={() => setTab('review')}
        >
          Dagens repetition ({dueCards.length})
        </button>
        <button
          type="button"
          className={`pill-tab ${tab === 'manage' ? 'active' : ''}`}
          onClick={() => setTab('manage')}
        >
          Kortlek & lektionskort ({activeCards.length})
        </button>
        <button
          type="button"
          className={`pill-tab ${tab === 'create' ? 'active' : ''}`}
          onClick={() => setTab('create')}
        >
          + Skapa eget kort
        </button>
      </div>

      {/* TAB: REVIEW */}
      {tab === 'review' && (
        <div className="flashcard-stage">
          {activeCards.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.25rem' }}>
              <Layers
                size={36}
                style={{ color: 'var(--brand)', marginBottom: '0.6rem' }}
              />
              <h2 style={{ margin: '0 0 0.4rem' }}>Din kortlek är tom än så länge</h2>
              <p className="muted" style={{ maxWidth: 460, margin: '0 auto 1.25rem' }}>
                Gör en lektion och skicka in dess kort i SRS, eller aktivera
                valfria lektioners kort direkt härifrån.
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onAddLessonSrs(allLessons[0])}
                >
                  Aktivera Lektion 1 ({allLessons[0].srsCards.length} kort)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setTab('manage')}
                >
                  Välj lektioner att lägga till
                </button>
              </div>
            </div>
          ) : !currentCard || !currentState ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.25rem' }}>
              <CheckCircle2
                size={40}
                style={{ color: 'var(--success-fg)', marginBottom: '0.6rem' }}
              />
              <h2 style={{ margin: '0 0 0.4rem' }}>Allt repeterat för nu!</h2>
              <p className="muted" style={{ maxWidth: 440, margin: '0 auto 1.25rem' }}>
                Du har gått igenom alla förfallna kort i din lek ({activeCards.length}{' '}
                aktiva kort totalt). Vill du fylla på med fler mönster?
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setTab('manage')}
              >
                Lägg till fler lektionskort
              </button>
            </div>
          ) : (
            <div className="flashcard">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <GrammarBadge tag={currentCard.tag} />
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    {currentCard.sourceLabel}
                  </span>
                </div>
                <span className="muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {dueCards.length} kvar
                </span>
              </div>

              <div>
                <div className="flashcard-front">{currentCard.front}</div>
                {currentCard.hint && !revealed && (
                  <p
                    className="muted"
                    style={{ textAlign: 'center', fontSize: '0.85rem', margin: 0 }}
                  >
                    Tips: {currentCard.hint}
                  </p>
                )}
              </div>

              {!revealed ? (
                <div style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setRevealed(true)}
                  >
                    <Eye size={16} />
                    Visa svar & förklaring
                  </button>
                </div>
              ) : (
                <div className="flashcard-back">
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      justifyContent: 'center',
                    }}
                  >
                    <div className="flashcard-answer">{currentCard.back}</div>
                    <button
                      type="button"
                      className="speak-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() =>
                        speakRomanian(currentCard.exampleRo ?? currentCard.back)
                      }
                      title="Lyssna"
                    >
                      <Volume2 size={15} />
                    </button>
                  </div>

                  {currentCard.note && (
                    <p
                      className="muted"
                      style={{ fontSize: '0.88rem', margin: '0.25rem 0 0.6rem' }}
                    >
                      {currentCard.note}
                    </p>
                  )}

                  {currentCard.exampleRo && (
                    <div
                      className="card-subtle"
                      style={{
                        textAlign: 'left',
                        margin: '0.75rem 0',
                        padding: '0.65rem 0.9rem',
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>{currentCard.exampleRo}</div>
                      {currentCard.exampleSv && (
                        <div className="muted" style={{ fontSize: '0.84rem' }}>
                          {currentCard.exampleSv}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="srs-rating-grid">
                    <button
                      type="button"
                      className="srs-rate-btn again"
                      onClick={() => handleRate(1)}
                    >
                      <span>Igen</span>
                      <small>{formatIntervalPreview(currentState, 1)}</small>
                    </button>
                    <button
                      type="button"
                      className="srs-rate-btn hard"
                      onClick={() => handleRate(3)}
                    >
                      <span>Svårt</span>
                      <small>{formatIntervalPreview(currentState, 3)}</small>
                    </button>
                    <button
                      type="button"
                      className="srs-rate-btn good"
                      onClick={() => handleRate(4)}
                    >
                      <span>Bra</span>
                      <small>{formatIntervalPreview(currentState, 4)}</small>
                    </button>
                    <button
                      type="button"
                      className="srs-rate-btn easy"
                      onClick={() => handleRate(5)}
                    >
                      <span>Lätt</span>
                      <small>{formatIntervalPreview(currentState, 5)}</small>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: MANAGE DECK */}
      {tab === 'manage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card">
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.25rem' }}>
              Aktivera kort från lektioner
            </h2>
            <p className="muted" style={{ margin: '0 0 1rem', fontSize: '0.88rem' }}>
              Du kan lägga in kortpaket från vilken lektion som helst i din
              dagliga SRS-kö.
            </p>
            <div className="example-list">
              {allLessons.map((lesson) => {
                const added = progress.addedLessonSrsIds.includes(lesson.id);
                return (
                  <div key={lesson.id} className="example-row">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span className={`level-badge level-${lesson.level}`}>
                          {lesson.level}
                        </span>
                        <strong>
                          {lesson.number}. {lesson.title}
                        </strong>
                      </div>
                      <div className="muted" style={{ fontSize: '0.83rem' }}>
                        {lesson.srsCards.length} kort
                      </div>
                    </div>
                    {added ? (
                      <span
                        style={{
                          color: 'var(--success-fg)',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ✓ Aktiv
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAddLessonSrs(lesson)}
                      >
                        <Plus size={14} />
                        Lägg till
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {progress.customCards.length > 0 && (
            <div className="card">
              <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.2rem' }}>
                Dina egna kort ({progress.customCards.length})
              </h2>
              <div className="example-list">
                {progress.customCards.map((c) => (
                  <div key={c.id} className="example-row">
                    <div>
                      <GrammarBadge tag={c.tag} />
                      <div className="example-ro" style={{ marginTop: '0.25rem' }}>
                        {c.front}
                      </div>
                      <div className="example-sv">→ {c.back}</div>
                      {c.note && <div className="example-note">{c.note}</div>}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteCustomCard(c.id)}
                      title="Ta bort kort"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: CREATE CUSTOM CARD */}
      {tab === 'create' && (
        <form className="card form-grid" onSubmit={handleCreateSubmit}>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Skapa eget SRS-kort</h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Perfekt för nya ord du stöter på i Duolingo, samtal eller rumänsk
            media.
          </p>

          <div>
            <label className="field-label" htmlFor="custom-front">
              Framsida (fråga / svenskt ord eller mönster)
            </label>
            <input
              id="custom-front"
              ref={frontRef}
              type="text"
              className="text-input"
              value={front}
              onFocus={() => setActiveField('front')}
              onChange={(e) => setFront(e.target.value)}
              placeholder="t.ex. ett fönster / två fönster (neutrum)"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="custom-back">
              Baksida (svar på rumänska)
            </label>
            <input
              id="custom-back"
              ref={backRef}
              type="text"
              className="text-input"
              value={back}
              onFocus={() => setActiveField('back')}
              onChange={(e) => setBack(e.target.value)}
              placeholder="t.ex. un geam / două geamuri"
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="custom-example">
              Exempelmening på rumänska (valfritt)
            </label>
            <input
              id="custom-example"
              ref={exampleRef}
              type="text"
              className="text-input"
              value={exampleRo}
              onFocus={() => setActiveField('exampleRo')}
              onChange={(e) => setExampleRo(e.target.value)}
              placeholder="t.ex. Geamul este deschis."
            />
          </div>

          <DiacriticBar onInsert={handleInsertDiacritic} />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.85rem',
            }}
          >
            <div>
              <label className="field-label" htmlFor="custom-tag">
                Grammatikkategori (färgkod)
              </label>
              <select
                id="custom-tag"
                className="select-input"
                value={tag}
                onChange={(e) => setTag(e.target.value as GrammarTag)}
              >
                <option value="general">Grund / Allmänt</option>
                <option value="masc">Maskulinum</option>
                <option value="fem">Femininum</option>
                <option value="neut">Neutrum</option>
                <option value="verb">Verb</option>
                <option value="case">Kasus (Genitiv/Dativ)</option>
                <option value="pronoun">Pronomen</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="custom-note">
                Grammatiknotis (valfritt)
              </label>
              <input
                id="custom-note"
                type="text"
                className="text-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="t.ex. Neutrum: un i sg, două i pl"
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} />
              Spara kort i SRS
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
