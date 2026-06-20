import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import SplashScreen from './components/SplashScreen'
import Home from './pages/Home'
import Counter from './pages/Counter'
import History from './pages/History'
import './App.css'

function App() {
  const [splashDone, setSplashDone] = useState(
    () => !!sessionStorage.getItem('tasbeeh_splash_shown')
  )

  return (
    <div className="app">
      {!splashDone && <SplashScreen onDone={() => setSplashDone(true)} />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/counter" element={<Counter />} />
        <Route path="/history" element={<History />} />
      </Routes>
      <BottomNav />
    </div>
  )
}

export default App
