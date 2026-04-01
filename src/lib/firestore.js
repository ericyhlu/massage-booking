import {
  collection, doc, addDoc, setDoc, getDoc, getDocs,
  updateDoc, deleteDoc, query, where, orderBy,
  runTransaction, serverTimestamp, Timestamp
} from 'firebase/firestore'
import { db } from './firebase'

// ─── Collections ──────────────────────────────────────────────────────────────
const slotsRef = () => collection(db, 'slots')
const bookingsRef = () => collection(db, 'bookings')
const usersRef = () => collection(db, 'users')

// ─── User ─────────────────────────────────────────────────────────────────────
export async function upsertUser({ uid, email, displayName, photoURL }) {
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      uid, email, displayName, photoURL,
      createdAt: serverTimestamp(),
    })
  }
  return snap.data() || { uid, email, displayName, photoURL }
}

export async function updateUserName(uid, displayName) {
  await updateDoc(doc(db, 'users', uid), { displayName })
}

// ─── Slots ────────────────────────────────────────────────────────────────────
/** 取得某月所有時段 */
export async function getSlotsByMonth(year, month) {
  const start = new Date(year, month - 1, 1)
  const end   = new Date(year, month, 0, 23, 59, 59)
  const q = query(
    slotsRef(),
    where('datetime', '>=', Timestamp.fromDate(start)),
    where('datetime', '<=', Timestamp.fromDate(end)),
    orderBy('datetime')
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/** 管理員建立時段 */
export async function createSlot({ datetime, capacity = 1, therapist = '' }) {
  return addDoc(slotsRef(), {
    datetime: Timestamp.fromDate(new Date(datetime)),
    capacity,
    booked: 0,
    therapist,
    createdAt: serverTimestamp(),
  })
}

/** 管理員刪除時段 */
export async function deleteSlot(slotId) {
  // 同時刪除所有預約（前端顯示警告即可）
  await deleteDoc(doc(db, 'slots', slotId))
}

// ─── Bookings ─────────────────────────────────────────────────────────────────
/** 取得用戶自己的預約 */
export async function getUserBookings(uid) {
  const q = query(
    bookingsRef(),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/** 取得某時段的所有預約（管理員用） */
export async function getSlotBookings(slotId) {
  const q = query(bookingsRef(), where('slotId', '==', slotId))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/** 取得所有預約（管理員用） */
export async function getAllBookings() {
  const q = query(bookingsRef(), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

/**
 * 預約時段（Transaction 保證不超額）
 * 回傳 bookingId
 */
export async function bookSlot({ uid, email, displayName, slotId, slotData }) {
  // 先確認用戶對此時段沒有重複預約
  const dupQ = query(bookingsRef(), where('uid', '==', uid), where('slotId', '==', slotId))
  const dupSnap = await getDocs(dupQ)
  if (!dupSnap.empty) throw new Error('您已預約此時段')

  const slotDocRef = doc(db, 'slots', slotId)
  let bookingId

  await runTransaction(db, async (tx) => {
    const slotSnap = await tx.get(slotDocRef)
    if (!slotSnap.exists()) throw new Error('時段不存在')

    const { booked, capacity } = slotSnap.data()
    if (booked >= capacity) throw new Error('此時段已額滿')

    const bookingRef = doc(collection(db, 'bookings'))
    bookingId = bookingRef.id

    tx.set(bookingRef, {
      uid, email, displayName, slotId,
      datetime: slotSnap.data().datetime,
      therapist: slotSnap.data().therapist || '',
      createdAt: serverTimestamp(),
    })
    tx.update(slotDocRef, { booked: booked + 1 })
  })

  return bookingId
}

/**
 * 取消預約
 */
export async function cancelBooking(bookingId, slotId) {
  const bookingRef = doc(db, 'bookings', bookingId)
  const slotDocRef = doc(db, 'slots', slotId)

  await runTransaction(db, async (tx) => {
    const slotSnap = await tx.get(slotDocRef)
    tx.delete(bookingRef)
    if (slotSnap.exists()) {
      const current = slotSnap.data().booked || 0
      tx.update(slotDocRef, { booked: Math.max(0, current - 1) })
    }
  })
}
