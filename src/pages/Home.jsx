import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DHIKR } from '../data/dhikr';
import { MIQAATS, WEEKLY } from '../data/miqaat';
import { toHijri, toArabicNumerals } from '../utils/hijri';
import {
  getCustomDhikr, addCustomDhikr, deleteCustomDhikr,
  getPresetOverrides, savePresetOverride, clearPresetOverride,
} from '../utils/storage';
import MiqaatModal from '../components/MiqaatModal';
import './Home.css';

const HIJRI = toHijri(new Date());
const MIQAAT_KEY = `tasbeeh_miqaat_${HIJRI.year}-${HIJRI.month}-${HIJRI.day}`;
const COLORS = ['#1A3A2A', '#2A0A0A', '#0A1A2A', '#1A0A2A', '#0A2A2A', '#1A1A1A'];

export default function Home() {
  const navigate = useNavigate();
  const [miqaat, setMiqaat] = useState(null);
  const [miqaatVariant, setMiqaatVariant] = useState('gold');
  const [showMiqaat, setShowMiqaat] = useState(false);
  const [customList, setCustomList] = useState(() => getCustomDhikr());
  const [overrides, setOverrides] = useState(() => getPresetOverrides());

  // unified modal: null | 'add' | 'editPreset'
  const [modalMode, setModalMode] = useState(null);
  const [editingDhikr, setEditingDhikr] = useState(null);
  const [form, setForm] = useState({ name: '', arabic: '', target: 100, rounds: 1, color: '#1A3A2A' });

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

  function startCustom({ name, arabic, target, rounds, variant = 'gold' }) {
    const params = new URLSearchParams({
      mode: 'custom', name, arabic: arabic || '',
      target: String(target), rounds: String(rounds), variant,
    });
    navigate(`/counter?${params}`);
  }

  function handleMiqaatBegin() {
    setShowMiqaat(false);
    startCustom({
      name: miqaat.tasbeehEn, arabic: miqaat.tasbeeh,
      target: miqaat.target, rounds: 1, variant: miqaatVariant,
    });
  }

  function handleDelete(id) {
    deleteCustomDhikr(id);
    setCustomList(getCustomDhikr());
  }

  function closeModal() {
    setModalMode(null);
    setEditingDhikr(null);
  }

  function openAdd() {
    setForm({ name: '', arabic: '', target: 100, rounds: 1, color: '#1A3A2A' });
    setModalMode('add');
  }

  function openEditPreset(d) {
    const ovr = overrides[d.name] || {};
    setForm({
      name: d.name,
      arabic: d.arabic,
      target: ovr.target || d.target,
      rounds: ovr.rounds || d.rounds,
      color: ovr.color || '#1A3A2A',
    });
    setEditingDhikr(d);
    setModalMode('editPreset');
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
      color: form.color,
    });
    setCustomList(getCustomDhikr());
    closeModal();
    startCustom(item);
  }

  function handlePresetSave(e) {
    e.preventDefault();
    savePresetOverride(editingDhikr.name, {
      target: Math.max(1, parseInt(form.target, 10) || editingDhikr.target),
      rounds: Math.max(1, parseInt(form.rounds, 10) || editingDhikr.rounds),
      color: form.color,
    });
    setOverrides(getPresetOverrides());
    closeModal();
  }

  function handlePresetReset() {
    clearPresetOverride(editingDhikr.name);
    setOverrides(getPresetOverrides());
    closeModal();
  }

  const isEditPreset = modalMode === 'editPreset';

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
        {DHIKR.map((d, i) => {
          const ovr = overrides[d.name] || {};
          return (
            <div key={d.id} className="card-wrap">
              <button
                className={`dhikr-card dhikr-card--${d.variant}`}
                style={ovr.color ? { background: ovr.color } : undefined}
                onClick={() => navigate(`/counter?dhikr=${i}`)}
              >
                <span className="card-arabic arabic">{d.arabic}</span>
                <span className="card-name">{d.name}</span>
                <span className="card-meta">{ovr.target || d.target} &times; {ovr.rounds || d.rounds}</span>
              </button>
              <button
                className="card-edit"
                onClick={e => { e.stopPropagation(); openEditPreset(d); }}
                aria-label={`Edit ${d.name}`}
              >✎</button>
            </div>
          );
        })}
      </div>

      {/* Custom dhikr section */}
      <div className="custom-section">
        {customList.length > 0 && (
          <div className="dhikr-grid">
            {customList.map(d => (
              <div key={d.id} className="card-wrap">
                <button
                  className="dhikr-card dhikr-card--gold"
                  style={{ background: d.color || '#1A3A2A' }}
                  onClick={() => startCustom(d)}
                >
                  {d.arabic && <span className="card-arabic arabic">{d.arabic}</span>}
                  <span className="card-name">{d.name}</span>
                  <span className="card-meta">{d.target} &times; {d.rounds}</span>
                </button>
                <span className="card-color-dot" style={{ background: d.color || '#1A3A2A' }} />
                <button
                  className="custom-del"
                  onClick={() => handleDelete(d.id)}
                  aria-label={`Delete ${d.name}`}
                >×</button>
              </div>
            ))}
          </div>
        )}
        <button className="add-custom-btn" onClick={openAdd}>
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

      {/* Unified modal: add custom or edit preset */}
      {modalMode && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">
                {isEditPreset ? `Edit ${editingDhikr?.name}` : 'New Custom Tasbeeh'}
              </span>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form
              className="modal-form"
              onSubmit={isEditPreset ? handlePresetSave : handleAddSubmit}
            >
              {isEditPreset ? (
                <>
                  <label className="form-label">
                    Tasbeeh name
                    <div className="form-locked">
                      <span className="form-locked-text">{form.name}</span>
                      <span className="form-locked-icon">🔒</span>
                    </div>
                  </label>
                  {form.arabic && (
                    <label className="form-label">
                      Arabic text
                      <div className="form-locked">
                        <span className="form-locked-text arabic" dir="rtl">{form.arabic}</span>
                        <span className="form-locked-icon">🔒</span>
                      </div>
                    </label>
                  )}
                </>
              ) : (
                <>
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
                </>
              )}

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

              <label className="form-label">
                Color
                <div className="color-picker">
                  {COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch${form.color === c ? ' color-swatch--active' : ''}`}
                      style={{ background: c }}
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                      aria-label={c}
                    />
                  ))}
                </div>
              </label>

              <div className="form-actions">
                {isEditPreset && (
                  <button type="button" className="form-reset" onClick={handlePresetReset}>
                    Reset to default
                  </button>
                )}
                <button type="submit" className="form-submit">
                  {isEditPreset ? 'Save Changes' : 'Save & Start'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
