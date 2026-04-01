import { useState, useEffect, useCallback } from 'react'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isBefore, startOfDay } from 'date-fns'
import { zhTW } from 'date-fns/locale'
import { getSlotsByMonth, bookSlot } from '../lib/firestore'
import { sendBookingConfirmation } from '../lib/email'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import ProfileModal from '../components/ProfileModal'
import '../styles/schedule.css'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export default function SchedulePage() {
  const { user } = useAuth()
  const toast = useToast()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [slots, setSlots] = useState([])
  const [selectedDay, setSelectedDay] = useState(null)
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState(false)
  const [showProfile, setShowProfile] = useState(!user?.displayName)
  const [confirmSlot, setConfirmSlot] = useState(null)

  const fetchSlots = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getSlotsByMonth(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1
      )
      setSlots(data)
    } catch {
      toast('載入時段失敗', 'error')
    } finally {
      setLoading(false)
    }
  }, [currentMonth])

  useEffect(() => { fetchSlots() }, [fetchSlots])
  useEffect(() => { if (!user?.displayName) setShowProfile(true) }, [user])

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  })

  const getSlotsForDay = (day) =>
    slots.filter(s => isSameDay(s.datetime.toDate(), day))

  const getDayStatus = (day) => {
    const daySlots = getSlotsForDay(day)
    if (!daySlots.length) return 'empty'
    const hasAvailable = daySlots.some(s => s.booked < s.capacity)
    return hasAvailable ? 'available' : 'full'
  }

  const selectedSlots = selectedDay ? getSlotsForDay(selectedDay) : []
  const today = startOfDay(new Date())

  const handleBook = async (slot) => {
    if (!user?.displayName) { setShowProfile(true); return }
    setConfirmSlot(slot)
  }

  const confirmBook = async () => {
    const slot = confirmSlot
    setConfirmSlot(null)
    setBooking(true)
    try {
      await bookSlot({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        slotId: slot.id,
        slotData: slot,
      })
      const dt = slot.datetime.toDate()
      await sendBookingConfirmation({
        toEmail: user.email,
        toName: user.displayName,
        date: format(dt, 'yyyy年M月d日', { locale: zhTW }),
        time: format(dt, 'HH:mm'),
        therapist: slot.therapist,
      })
      toast('預約成功！確認信已寄出 🎉', 'success')
      await fetchSlots()
    } catch (err) {
      toast(err.message || '預約失敗，請再試一次', 'error')
    } finally {
      setBooking(false)
    }
  }

  return (
    <div className="page">
      <div className="container schedule-layout">
        {/* Calendar Panel */}
        <div className="calendar-panel card">
          <div className="cal-header">
            <button className="cal-nav" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
              ‹
            </button>
            <span className="cal-month">
              {format(currentMonth, 'yyyy年 M月', { locale: zhTW })}
            </span>
            <button className="cal-nav" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
              ›
            </button>
          </div>

          <div className="cal-weekdays">
            {WEEKDAYS.map(d => <span key={d}>{d}</span>)}
          </div>

          {loading ? (
            <div className="loading-center" style={{ minHeight: 200 }}>
              <div className="spinner" />
            </div>
          ) : (
            <div className="cal-grid">
              {/* Empty cells before first day */}
              {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} className="cal-cell empty" />
              ))}
              {daysInMonth.map(day => {
                const status = getDayStatus(day)
                const isPast = isBefore(day, today)
                const isSelected = selectedDay && isSameDay(day, selectedDay)
                return (
                  <button
                    key={day.toISOString()}
                    className={`cal-cell ${status} ${isSelected ? 'selected' : ''} ${isPast ? 'past' : ''}`}
                    onClick={() => !isPast && setSelectedDay(day)}
                    disabled={isPast || status === 'empty'}
                  >
                    <span className="cal-num">{format(day, 'd')}</span>
                    {status !== 'empty' && !isPast && (
                      <span className="cal-dot" />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <div className="cal-legend">
            <span><span className="legend-dot available" />可預約</span>
            <span><span className="legend-dot full" />已額滿</span>
            <span><span className="legend-dot empty" />無時段</span>
          </div>
        </div>

        {/* Slots Panel */}
        <div className="slots-panel">
          {!selectedDay ? (
            <div className="slots-empty-hint card">
              <div className="hint-icon">📅</div>
              <p>請從左側行事曆選擇日期，<br />即可查看可預約時段</p>
            </div>
          ) : (
            <>
              <div className="slots-day-header">
                <h2>{format(selectedDay, 'M月d日 EEEE', { locale: zhTW })}</h2>
                <span className="slots-count">{selectedSlots.length} 個時段</span>
              </div>

              {selectedSlots.length === 0 ? (
                <div className="card slots-no-slots">
                  <p>此日暫無按摩時段</p>
                </div>
              ) : (
                <div className="slots-list">
                  {selectedSlots.map(slot => {
                    const dt = slot.datetime.toDate()
                    const isFull = slot.booked >= slot.capacity
                    const remaining = slot.capacity - slot.booked
                    return (
                      <div key={slot.id} className={`slot-card card ${isFull ? 'full' : ''}`}>
                        <div className="slot-time">
                          {format(dt, 'HH:mm')}
                        </div>
                        <div className="slot-info">
                          {slot.therapist && (
                            <div className="slot-therapist">🙌 {slot.therapist}</div>
                          )}
                          <div className="slot-capacity">
                            {isFull
                              ? <span className="badge badge-full">額滿</span>
                              : <span className="badge badge-available">剩餘 {remaining} 名</span>
                            }
                          </div>
                        </div>
                        <button
                          className="btn btn-primary"
                          disabled={isFull || booking}
                          onClick={() => handleBook(slot)}
                        >
                          {isFull ? '額滿' : '立即預約'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Confirm Modal */}
      {confirmSlot && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setConfirmSlot(null)}>
          <div className="modal">
            <h2 className="modal-title">確認預約</h2>
            <div className="confirm-info">
              <div><span>日期</span><strong>{format(confirmSlot.datetime.toDate(), 'yyyy年M月d日', { locale: zhTW })}</strong></div>
              <div><span>時間</span><strong>{format(confirmSlot.datetime.toDate(), 'HH:mm')}</strong></div>
              {confirmSlot.therapist && <div><span>按摩師</span><strong>{confirmSlot.therapist}</strong></div>}
              <div><span>姓名</span><strong>{user?.displayName}</strong></div>
            </div>
            <p className="confirm-note">確認後將寄送確認信至 {user?.email}</p>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setConfirmSlot(null)}>取消</button>
              <button className="btn btn-primary" onClick={confirmBook} disabled={booking}>
                {booking ? '預約中...' : '確認預約'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showProfile && (
        <ProfileModal onClose={() => setShowProfile(false)} />
      )}
    </div>
  )
}
