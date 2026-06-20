import { useNavigate } from 'react-router-dom';
import { DHIKR } from '../data/dhikr';
import { toHijri, toArabicNumerals } from '../utils/hijri';
import './Home.css';

const HIJRI = toHijri(new Date());

export default function Home() {
  const navigate = useNavigate();

  return (
    <main className="page home-page">
      <div className="hijri-date">
        <div className="hijri-ar arabic">
          {toArabicNumerals(HIJRI.day)} {HIJRI.monthAr} {toArabicNumerals(HIJRI.year)}
        </div>
        <div className="hijri-en">
          {HIJRI.day} {HIJRI.monthEn} {HIJRI.year} AH
        </div>
      </div>

      <div className="dhikr-grid">
        {DHIKR.map((d, i) => (
          <button
            key={d.id}
            className={`dhikr-card dhikr-card--${d.variant}`}
            onClick={() => navigate(`/counter?dhikr=${i}`)}
          >
            <span className="card-arabic arabic">{d.arabic}</span>
            <span className="card-name">{d.name}</span>
            <span className="card-meta">
              {d.target} &times; {d.rounds}
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}
