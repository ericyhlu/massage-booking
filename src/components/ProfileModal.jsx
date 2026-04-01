import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { updateUserName } from '../lib/firestore'
import { useToast } from '../components/Toast'
import '../styles/profile.css'

export default function ProfileModal({ onClose }) {
  const { user, setDisplayName } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(user?.displayName || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) { toast('請輸入姓名', 'error'); return }
    if (trimmed.length > 20) { toast('姓名不得超過 20 字', 'error'); return }
    setSaving(true)
    try {
      await updateUserName(user.uid, trimmed)
      setDisplayName(trimmed)
      toast('姓名已更新', 'success')
      onClose?.()
    } catch {
      toast('儲存失敗，請再試一次', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal profile-modal">
        <h2 className="modal-title">設定顯示姓名</h2>
        <p className="modal-desc">
          此姓名將顯示於預約紀錄中，供管理員識別。<br />
          系統不會儲存其他個人資訊。
        </p>
        <form onSubmit={handleSave} className="profile-form">
          <div className="form-group">
            <label>姓名</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="請輸入您的姓名"
              maxLength={20}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>Gmail</label>
            <input value={user?.email || ''} disabled />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>取消</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '儲存中...' : '儲存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
