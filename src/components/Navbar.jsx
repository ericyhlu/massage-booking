import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import '../styles/navbar.css'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">🌿</span>
          <span className="brand-text">員工按摩預約</span>
        </Link>

        <div className="navbar-right">
          {user ? (
            <>
              <Link to="/schedule" className="nav-link">預約時段</Link>
              <Link to="/my-bookings" className="nav-link">我的預約</Link>
              {user.isAdmin && (
                <Link to="/admin" className="nav-link nav-link-admin">管理後台</Link>
              )}
              <div className="nav-user">
                {user.photoURL && (
                  <img src={user.photoURL} alt="" className="nav-avatar" referrerPolicy="no-referrer" />
                )}
                <span className="nav-name">{user.displayName || user.email}</span>
                <button onClick={handleLogout} className="btn btn-outline btn-sm">登出</button>
              </div>
            </>
          ) : (
            <Link to="/" className="btn btn-primary btn-sm">登入</Link>
          )}
        </div>
      </div>
    </nav>
  )
}
