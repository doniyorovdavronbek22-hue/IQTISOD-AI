# IqtisodAI — CSV/Excel tahlil

Statik frontend + Node.js backend. Backend faylni qabul qiladi, CSV/XLSX/XLS ni o'qiydi, statistikani hisoblaydi (sum, mean, median, min, max, std), trend va 6-davrli oddiy bashorat chiqaradi. Frontend natijani jadval va Chart.js grafikda ko'rsatadi.

## Folder

```
iqtisod-ai/
├── index.html
├── styles.css
├── script.js
└── server/
    ├── package.json
    └── server.js
```

## Windows da ishga tushirish

1. **Node.js o'rnating** (https://nodejs.org, LTS).
2. Arxivni oching.
3. **Command Prompt** oching va kerakli papkaga o'ting:
   ```
   cd C:\path\to\iqtisod-ai\server
   ```
4. Bog'liqliklarni o'rnating:
   ```
   npm install
   ```
5. Serverni ishga tushiring:
   ```
   npm start
   ```
   Konsolda: `IqtisodAI backend → http://localhost:5000`
6. Brauzerda oching: **http://localhost:5000**
   (server frontendni ham, `/api/analyze` API ni ham bitta portda beradi).

## Foydalanish

- `.csv`, `.xlsx` yoki `.xls` faylni drag-and-drop qiling yoki tanlang.
- Maks. **10 MB**.
- Faylda kamida bitta sonli ustun bo'lishi kerak. Vaqt ustuni bo'lsa (sana yoki davr) — avtomatik aniqlanadi va trend chiziladi.

## API

`POST /api/analyze` — `multipart/form-data`, maydon nomi `file`.

Javob (qisqacha):
```json
{
  "meta": { "fileName":"...", "rowCount":120, "columns":[...], "timeColumn":"date", "numericColumns":["sales"] },
  "analysis": { "sales": { "stats":{...}, "trend":{...} } },
  "chart":   { "column":"sales", "labels":[...], "values":[...] },
  "preview": [ {...}, ... ]
}
```

## Texnologiyalar

- Backend: Express, Multer, **xlsx** (Excel), **PapaParse** (CSV)
- Frontend: vanilla JS + **Chart.js** (CDN)

## Xato hollari

- 400 — fayl yuklanmadi / sonli ustun yo'q
- 413 — fayl 10 MB dan katta
- 500 — parse xatosi (noto'g'ri format)
# IQTISOD-AI
