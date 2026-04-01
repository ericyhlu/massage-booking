import { useState, useEffect } from 'react'
import { format, isPast } from 'date-fns'
import { zhTW } from 'date-fns/locale'
import { getUserBookings, cancelBooking } from '../lib/firestore'
import { sendCancellationNotice } from '../lib/email'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import '../styles/mybookings.css'

export default function MyBookingsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const fetch = async () => {
    setLoading(true)
    try {
      const data = await getUserBookings(user.uid)
      setBookings(data)
    } catch {
      toast('載入預約失敗', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetch() }, [])

  const handleCancel = async () => {
    const b = cancelTarget
    setCancelTarget(null)
    setCancelling(true)
    try {
      await cancelBooking(b.id, b.slotId)
      const dt = b.datetime.toDate()
      await sendCancellationNotice({
        toEmail: user.email,
        toName: user.displayName,
        date: format(dt, 'yyyy年M月d日', { locale: zhTW }),
        time: format(dt, 'HH:mm'),
      })
      toast('預約已取消，通知信已寄出', 'info')
      await fetch()
    } catch (err) {
      toast(err.message || '取消失敗', 'error')
    } finally {
      setCancelling(false)
    }
  }

  const upcoming = bookings.filter(b => !isPast(b.datetime.toDate()))
  const past     = bookings.filter(b =>  isPast(b.datetime.toDate()))

  if (loading) return (
    <div className="page">
      <div className="loading-center"><div className="spinner" /></div>
    </div>
  )

  return (
    <div className="page">
      <div className="container mybookings-layout">
        <div className="page-header">
          <h1>我的預約</h1>
          <p>查看並管理您的按摩預約紀錄</p>
        </div>

        {/* Upcoming */}
        <section className="booking-section">
          <h3 className="section-title">即將到來 <span className="count-badge">{upcoming.length}</span></h3>
          {upcoming.length === 0 ? (
            <div className="card empty-state">
              <p>目前沒有即將到來的預約</p>
              <a href="/schedule" className="btn btn-primary" style={{width:'fit-content',marginTop:12}}>
                立即預約
              </a>
            </div>
          ) : (
            <div className="bookings-grid">
              {upcoming.map(b => (
                <BookingCard
                  key={b.id}
                  booking={b}
                  onCancel={() => setCancelTarget(b)}
                  cancelling={cancelling}
                />
              ))}
            </div>
          )}
        </section>

        {/* Past */}
        {past.length > 0 && (
          <section className="booking-section">
            <h3 className="section-title muted">歷史紀錄 <span className="count-badge">{past.length}</span></h3>
            <div className="bookings-grid past-grid">
              {past.map(b => (
                <BookingCard key={b.id} booking={b} past />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Cancel Confirm */}
      {cancelTarget && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setCancelTarget(null)}>
          <div className="modal">
            <h2 className="modal-title">確認取消預約</h2>
            <div className="confirm-info" style={{marginBottom:16}}>
              <div>
                <span>日期</span>
                <strong>{format(cancelTarget.datetime.toDate(), 'yyyy年M月d日', { locale: zhTW })}</strong>
              </div>
              <div>
                <span>時間</span>
                <strong>{format(cancelTarget.datetime.toDate(), 'HH:mm')}</strong>
              </div>
            </div>
            <p style={{fontSize:'0.85rem',color:'var(--ink-muted)',marginBottom:24}}>
              取消後無法恢復，將寄送取消通知至您的信箱。
            </p>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setCancelTarget(null)}>返回</button>
              <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
                {cancelling ? '取消中...' : '確認取消'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function BookingCard({ booking, onCancel, past, cancelling }) {
  const dt = booking.datetime.toDate()
  return (
    <div className={`booking-card card ${past ? 'past' : ''}`}>
      <div className="booking-date">
        <span className="booking-month">{format(dt, 'M月', { locale: zhTW })}</span>
        <span className="booking-day">{format(dt, 'd')}</span>
        <span className="booking-weekday">{format(dt, 'EEEE', { locale: zhTW })}</span>
      </div>
      <div className="booking-divider" />
      <div className="booking-detail">
        <div className="booking-time">{format(dt, 'HH:mm')}</div>
        {booking.therapist && (
          <div className="booking-therapist">🙌 {booking.therapist}</div>
        )}
        <div className="booking-name">{booking.displayName}</div>
      </div>
      {!past && (
        <button
          className="btn btn-danger btn-sm booking-cancel"
          onClick={onCancel}
          disabled={cancelling}
        >
          取消預約
        </button>
      )}
      {past && <span className="badge badge-muted">已完成</span>}
    </div>
  )
}
