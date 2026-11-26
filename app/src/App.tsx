import { Routes, Route } from 'react-router'
import Home from './pages/Home'
import SubmissionScreen from './pages/SubmissionScreen'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/submit" element={<SubmissionScreen />} />
    </Routes>
  )
}
