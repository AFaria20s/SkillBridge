import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import GuestRoute from './components/GuestRoute.jsx'
import LandingEntry from './components/LandingEntry.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import ChatListPage from './pages/ChatListPage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import ProjectDetailsPage from './pages/ProjectDetailsPage.jsx'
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
          <Route path="/app/projetos/:projectId" element={<ProjectDetailsPage />} />
          <Route path="/app/perfil" element={<PlaceholderPage title="Perfil" description="A área de perfil, com competências e disponibilidade, está a ser preparada." />} />
          <Route path="/app/chat" element={<ChatListPage />} />
          <Route path="/app/chat/:projectId" element={<ChatPage />} />
          <Route path="/app/notificacoes" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
