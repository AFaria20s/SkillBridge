import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import GuestRoute from './components/GuestRoute.jsx'
import LandingEntry from './components/LandingEntry.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingEntry />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registar" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/app" element={<HomePage />} />
          <Route path="/app/projetos" element={<ProjectsPage />} />
          <Route path="/app/perfil" element={<PlaceholderPage title="Perfil" description="A área de perfil, com competências e disponibilidade, está a ser preparada." />} />
          <Route path="/app/equipas" element={<PlaceholderPage title="Equipas" description="Aqui vais encontrar as equipas dos teus projetos e os convites a receber." />} />
          <Route path="/app/chat" element={<PlaceholderPage title="Chat" description="O chat com a tua equipa chega em breve." />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
