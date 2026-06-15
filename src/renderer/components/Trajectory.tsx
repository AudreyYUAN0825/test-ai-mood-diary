import { EMOTIONS } from '../../shared/emotions';
import type { JournalEntry } from '../../shared/types';

export function Trajectory({ entries }: { entries: JournalEntry[] }) {
  const recent = entries.slice(0, 30).reverse();
  return (
    <footer className="trajectory">
      <div className="trajectory-title">情绪轨迹</div>
      <div className="trajectory-dots">
        {recent.length ? (
          recent.map((entry) => (
            <span
              className="track-dot"
              key={entry.id}
              style={
                {
                  '--emotion-color': EMOTIONS[entry.emotion.label].color,
                } as React.CSSProperties
              }
              title={`${entry.emotion.label} · ${entry.date} ${entry.time}`}
            />
          ))
        ) : (
          <span className="track-empty">
            从第一篇日记开始，看见自己的情绪流动
          </span>
        )}
      </div>
      <div className="privacy-note">数据仅存于本机</div>
    </footer>
  );
}
