import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import '../styles/login.css'

export default function LoginPage() {
  const { user, login, loading } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    if (user) navigate('/schedule')
  }, [user, navigate])

  const handleLogin = async () => {
    try {
      await login()
    } catch (err) {
      toast('登入失敗，請再試一次', 'error')
    }
  }

  if (loading) {
    return (
      <div className="login-page">
        <div className="loading-center"><div className="spinner" /></div>
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-bg-deco" aria-hidden />

      <div className="login-hero">
        <div className="login-badge">🌿 福委會員工福利</div>
        <h1 className="login-title">
          按摩預約<br />
          <em>輕鬆幾步，放鬆身心</em>
        </h1>
        <p className="login-desc">
          使用公司 Gmail 帳號登入，即可線上預約按摩時段。<br />
          系統不儲存任何個人敏感資訊。
        </p>

        <button className="login-btn" onClick={handleLogin}>
          <GoogleIcon />
          使用 Gmail 登入
        </button>

        <ul className="login-features">
          <li>
            <span className="feature-dot" />
            <div>
              <strong>線上預約</strong>
              <span>隨時查看可預約時段並完成預約</span>
            </div>
          </li>
          <li>
            <span className="feature-dot" />
            <div>
              <strong>Email 通知</strong>
              <span>預約成功與取消皆自動寄送確認信</span>
            </div>
          </li>
          <li>
            <span className="feature-dot" />
            <div>
              <strong>隱私安全</strong>
              <span>僅儲存姓名與預約資訊，無敏感個資</span>
            </div>
          </li>
        </ul>
      </div>

      <div className="login-visual" aria-hidden>
        <div className="visual-card">
          <div className="visual-header">
            <span className="visual-dot green" />
            <span className="visual-dot yellow" />
            <span className="visual-dot red" />
            <span className="visual-title">按摩預約系統</span>
          </div>
          <div className="visual-body">
            <div className="visual-slot available">
              <span>週二 10:00</span>
              <span className="slot-tag">可預約</span>
            </div>
            <div className="visual-slot booked">
              <span>週二 11:00</span>
              <span className="slot-tag">已預約</span>
            </div>
            <div className="visual-slot available">
              <span>週三 14:00</span>
              <span className="slot-tag">可預約</span>
            </div>
            <div className="visual-slot full">
              <span>週三 15:00</span>
              <span className="slot-tag">額滿</span>
            </div>
            <div className="visual-slot available">
              <span>週四 10:00</span>
              <span className="slot-tag">可預約</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/>
      <path d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  )
}
