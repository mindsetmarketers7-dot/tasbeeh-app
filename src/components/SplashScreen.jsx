import { useEffect } from 'react';
import './SplashScreen.css';

export default function SplashScreen({ onDone }) {
  useEffect(() => {
    sessionStorage.setItem('tasbeeh_splash_shown', '1');
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="splash">
      <div className="splash-center">
        <div className="splash-ring-wrap">
          <svg className="splash-svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <circle className="splash-ring" cx="100" cy="100" r="88" />
          </svg>
          <div className="splash-letter arabic">ت</div>
        </div>
        <div className="splash-word arabic">تسبیح</div>
        <div className="splash-eng">Tasbeeh</div>
      </div>
    </div>
  );
}
