# 🌿 員工按摩預約系統

福委會員工福利管理平台，讓員工透過 Gmail 登入後自行預約按摩時段。

## ✨ 功能特色

| 功能 | 說明 |
|------|------|
| Gmail OAuth 登入 | 使用公司 Gmail 帳號一鍵登入，無需另設密碼 |
| 即時預約時段 | 行事曆介面查看並預約可用時段 |
| Email 通知 | 預約成功／取消時自動寄送確認信 |
| 管理員後台 | 建立時段、查看所有預約、搜尋員工 |
| 隱私保護 | 不儲存身份證字號、生日等敏感個資 |

---

## 🏗 技術架構

```
前端 (React + Vite)
  └─ GitHub Pages（免費靜態托管）

認證
  └─ Firebase Authentication + Google OAuth

資料庫
  └─ Firebase Firestore（即時 NoSQL）

Email 通知
  └─ EmailJS（純前端，免費方案 200封/月）
```

---

## 🚀 部署步驟

### 1. 建立 Firebase 專案

1. 前往 [Firebase Console](https://console.firebase.google.com/)
2. 建立新專案
3. 新增 Web App，複製設定值
4. 開啟 **Authentication** → Sign-in method → 啟用 **Google**
5. 在 Authentication → Settings → Authorized domains 加入：
   - `your-username.github.io`
6. 開啟 **Firestore Database** → 建立資料庫（Production mode）
7. 部署 Firestore 安全規則（見下方）

### 2. 部署 Firestore 安全規則

編輯 `firestore.rules`，將管理員 Email 替換為真實值：

```javascript
function isAdmin() {
  return request.auth != null
    && request.auth.token.email in [
      'admin@yourcompany.com',   // ← 改這裡
      'hr@yourcompany.com'       // ← 改這裡
    ];
}
```

在 Firebase Console → Firestore → Rules 貼上規則內容並發佈。

### 3. 設定 EmailJS（選填）

1. 前往 [EmailJS](https://www.emailjs.com/)（免費方案 200封/月）
2. 連結 Gmail Service
3. 建立兩個 Email 模板：

**預約確認信模板變數：**
```
{{to_name}} {{to_email}} {{date}} {{time}} {{therapist}}
```

**取消通知信模板變數：**
```
{{to_name}} {{to_email}} {{date}} {{time}}
```

### 4. 設定 GitHub Repository

```bash
git clone https://github.com/your-username/massage-booking.git
cd massage-booking
```

在 GitHub Repo → **Settings → Secrets and variables → Actions**，新增以下 Secrets：

| Secret 名稱 | 說明 |
|-------------|------|
| `VITE_FIREBASE_API_KEY` | Firebase API Key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth Domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage Bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Messaging Sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase App ID |
| `VITE_EMAILJS_SERVICE_ID` | EmailJS Service ID |
| `VITE_EMAILJS_BOOKING_TEMPLATE_ID` | EmailJS 預約模板 ID |
| `VITE_EMAILJS_CANCEL_TEMPLATE_ID` | EmailJS 取消模板 ID |
| `VITE_EMAILJS_PUBLIC_KEY` | EmailJS Public Key |
| `VITE_ADMIN_EMAILS` | 管理員 Email（逗號分隔）|

### 5. 啟用 GitHub Pages

GitHub Repo → **Settings → Pages**：
- Source 選 **GitHub Actions**

### 6. 修改 vite.config.js

```js
base: '/your-repo-name/',   // 改成你的 GitHub Repo 名稱
```

### 7. 修改 App.jsx

```jsx
<BrowserRouter basename="/your-repo-name">   // 改成你的 Repo 名稱
```

### 8. Push 並自動部署

```bash
git add .
git commit -m "init: deploy massage booking system"
git push origin main
```

Push 後 GitHub Actions 自動建置並部署至：
```
https://your-username.github.io/massage-booking/
```

---

## 📁 專案結構

```
massage-booking/
├── .github/workflows/deploy.yml    # 自動部署
├── src/
│   ├── lib/
│   │   ├── firebase.js             # Firebase 初始化
│   │   ├── firestore.js            # 資料存取層
│   │   └── email.js                # EmailJS 通知
│   ├── hooks/
│   │   └── useAuth.jsx             # 認證 Context
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Toast.jsx
│   │   └── ProfileModal.jsx
│   ├── pages/
│   │   ├── LoginPage.jsx           # 登入頁
│   │   ├── SchedulePage.jsx        # 預約頁（員工）
│   │   ├── MyBookingsPage.jsx      # 我的預約
│   │   └── AdminPage.jsx           # 管理後台
│   └── styles/                     # CSS 模組
├── firestore.rules                 # Firestore 安全規則
├── .env.example                    # 環境變數範本
└── .gitignore                      # 確保 .env 不被 commit
```

---

## 🔒 隱私與安全

- **不儲存**：身份證字號、生日、電話、住址
- **儲存項目**：Gmail 帳號、員工自填姓名、預約時段資訊
- **Firestore Rules**：員工只能存取自己的預約資料
- **環境變數**：所有密鑰透過 GitHub Secrets 注入，不進入原始碼

---

## 🛠 本機開發

```bash
# 複製環境變數範本
cp .env.example .env
# 填入你的 Firebase / EmailJS 設定值

# 安裝依賴
npm install

# 啟動開發伺服器
npm run dev
```

---

## 📮 EmailJS 模板範例

**預約確認信：**
```
親愛的 {{to_name}} 您好，

您已成功預約按摩服務，預約詳情如下：

📅 日期：{{date}}
⏰ 時間：{{time}}
🙌 按摩師：{{therapist}}

如需取消，請至系統「我的預約」頁面操作。

福委會 敬上
```

**取消通知信：**
```
親愛的 {{to_name}} 您好，

您的按摩預約已成功取消：

📅 日期：{{date}}
⏰ 時間：{{time}}

如有需要，歡迎重新預約。

福委會 敬上
```
