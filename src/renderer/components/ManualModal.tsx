import { useState } from 'react';
import { EMOTIONS, emotionDisplayLabel } from '../../shared/emotions';
import type {
  EmotionAnalysis,
  EmotionLabel,
  InputLanguage,
} from '../../shared/types';
import { Modal } from './Modal';

interface ManualModalProps {
  open: boolean;
  language: InputLanguage;
  onClose: () => void;
  onSave: (emotion: EmotionAnalysis) => Promise<void>;
}

export function ManualModal({
  open,
  language,
  onClose,
  onSave,
}: ManualModalProps) {
  const [label, setLabel] = useState<EmotionLabel>('平静');
  const [intensity, setIntensity] = useState(3);
  const [insight, setInsight] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const finalInsight =
        insight.trim() ||
        (language === 'en'
          ? 'You are noticing this moment with care.'
          : '你正在认真看见此刻的自己');
      await onSave({
        label,
        intensity,
        insight: finalInsight,
        keywords:
          language === 'en'
            ? [emotionDisplayLabel(label, 'en'), 'present', 'awareness']
            : [label, '此刻', '自我觉察'],
      });
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : '日记保存失败，请重试',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="manualTitle"
      title="手动记录心情"
      subtitle="AI 偶尔缺席，但这一刻仍值得留下"
    >
      <span className="field-label">选择最接近的情绪</span>
      <div className="manual-grid">
        {(Object.keys(EMOTIONS) as EmotionLabel[]).map((emotionLabel) => (
          <button
            className={`manual-emotion${
              emotionLabel === label ? ' selected' : ''
            }`}
            type="button"
            key={emotionLabel}
            onClick={() => setLabel(emotionLabel)}
            style={
              {
                '--emotion-color': EMOTIONS[emotionLabel].color,
              } as React.CSSProperties
            }
          >
            {EMOTIONS[emotionLabel].emoji}
            <br />
            {emotionDisplayLabel(emotionLabel, language)}
          </button>
        ))}
      </div>
      <label className="field-label" htmlFor="manualIntensity">
        情绪强度
      </label>
      <div className="range-wrap">
        <input
          id="manualIntensity"
          type="range"
          min="1"
          max="5"
          value={intensity}
          onChange={(event) => setIntensity(Number(event.target.value))}
        />
        <output>{intensity}</output>
      </div>
      <label className="field-label" htmlFor="manualInsight">
        给此刻的一句话（可选）
      </label>
      <input
        className="field-input"
        id="manualInsight"
        maxLength={language === 'en' ? 80 : 20}
        value={insight}
        placeholder={
          language === 'en'
            ? 'A gentle note to yourself'
            : '例如：今天需要对自己温柔一点'
        }
        onChange={(event) => setInsight(event.target.value)}
      />
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="settings-actions">
        <button
          className="primary-action"
          type="button"
          disabled={busy}
          onClick={save}
        >
          保存这篇日记
        </button>
        <button className="secondary-action" type="button" onClick={onClose}>
          暂不保存
        </button>
      </div>
    </Modal>
  );
}
