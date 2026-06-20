import './MiqaatModal.css';

export default function MiqaatModal({ miqaat, variant = 'gold', onBegin, onSkip }) {
  const v = variant;

  return (
    <div className="miqaat-overlay" onClick={onSkip}>
      <div className="miqaat-card" onClick={e => e.stopPropagation()}>
        <div className={`miqaat-accent miqaat-accent--${v}`} />
        <div className="miqaat-body">
          <button className="miqaat-skip" onClick={onSkip} aria-label="Skip">×</button>
          <div className="miqaat-today">Today</div>
          <div className={`miqaat-arabic arabic miqaat-arabic--${v}`}>{miqaat.arabicTitle}</div>
          <div className="miqaat-title">{miqaat.title}</div>
          <div className="miqaat-note">{miqaat.note}</div>
          <div className="miqaat-tasbeeh-box">
            <div className="miqaat-tasbeeh-ar arabic">{miqaat.tasbeeh}</div>
            <div className="miqaat-tasbeeh-en">{miqaat.tasbeehEn}</div>
            <div className={`miqaat-target miqaat-target--${v}`}>
              {miqaat.target.toLocaleString()} counts
            </div>
          </div>
          <button className={`miqaat-begin miqaat-begin--${v}`} onClick={onBegin}>
            Begin this Tasbeeh
          </button>
        </div>
      </div>
    </div>
  );
}
