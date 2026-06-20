import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DHIKR } from '../data/dhikr';
import { MIQAATS, WEEKLY } from '../data/miqaat';
import { toHijri, toArabicNumerals } from '../utils/hijri';
import { getCustomDhikr, addCustomDhikr, deleteCustomDhikr } from '../utils/storage';
import MiqaatModal from '../components/MiqaatModal';
import './Home.css';

const HIJRI = toHijri(new Date());
const MIQAAT_KEY = `tasbeeh_miqaat_${HIJRI.year}-${HIJRI.month}-${HIJRI.day}`;

export default function Home() {
  const navigate = useNavigate();
  const [miqaat, setMiqaat] = useState(null);
  const [miqaatVariant, setMiqaatVariant] = useState('gold');
  const [showMiqaat, setShowMiqaat] = useState(false);
  const [customList, setCustomList] = useState(() => getCustomDhikr());
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({ name: '', arabic: '', target: 100, rounds: 1 });

  // Check for today's miqaat on mount
  useEffect(() => {
    const dayKey = `${HIJRI.month}-${HIJRI.day}`;
    const weekday = new Date().getDay();
    const todayMiqaat = MIQAATS[dayKey] || WEEKLY[weekday] || null;
    if (todayMiqaat && !sessionStorage.getItem(MIQAAT_KEY)) {
      sessionStorage.setItem(MIQAAT_KEY, '1');
      setMiqaat(todayMiqaat);
      setMiqaatVariant(HIJRI.month === 1 ? 'hussain' : 'gold');
      setShowMiqaat(true);
    }
  }, []);

  // Navigate to counter with a custom dhikr via URL params
  function startCustom({ name, arabic, target, rounds, variant = 'gold' }) {
    const params = new URLSearchParams({
      mode: 'custom',
      name,
      arabic: arabic || '',
      target: String(target),
      rounds: String(rounds),
      variant,
    });
    navigate(`/counter?${params}`);
  }

  function handleMiqaatBegin() {
    setShowMiqaat(false);
    startCustom({
      name: miqaat.tasbeehEn,
      arabic: miqaat.tasbeeh,
      target: miqaat.target,
      rounds: 1,
      variant: miqaatVariant,
    });
  }

  function handleDelete(id) {
    deleteCustomDhikr(id);
    setCustomList(getCustomDhikr());
  }

  function handleAddSubmit(e) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    const item = addCustomDhikr({
      name,
      arabic: form.arabic.trim(),
      target: Math.max(1, parseInt(form.target, 10) || 100),
      rounds: Math.max(1, parseInt(form.rounds, 10) || 1),
    });
    setCustomList(getCustomDhikr());
    setShowAddModal(false);
    setForm({ name: '', arabic: '', target: 100, rounds: 1 });
    startCustom(item);
  }

  function closeAddModal() {
    setShowAddModal(false);
    setForm({ name: '', arabic: '', target: 100, rounds: 1 });
  }

  return (
    <main className="page home-page">
      {/* Hijri date */}
      <div className="hijri-date">
        <div className="hijri-ar arabic">
          {toArabicNumerals(HIJRI.day)} {HIJRI.monthAr} {toArabicNumerals(HIJRI.year)}
        </div>
        <div className="hijri-en">{HIJRI.day} {HIJRI.monthEn} {HIJRI.year} AH</div>
      </div>

      {/* Preset dhikr grid */}
      <div className="dhikr-grid">
        {DHIKR.map((d, i) => (
          <button
            key={d.id}
            className={`dhikr-card dhikr-card--${d.variant}`}
            onClick={() => navigate(`/counter?dhikr=${i}`)}
          >
            <span className="card-arabic arabic">{d.arabic}</span>
            <span className="card-name">{d.name}</span>
            <span className="card-meta">{d.target} &times; {d.rounds}</span>
          </button>
        ))}
      </div>

      {/* Custom dhikr section */}
      <div className="custom-section">
        {customList.length > 0 && (
          <div className="custom-list">
            {customList.map(d => (
              <div key={d.id} className="custom-wrap">
                <button
                  className="dhikr-card dhikr-card--custom"
                  onClick={() => startCustom(d)}
                >
                  {d.arabic && <span className="card-arabic arabic">{d.arabic}</span>}
                  <span className="card-name">{d.name}</span>
                  <span className="card-meta card-meta--custom">{d.target} &times; {d.rounds}</span>
                </button>
                <button
                  className="custom-del"
                  onClick={() => handleDelete(d.id)}
                  aria-label={`Delete ${d.name}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <button className="add-custom-btn" onClick={() => setShowAddModal(true)}>
          + Add Custom Tasbeeh
        </button>
      </div>

      {/* Miqaat modal */}
      {showMiqaat && miqaat && (
        <MiqaatModal
          miqaat={miqaat}
          variant={miqaatVariant}
          onBegin={handleMiqaatBegin}
          onSkip={() => setShowMiqaat(false)}
        />
      )}

      {/* Add custom tasbeeh modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={closeAddModal}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Custom Tasbeeh</span>
              <button className="modal-close" onClick={closeAddModal}>×</button>
            </div>
            <form className="modal-form" onSubmit={handleAddSubmit}>
              <label className="form-label">
                Tasbeeh name *
                <input
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Doa-e-Akasha"
                  required
                  autoFocus
                />
              </label>
              <label className="form-label">
                Arabic text (optional)
                <input
                  className="form-input form-input--arabic arabic"
                  dir="rtl"
                  value={form.arabic}
                  onChange={e => setForm(f => ({ ...f, arabic: e.target.value }))}
                  placeholder="اكتب هنا"
                />
              </label>
              <div className="form-row">
                <label className="form-label">
                  Count target
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    value={form.target}
                    onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
                  />
                </label>
                <label className="form-label">
                  Rounds
                  <input
                    className="form-input"
                    type="number"
                    min="1"
                    value={form.rounds}
                    onChange={e => setForm(f => ({ ...f, rounds: e.target.value }))}
                  />
                </label>
              </div>
              <button type="submit" className="form-submit">Save & Start</button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
