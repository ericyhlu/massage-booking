import emailjs from '@emailjs/browser'

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID
const BOOKING_TEMPLATE = import.meta.env.VITE_EMAILJS_BOOKING_TEMPLATE_ID
const CANCEL_TEMPLATE = import.meta.env.VITE_EMAILJS_CANCEL_TEMPLATE_ID
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY

// 初始化 EmailJS
emailjs.init(PUBLIC_KEY)

/**
 * 發送預約確認信
 * EmailJS 模板需要的變數：
 *   {{to_email}}  {{to_name}}  {{date}}  {{time}}  {{therapist}}
 */
export async function sendBookingConfirmation({ toEmail, toName, date, time, therapist }) {
  if (!SERVICE_ID || !BOOKING_TEMPLATE) {
    console.warn('EmailJS 未設定，跳過寄信')
    return
  }
  try {
    await emailjs.send(SERVICE_ID, BOOKING_TEMPLATE, {
      to_email: toEmail,
      to_name: toName,
      date,
      time,
      therapist: therapist || '按摩師',
      reply_to: 'no-reply@welfare.internal',
    })
  } catch (err) {
    // Email 失敗不應中斷預約流程
    console.error('寄信失敗：', err)
  }
}

/**
 * 發送取消通知信
 * EmailJS 模板需要的變數：
 *   {{to_email}}  {{to_name}}  {{date}}  {{time}}
 */
export async function sendCancellationNotice({ toEmail, toName, date, time }) {
  if (!SERVICE_ID || !CANCEL_TEMPLATE) {
    console.warn('EmailJS 未設定，跳過寄信')
    return
  }
  try {
    await emailjs.send(SERVICE_ID, CANCEL_TEMPLATE, {
      to_email: toEmail,
      to_name: toName,
      date,
      time,
    })
  } catch (err) {
    console.error('寄信失敗：', err)
  }
}
