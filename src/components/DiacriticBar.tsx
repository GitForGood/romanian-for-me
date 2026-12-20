import { useState } from 'react';
import { ROMANIAN_DIACRITICS } from '../utils/romanian';

interface DiacriticBarProps {
  onInsert: (char: string) => void;
}

export function DiacriticBar({ onInsert }: DiacriticBarProps) {
  const [uppercase, setUppercase] = useState(false);

  return (
    <div className="diacritic-bar" role="group" aria-label="Rumänska specialtecken">
      <span className="diacritic-label">Rumänska tecken:</span>
      {ROMANIAN_DIACRITICS.map((ch) => {
        const display = uppercase ? ch.toUpperCase() : ch;
        return (
          <button
            key={ch}
            type="button"
            className="diacritic-key"
            onMouseDown={(e) => {
              // Keep focus in the input field
              e.preventDefault();
            }}
            onClick={() => onInsert(display)}
            title={`Infoga ${display}`}
          >
            {display}
          </button>
        );
      })}
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setUppercase((prev) => !prev)}
        title="Växla versaler/gemener"
      >
        {uppercase ? 'abc' : 'ABC'}
      </button>
    </div>
  );
}
