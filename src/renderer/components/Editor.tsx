import type { InputLanguage } from '../../shared/types';
import { INPUT_COPY } from '../../shared/copy';

interface EditorProps {
  value: string;
  language: InputLanguage;
  analyzing: boolean;
  onChange: (value: string) => void;
  onAnalyze: () => void;
}

export function Editor({
  value,
  language,
  analyzing,
  onChange,
  onAnalyze,
}: EditorProps) {
  const copy = INPUT_COPY[language];
  const disabled = value.trim().length < 10 || analyzing;

  return (
    <section className="editor-card" aria-label={copy.editorLabel}>
      <textarea
        id="journalInput"
        maxLength={2000}
        value={value}
        lang={copy.htmlLang}
        spellCheck={language === 'en'}
        placeholder={copy.placeholder}
        aria-label={copy.inputLabel}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="editor-actions">
        <span className={`count${value.length >= 1800 ? ' near-limit' : ''}`}>
          {value.length} / 2000
        </span>
        <button
          className={`analyze-button${analyzing ? ' loading' : ''}`}
          type="button"
          disabled={disabled}
          onClick={onAnalyze}
        >
          <span className="spark" aria-hidden="true" />
          <span className="button-text">
            {analyzing ? copy.analyzing : copy.analyze}
          </span>
        </button>
      </div>
    </section>
  );
}
