import { useState, useEffect, useCallback } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import { zhTW } from 'date-fns/locale'
import { getSlotsByMonth, createSlot, deleteSlot, getAllBookings, getSlotBookings } from '../lib/firestore'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/Toast'
import '../styles/admin.css'

const TABS = ['時段管理', '預約總覽']

export default function AdminPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState(0)

  if (!user?.isAdmin) {
    return (
      <div className="page">
        <div className="container" style={{ paddingTop: 80, textAlign: 'center' }}>
          <h2>無權限</h2>
          <p style={{ color: 'var(--ink-muted)', marginTop: 12 }}>此頁面僅限管理員存取</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="container admin-layout">
        <div className="admin-header">
          <h1>管理後台</h1>
          <p>管理按摩時段與查看所有預約</p>
        </div>

        <div className="admin-tabs">
          {TABS.map((t, i) => (
            <button
              key={t}
              className={`tab-btn ${tab === i ? 'active' : ''}`}
              onClick={() => setTab(i)}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 0 && <SlotManager toast={toast} />}
        {tab === 1 && <BookingOverview toast={toast} />}
      </div>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────
   Slot Manager
────────────────────────────────────────────────────────────── */
function SlotManager({ toast }) {
  const [month, setMonth] = useState(new Date())
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // New slot form state
  const [form, setForm] = useState({ date: '', time: '10:00', capacity: 1, therapist: '' })
  const [creating, setCreating] = useState(false)

  const fetchSlots = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getSlotsByMonth(month.getFullYear(), month.getMonth() + 1)
      setSlots(data)
    } catch {
      toast('載入時段失敗', 'error')
    } finally {
      setLoading(false)
    }
  }, [month])

  useEffect(() => { fetchSlots() }, [fetchSlots])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.date || !form.time) { toast('請填寫日期與時間', 'error'); return }
    setCreating(true)
    try {
      const datetime = new Date(`${form.date}T${form.time}:00`)
      await createSlot({
        datetime,
        capacity: Number(form.capacity),
        therapist: form.therapist.trim(),
      })
      toast('時段建立成功', 'success')
      setShowForm(false)
      setForm({ date: '', time: '10:00', capacity: 1, therapist: '' })
      await fetchSlots()
    } catch {
      toast('建立失敗', 'error')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async () => {
    const slot = deleteTarget
    setDeleteTarget(null)
    setDeleting(true)
    try {
      await deleteSlot(slot.id)
      toast('時段已刪除', 'info')
      await fetchSlots()
    } catch {
      toast('刪除失敗', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="slot-manager">
      <div className="sm-toolbar">
        <div className="month-nav">
          <button className="cal-nav" onClick={() => setMonth(m => subMonths(m, 1))}>‹</button>
          <span className="cal-month">{format(month, 'yyyy年 M月', { locale: zhTW })}</span>
          <button className="cal-nav" onClick={() => setMonth(m => addMonths(m, 1))}>›</button>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(v => !v)}>
          {showForm ? '✕ 關閉' : '＋ 新增時段'}
        </button>
      </div>

      {showForm && (
        <div className="card create-form">
          <h3>新增按摩時段</h3>
          <form onSubmit={handleCreate} className="create-form-grid">
            <div className="form-group">
              <label>日期</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>時間</label>
              <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>名額上限</label>
              <input type="number" min="1" max="20" value={form.capacity}
                onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>按摩師名稱（選填）</label>
              <input type="text" placeholder="例：陳師傅" value={form.therapist}
                onChange={e => setForm(f => ({ ...f, therapist: e.target.value }))} maxLength={20} />
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>取消</button>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? '建立中...' : '建立時段'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading-center"><div className="spinner" /></div>
      ) : slots.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--ink-muted)' }}>
          本月尚無時段，請點選「新增時段」建立
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>日期</th>
                <th>時間</th>
                <th>按摩師</th>
                <th>預約狀況</th>
                <th>狀態</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {slots.map(slot => {
                const dt = slot.datetime.toDate()
                const isFull = slot.booked >= slot.capacity
                return (
                  <tr key={slot.id}>
                    <td>{format(dt, 'M/d (EEEE)', { locale: zhTW })}</td>
                    <td><strong>{format(dt, 'HH:mm')}</strong></td>
                    <td>{slot.therapist || <span style={{ color: 'var(--ink-muted)' }}>—</span>}</td>
                    <td>{slot.booked} / {slot.capacity} 人</td>
                    <td>
                      {isFull
                        ? <span className="badge badge-full">額滿</span>
                        : <span className="badge badge-available">可預約</span>}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(slot)}
                        disabled={deleting}
                      >
                        刪除
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="modal">
            <h2 className="modal-title">確認刪除時段</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginBottom: 24 }}>
              將刪除 <strong>{format(deleteTarget.datetime.toDate(), 'M月d日 HH:mm', { locale: zhTW })}</strong> 的時段。
              {deleteTarget.booked > 0 && (
                <span style={{ color: 'var(--danger)', display: 'block', marginTop: 8 }}>
                  ⚠️ 此時段已有 {deleteTarget.booked} 筆預約，刪除後請自行通知員工。
                </span>
              )}
            </p>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setDeleteTarget(null)}>取消</button>
              <button className="btn btn-danger" onClick={handleDelete}>確認刪除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────
   Booking Overview
────────────────────────────────────────────────────────────── */
function BookingOverview({ toast }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    getAllBookings()
      .then(setBookings)
      .catch(() => toast('載入預約失敗', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = bookings.filter(b =>
    b.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    b.email?.toLowerCase().includes(search.toLowerCase())
  )

  // Stats
  const total = bookings.length
  const upcoming = bookings.filter(b => b.datetime.toDate() > new Date()).length

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  return (
    <div>
      <div className="stats-row">
        <div className="stat-card card">
          <div className="stat-num">{total}</div>
          <div className="stat-label">總預約數</div>
        </div>
        <div className="stat-card card">
          <div className="stat-num" style={{ color: 'var(--sage)' }}>{upcoming}</div>
          <div className="stat-label">即將到來</div>
        </div>
        <div className="stat-card card">
          <div className="stat-num" style={{ color: 'var(--ink-muted)' }}>{total - upcoming}</div>
          <div className="stat-label">已完成</div>
        </div>
      </div>

      <div className="search-bar">
        <input
          placeholder="搜尋員工姓名或 Email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>員工姓名</th>
              <th>Email</th>
              <th>預約日期</th>
              <th>時間</th>
              <th>按摩師</th>
              <th>狀態</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '32px' }}>無資料</td></tr>
            ) : filtered.map(b => {
              const dt = b.datetime.toDate()
              const done = dt < new Date()
              return (
                <tr key={b.id}>
                  <td><strong>{b.displayName || '—'}</strong></td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{b.email}</td>
                  <td>{format(dt, 'yyyy/M/d (EEE)', { locale: zhTW })}</td>
                  <td><strong>{format(dt, 'HH:mm')}</strong></td>
                  <td>{b.therapist || '—'}</td>
                  <td>
                    {done
                      ? <span className="badge" style={{ background: 'var(--stone)', color: 'var(--ink-muted)' }}>已完成</span>
                      : <span className="badge badge-available">即將到來</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
