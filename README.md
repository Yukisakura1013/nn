# 拾光・活動

以 ASP.NET Core Web API、EF Core In-Memory Database 與 React 建置的活動管理展示專案。包含場地預約衝突查詢、議程管理、參與者 QR Code 報到、Live Q&A 審核，以及手機版賓客活動頁。

## 專案需求

- .NET 10 SDK
- Node.js 20.19+ 與 npm

## 在 GitHub Codespaces 啟動

開啟兩個終端機分別執行：

```bash
cd EventBackend
dotnet run --urls http://0.0.0.0:5000
```

```bash
cd event-frontend
npm run dev
```

前端預設在 `5173` 埠，並透過 Vite 開發伺服器代理 `/api` 請求到同一個 Codespace 的 `5000` 埠。Codespaces 只需將前端埠設為 Public；API 由代理轉送時不必公開後端埠。若前後端部署於不同位置，可用 `VITE_API_URL` 設定前端 API 網址。

## 後端 API

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| `GET` | `/api/venues` | 取得場地清單 |
| `POST` | `/api/venues/check-conflict` | 比對場地預約時段 |
| `GET` / `POST` | `/api/agendas` | 取得或新增議程 |
| `GET` / `POST` | `/api/participants` | 取得或新增參與者並建立 QR Code |
| `GET` / `POST` | `/api/liveqa` | 取得提問，或新增待審核提問 |
| `PATCH` | `/api/liveqa/{id}/review` | 核准或退回提問 |
| `GET` | `/api/mobile/schedule` | Android App 取得活動行程 |
| `POST` | `/api/mobile/checkin` | 使用 QR Code 更新報到狀態 |

衝突查詢範例：

```json
{
  "venueId": 1,
  "startTime": "2026-11-27T14:00:00Z",
  "endTime": "2026-11-27T15:00:00Z"
}
```

報到範例：

```json
{
  "qrCode": "EVENT-GUEST-001"
}
```

應用程式啟動時會建立兩個展示場地與預約時段，並加入議程、參與者及待審核／已公開提問。In-Memory Database 僅供展示，服務重啟後資料會重新初始化。

## 前端功能

- 主辦方管理：即時檢查場地檔期、新增議程、建立參與者 QR Code、審核 Live Q&A。
- 賓客手機前台：行程時間軸、場地示意圖、公開提問牆與提問表單。
- AI 導覽小幫手：目前以本機展示回覆呈現，不會呼叫外部 AI 服務。
- Tailwind CSS v4、Lucide Icons 與 `qrcode.react`。
