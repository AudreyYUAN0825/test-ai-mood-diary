import { EMOTIONS, emotionDisplayLabel } from '../../shared/emotions';
import type {
  EmotionAnalysis,
  InputLanguage,
} from '../../shared/types';

interface AnalysisResultProps {
  emotion: EmotionAnalysis;
  language: InputLanguage;
}

export function IntensityDots({ intensity }: { intensity: number }) {
  return (
    <div className="intensity-dots" aria-label={`情绪强度 ${intensity} / 5`}>
      {[1, 2, 3, 4, 5].map((index) => (
        <span
          key={index}
          className={`intensity-dot${index <= intensity ? ' active' : ''}`}
        />
      ))}
    </div>
  );
}

export function AnalysisResult({
  emotion,
  language,
}: AnalysisResultProps) {
  const info = EMOTIONS[emotion.label];
  return (
    <section
      className="result-card show"
      aria-live="polite"
      style={{ '--emotion-color': info.color } as React.CSSProperties}
    >
      <div className="emotion-orb">{info.emoji}</div>
      <div className="result-main">
        <div className="result-heading">
          <span className="emotion-label">
            {emotionDisplayLabel(emotion.label, language)}
          </span>
          <span className="insight">{emotion.insight}</span>
        </div>
        <div className="keywords">
          {emotion.keywords.map((keyword) => (
            <span className="keyword" key={keyword}>
              # {keyword}
            </span>
          ))}
        </div>
      </div>
      <div className="intensity">
        <div className="intensity-label">情绪强度</div>
        <IntensityDots intensity={emotion.intensity} />
      </div>
    </section>
  );
}
