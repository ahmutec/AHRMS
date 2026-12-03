# AHRMS - አወሊያ የሰው ኃይል አስተዳደር ሲስተም
## ማስተካከያ
1. አዲስ Google Sheet → Extensions → Apps Script → `Code.gs` ይለጥፉ → `setup()` Run (ፈቃድ ይስጡ)።
2. Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone) → URL ይቅዱ።
3. `script.js` ውስጥ `API` ላይ URL ይለጥፉ።
4. `index.html, style.css, script.js` (እና አማራጭ `logo.png`) GitHub repo ላይ ጫኑ → Settings → Pages።
5. መጀመሪያ መግቢያ: admin / admin123 → ወዲያው በ`Users` ሺት ይቀይሩ። ተጠቃሚ ለመጨመር `addUser('ስም','ይለፍቃል','HR','')` ይጠቀሙ።
ሚናዎች: HR_MANAGER, HR, FINANCE, BRANCH። ተጠቃሚዎች በ"ተጠቃሚዎችና ታሪክ" ገጽ (HR_MANAGER ብቻ) ይተዳደራሉ። ቅርንጫፎቹን በSettings ይሙሉ።
