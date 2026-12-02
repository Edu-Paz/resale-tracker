import { useCallback, useEffect, useState } from 'react'
import SiteHeader from './components/SiteHeader'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import UserPage from './pages/UserPage'
import { getRoute, routes } from './routes/appRoutes'
import { clearToken, getToken, saveToken } from './services/session'
import { setUnauthorizedHandler } from './services/api'
import { useWakeUp } from './hooks/useWakeUp'
import './index.css'

function App() {
  const [route, setRoute] = useState(getRoute)
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getToken()))
  const [sessionExpired, setSessionExpired] = useState(false)

  // Mantém o backend free do Render acordado (só em produção).
  useWakeUp()

  useEffect(() => {
    const handlePopState = () => setRoute(getRoute())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => setUnauthorizedHandler(() => {
    setIsAuthenticated(false)
    setSessionExpired(true)
    window.history.replaceState({}, '', routes.login)
    setRoute('login')
  }), [])

  const navigate = useCallback((path) => {
    window.history.pushState({}, '', path)
    setRoute(getRoute())
  }, [])

  const handleAuthSuccess = (token) => {
    saveToken(token)
    setIsAuthenticated(true)
    setSessionExpired(false)
    navigate(routes.user)
  }

  const handleLogout = useCallback(() => {
    clearToken()
    setIsAuthenticated(false)
    navigate(routes.home)
  }, [navigate])

  return (
    <>
      <SiteHeader
        homePath={routes.home}
        onNavigate={navigate}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />
      {route === 'login' && <AuthPage type="login" sessionExpired={sessionExpired} onNavigate={navigate} onAuthSuccess={(token) => {
        handleAuthSuccess(token)
      }} />}
      {route === 'register' && <AuthPage type="register" onNavigate={navigate} />}
      {route === 'home' && (isAuthenticated
        ? <UserPage onNavigate={navigate} onLogout={handleLogout} />
        : <HomePage onNavigate={navigate} />)}
      {route === 'user' && <UserPage onNavigate={navigate} onLogout={handleLogout} />}
      {route === 'items' && <UserPage onNavigate={navigate} onLogout={handleLogout} initialTab="items" />}
      {route === 'categories' && <UserPage onNavigate={navigate} onLogout={handleLogout} initialTab="categories" />}
      {route === 'new-item' && <UserPage onNavigate={navigate} onLogout={handleLogout} initialTab="item" />}
    </>
  )
}

export default App
