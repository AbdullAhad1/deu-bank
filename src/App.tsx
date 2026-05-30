import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import Dashboard from './pages/Dashboard'
import LoadingScreen from './components/LoadingScreen'
import { getCurrentUser, clearCurrentSession, UserProfile, depositMoney } from './utils/database'
import { getStoredTheme, setStoredTheme, applyTheme, Theme } from './utils/theme'
import { startActivityMonitor } from './utils/sessionManager'
import { recordLogin } from './utils/loginHistory'
import { applyDailyInterest } from './utils/interest'

function App() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [showLoadingScreen, setShowLoadingScreen] = useState(true)
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    // Initialize theme
    const savedTheme = getStoredTheme()
    setTheme(savedTheme)
    applyTheme(savedTheme)

    // Check if user is already logged in from session
    const currentUser = getCurrentUser()
    if (currentUser) {
      setUser(currentUser)
      // Apply daily interest on savings
      const interestResults = applyDailyInterest(currentUser.id, currentUser.accounts)
      interestResults.forEach(({ accountId, interest }) => {
        depositMoney(currentUser.id, accountId, interest, `Daily Interest (4.5% APR)`)
      })
    }
    setLoading(false)

    // Hide loading screen after animation
    setTimeout(() => setShowLoadingScreen(false), 2500)
  }, [])

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme)
    setStoredTheme(newTheme)
    applyTheme(newTheme)
  }

  const handleLogin = (loggedInUser: UserProfile) => {
    setUser(loggedInUser)
    recordLogin(loggedInUser.id, 'success')
    // Apply daily interest on login
    const interestResults = applyDailyInterest(loggedInUser.id, loggedInUser.accounts)
    interestResults.forEach(({ accountId, interest }) => {
      depositMoney(loggedInUser.id, accountId, interest, `Daily Interest (4.5% APR)`)
    })
  }

  const handleLogout = () => {
    clearCurrentSession()
    setUser(null)
  }

  // Session timeout - auto logout on inactivity
  useEffect(() => {
    if (!user) return
    const cleanup = startActivityMonitor(user.id, () => {
      handleLogout()
    })
    return cleanup
  }, [user])

  // Refresh user data from storage (after transactions etc)
  const refreshUser = () => {
    const updated = getCurrentUser()
    if (updated) setUser(updated)
  }

  if (loading) {
    return <LoadingScreen />
  }

  return (
    <>
    {showLoadingScreen && <LoadingScreen />}
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onLogin={handleLogin} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <RegisterPage onRegister={handleLogin} />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            user ? (
              <Dashboard
                user={user}
                onLogout={handleLogout}
                refreshUser={refreshUser}
                theme={theme}
                onThemeChange={handleThemeChange}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
      </Routes>
    </Router>
    </>
  )
}

export default App
