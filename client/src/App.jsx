import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import GuestRoute from './components/GuestRoute.jsx'
import LandingEntry from './components/LandingEntry.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import ChatListPage from './pages/ChatListPage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import ProjectDetailsPage from './pages/ProjectDetailsPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import UserProfilePage from './pages/UserProfilePage.jsx'
import VerifyEmailPage from './pages/VerifyEmailPage.jsx'
import './App.css'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingEntry />} />

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registar" element={<RegisterPage />} />
        <Route path="/recuperar-palavra-passe" element={<ForgotPasswordPage />} />
      </Route>

      {/* fora do GuestRoute: os links do email têm de funcionar mesmo com sessão iniciada */}
      <Route path="/redefinir-palavra-passe" element={<ResetPasswordPage />} />
      <Route path="/verificar-email" element={<VerifyEmailPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/app" element={<HomePage />} />
          <Route path="/app/projetos" element={<ProjectsPage />} />
          <Route path="/app/projetos/:projectId" element={<ProjectDetailsPage />} />
          <Route path="/app/perfil" element={<ProfilePage />} />
          <Route path="/app/utilizadores/:userId" element={<UserProfilePage />} />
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
