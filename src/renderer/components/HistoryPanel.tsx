import { EMOTIONS, emotionDisplayLabel } from '../../shared/emotions';
import type { JournalEntry } from '../../shared/types';

interface HistoryPanelProps {
  entries: JournalEntry[];
  visibleCount: number;
  onSelect: (entry: JournalEntry) => void;
  onLoadMore: () => void;
}

export function HistoryPanel({
  entries,
  visibleCount,
  onSelect,
  onLoadMore,
}: HistoryPanelProps) {
  const visible = entries.slice(0, visibleCount);
  return (
    <aside className="history-panel">
      <div className="history-head">
        <h2>最近的心情</h2>
        <span>RECENT NOTES</span>
      </div>
      <div className="history-list">
        {visible.length ? (
          visible.map((entry, index) => (
            <button
              className="history-item"
              type="button"
              key={entry.id}
              onClick={() => onSelect(entry)}
              style={
                {
                  '--emotion-color': EMOTIONS[entry.emotion.label].color,
                  animationDelay: `${Math.min(index * 35, 300)}ms`,
                } as React.CSSProperties
              }
            >
              <div className="history-item-top">
                <span className="history-emotion">
                  <span className="history-dot" />
                  {emotionDisplayLabel(entry.emotion.label, entry.language)}
                </span>
                <span className="history-time">{entry.time}</span>
              </div>
              <p className="history-preview">{entry.content.slice(0, 60)}</p>
              <div className="history-date">
                {entry.date.replaceAll('-', ' / ')}
              </div>
            </button>
          ))
        ) : (
          <div className="empty-state">
            第一篇还在等你。
            <br />
            写下十个字，就从这里开始。
          </div>
        )}
      </div>
      {visibleCount < entries.length ? (
        <button className="load-more" type="button" onClick={onLoadMore}>
          加载更多记录
        </button>
      ) : null}
    </aside>
  );
}
