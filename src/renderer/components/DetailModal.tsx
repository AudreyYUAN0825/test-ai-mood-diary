import { EMOTIONS, emotionDisplayLabel } from '../../shared/emotions';
import type { JournalEntry } from '../../shared/types';
import { IntensityDots } from './AnalysisResult';
import { Modal } from './Modal';

interface DetailModalProps {
  entry: JournalEntry | null;
  onClose: () => void;
}

export function DetailModal({ entry, onClose }: DetailModalProps) {
  if (!entry) {
    return (
      <Modal
        open={false}
        onClose={onClose}
        labelledBy="detailTitle"
        title="日记详情"
      />
    );
  }

  const info = EMOTIONS[entry.emotion.label];
  const label = emotionDisplayLabel(entry.emotion.label, entry.language);
  return (
    <Modal
      open
      onClose={onClose}
      labelledBy="detailTitle"
      title={`${info.emoji} ${label}`}
      subtitle={`${entry.date.replaceAll('-', ' / ')} · ${entry.time}`}
    >
      <p className="detail-content">{entry.content}</p>
      <div
        className="detail-analysis"
        style={{ '--emotion-color': info.color } as React.CSSProperties}
      >
        <div className="result-heading">
          <span className="emotion-label">{label}</span>
          <span className="insight">{entry.emotion.insight}</span>
        </div>
        <div className="keywords">
          {entry.emotion.keywords.map((keyword) => (
            <span className="keyword" key={keyword}>
              # {keyword}
            </span>
          ))}
        </div>
        <div className="detail-row">
          <IntensityDots intensity={entry.emotion.intensity} />
          <span>{entry.wordCount} 字</span>
        </div>
      </div>
    </Modal>
  );
}
