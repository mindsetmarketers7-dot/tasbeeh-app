import { Routes, Route } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import Home from './pages/Home'
import Counter from './pages/Counter'
import History from './pages/History'
import './App.css'

function App() {
  return (
    <div className="app">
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
