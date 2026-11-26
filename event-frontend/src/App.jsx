import { useCallback, useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowDownRight,
  ArrowRight,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Map,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'

const api = async (path, options = {}) => {
  const response = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message ?? `伺服器回應 ${response.status}`)
  }

  return response.status === 204 ? null : response.json()
}

const tomorrowAt = (hour) => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(hour, 0, 0, 0)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)
}

const formatTime = (value) =>
  new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })
    .format(new Date(value))

const formatDate = (value) =>
  new Intl.DateTimeFormat('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' })
    .format(new Date(value))

function App() {
  const [eventDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 1)
    return date
  })
  const [mode, setMode] = useState('admin')
  const [section, setSection] = useState('agenda')
  const [venues, setVenues] = useState([])
  const [agendas, setAgendas] = useState([])
  const [participants, setParticipants] = useState([])
  const [questions, setQuestions] = useState([])
  const [approvedQuestions, setApprovedQuestions] = useState([])
  const [selectedParticipant, setSelectedParticipant] = useState(null)
  const [conflict, setConflict] = useState(null)
  const [isChecking, setIsChecking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [agendaForm, setAgendaForm] = useState({
    title: '',
    description: '',
    venueId: '',
    startTime: tomorrowAt(14),
    endTime: tomorrowAt(15),
  })
  const [participantForm, setParticipantForm] = useState({ name: '', email: '' })
  const [questionForm, setQuestionForm] = useState({ name: '', question: '' })
  const [chatOpen, setChatOpen] = useState(false)
  const [chatQuestion, setChatQuestion] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { from: 'assistant', text: '您好！我可以協助查詢活動時間、場地位置與報到方式。' },
  ])

  const loadData = useCallback(async () => {
    try {
      const [venueData, agendaData, participantData, questionData, publicQuestionData] =
        await Promise.all([
          api('/venues'),
          api('/agendas'),
          api('/participants'),
          api('/liveqa'),
          api('/liveqa?approved=true'),
        ])
      setVenues(venueData)
      setAgendas(agendaData)
      setParticipants(participantData)
      setQuestions(questionData)
      setApprovedQuestions(publicQuestionData)
      setError('')
      setAgendaForm((form) => ({
        ...form,
        venueId: form.venueId || String(venueData[0]?.id ?? ''),
      }))
    } catch (loadError) {
      setError(`無法連線至後端 API：${loadError.message}。請確認後端已在 5000 埠啟動。`)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadData)
  }, [loadData])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const checkConflict = useCallback(async () => {
    const { venueId, startTime, endTime } = agendaForm
    if (!venueId || !startTime || !endTime || new Date(startTime) >= new Date(endTime)) {
      setConflict(null)
      return
    }

    setIsChecking(true)
    try {
      const result = await api('/venues/check-conflict', {
        method: 'POST',
        body: JSON.stringify({
          venueId: Number(venueId),
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
        }),
      })
      setConflict(result)
    } catch (checkError) {
      setConflict({ error: checkError.message })
    } finally {
      setIsChecking(false)
    }
  }, [agendaForm])

  useEffect(() => {
    if (mode !== 'admin' || section !== 'agenda' || !agendaForm.venueId) return undefined
    const timeout = window.setTimeout(checkConflict, 300)
    return () => window.clearTimeout(timeout)
  }, [agendaForm, checkConflict, mode, section])

  const mutate = async (action, successMessage) => {
    setBusy(true)
    setError('')
    try {
      await action()
      await loadData()
      setToast(successMessage)
    } catch (actionError) {
      setError(actionError.message)
    } finally {
      setBusy(false)
    }
  }

  const createAgenda = (event) => {
    event.preventDefault()
    if (conflict?.hasConflict) return
    mutate(async () => {
      await api('/agendas', {
        method: 'POST',
        body: JSON.stringify({
          ...agendaForm,
          venueId: Number(agendaForm.venueId),
          startTime: new Date(agendaForm.startTime).toISOString(),
          endTime: new Date(agendaForm.endTime).toISOString(),
        }),
      })
      setAgendaForm((form) => ({ ...form, title: '', description: '' }))
    }, '議程已新增，場地時段已同步保留。')
  }

  const createParticipant = (event) => {
    event.preventDefault()
    mutate(async () => {
      const participant = await api('/participants', {
        method: 'POST',
        body: JSON.stringify(participantForm),
      })
      setSelectedParticipant(participant)
      setParticipantForm({ name: '', email: '' })
    }, '參與者與專屬 QR Code 已建立。')
  }

  const reviewQuestion = (question, isApproved) =>
    mutate(
      () =>
        api(`/liveqa/${question.id}/review`, {
          method: 'PATCH',
          body: JSON.stringify({ isApproved }),
        }),
      isApproved ? '提問已核准並顯示於賓客牆。' : '提問已退回待審核。',
    )

  const submitQuestion = (event) => {
    event.preventDefault()
    if (!questionForm.question.trim()) return
    mutate(async () => {
      await api('/liveqa', { method: 'POST', body: JSON.stringify(questionForm) })
      setQuestionForm({ name: '', question: '' })
    }, '提問已送出，通過審核後會顯示在提問牆。')
  }

  const scheduleByDay = useMemo(() => {
    const sorted = [...agendas].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
    return sorted.reduce((groups, agenda) => {
      const key = formatDate(agenda.startTime)
      groups[key] ??= []
      groups[key].push(agenda)
      return groups
    }, {})
  }, [agendas])

  const sendChat = (event) => {
    event.preventDefault()
    const text = chatQuestion.trim()
    if (!text) return
    const answer = text.includes('報到')
      ? '請出示活動專屬 QR Code 給服務台掃描，即可完成現場報到。'
      : text.includes('場地') || text.includes('位置')
        ? '活動主要場地為台北市立第二殯儀館-景仰樓。請依現場指引前往報到處。'
        : '活動行程與場地資訊可在本頁查看；如需協助，也歡迎詢問現場服務台。'
    setChatMessages((messages) => [
      ...messages,
      { from: 'user', text },
      { from: 'assistant', text: answer },
    ])
    setChatQuestion('')
  }

  const checkedInCount = participants.filter((person) => person.isCheckedIn).length
  const pendingCount = questions.filter((question) => !question.isApproved).length

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="拾光活動首頁">
          <span className="brand-mark"><Sparkles size={19} /></span>
          <span>拾光<span className="brand-light">・活動</span></span>
        </a>
        <div className="mode-switch" aria-label="切換使用模式">
          <button className={mode === 'admin' ? 'mode-active' : ''} onClick={() => setMode('admin')}>
            <ShieldCheck size={16} /> 主辦方管理
          </button>
          <button className={mode === 'guest' ? 'mode-active' : ''} onClick={() => setMode('guest')}>
            <Users size={16} /> 賓客前台
          </button>
        </div>
        <div className="topbar-meta"><span className="live-dot" /> 活動服務中</div>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span><button aria-label="關閉錯誤訊息" onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {mode === 'admin' ? (
        <main className="admin-layout">
          <aside className="sidebar">
            <div className="event-card">
              <span className="eyebrow">目前活動</span>
              <strong>拾光・生命故事日</strong>
              <span><CalendarDays size={14} /> {formatDate(eventDate)}</span>
              <span><MapPin size={14} /> 台北市・景仰樓</span>
            </div>
            <span className="nav-caption">活動管理</span>
            <nav className="side-nav">
              <button className={section === 'agenda' ? 'nav-active' : ''} onClick={() => setSection('agenda')}>
                <CalendarDays size={18} /> 議程與場地
              </button>
              <button className={section === 'participants' ? 'nav-active' : ''} onClick={() => setSection('participants')}>
                <QrCode size={18} /> 參與者報到 <span className="nav-count">{participants.length}</span>
              </button>
              <button className={section === 'qa' ? 'nav-active' : ''} onClick={() => setSection('qa')}>
                <MessageCircle size={18} /> Live Q&A
                {pendingCount > 0 && <span className="nav-count pending-count">{pendingCount}</span>}
              </button>
            </nav>
            <div className="sidebar-foot">
              <span className="avatar">主</span>
              <span><strong>活動主辦人</strong><small>管理員</small></span>
              <ChevronDown size={16} />
            </div>
          </aside>

          <section className="admin-content">
            <div className="page-heading">
              <div>
                <span className="eyebrow">活動控制台 / {section === 'agenda' ? '議程管理' : section === 'participants' ? '參與者報到' : '即時問答'}</span>
                <h1>{section === 'agenda' ? '議程與場地' : section === 'participants' ? '參與者名單' : 'Live Q&A 審核台'}</h1>
                <p>{section === 'agenda' ? '掌握每個時段，讓活動流程順暢無衝突。' : section === 'participants' ? '管理賓客名單與 QR Code 報到狀態。' : '審核來賓提問，讓現場交流更有品質。'}</p>
              </div>
              <span className="date-chip"><CalendarDays size={15} /> {formatDate(eventDate)}</span>
            </div>

            {section === 'agenda' && (
              <div className="agenda-layout">
                <div className="main-column">
                  <div className="stat-grid">
                    <StatCard icon={<CalendarDays size={18} />} label="已排定議程" value={agendas.length} suffix="個時段" tone="blue" />
                    <StatCard icon={<MapPin size={18} />} label="管理場地" value={venues.length} suffix="處場地" tone="green" />
                    <StatCard icon={<Clock3 size={18} />} label="時段衝突" value={conflict?.hasConflict ? 1 : 0} suffix={conflict?.hasConflict ? '需處理' : '一切順利'} tone={conflict?.hasConflict ? 'rose' : 'amber'} />
                  </div>

                  <section className="panel schedule-panel">
                    <div className="panel-heading">
                      <div><h2>活動議程</h2><p>所有場地的活動安排</p></div>
                      <span className="quiet-label"><span className="live-dot" /> 即時同步</span>
                    </div>
                    {agendas.length === 0 ? <EmptyState text="尚未建立議程，從右側開始新增。" /> :
                      Object.entries(scheduleByDay).map(([day, items]) => (
                        <div className="schedule-day" key={day}>
                          <div className="day-label">{day}</div>
                          <div className="timeline">
                            {items.map((item, index) => (
                              <article className="timeline-item" key={item.id}>
                                <span className={`timeline-marker marker-${index % 3}`} />
                                <div className="timeline-time">{formatTime(item.startTime)}<span>{formatTime(item.endTime)}</span></div>
                                <div className="timeline-info">
                                  <strong>{item.title}</strong>
                                  <p>{item.description || '尚未填寫活動介紹'}</p>
                                  <span className="venue-pill"><MapPin size={12} /> {item.venueName}</span>
                                </div>
                              </article>
                            ))}
                          </div>
                        </div>
                      ))}
                  </section>

                  <section className="panel venue-panel">
                    <div className="panel-heading">
                      <div><h2>場地一覽</h2><p>活動可用的場地與位置</p></div>
                      <Map size={19} className="muted-icon" />
                    </div>
                    <div className="venue-list">
                      {venues.map((venue, index) => (
                        <div className="venue-row" key={venue.id}>
                          <span className={`venue-icon venue-icon-${index}`}><MapPin size={18} /></span>
                          <span className="venue-details"><strong>{venue.name}</strong><small>{venue.location}・{venue.description}</small></span>
                          <span className="available-tag"><Check size={13} /> 可預約</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <aside className="form-column">
                  <section className="panel form-panel">
                    <div className="panel-heading form-heading">
                      <span className="form-title-icon"><Plus size={19} /></span>
                      <div><h2>新增議程</h2><p>建立時即自動檢查場地檔期</p></div>
                    </div>
                    <form onSubmit={createAgenda} className="stack-form">
                      <label>活動名稱<input required maxLength={100} placeholder="例如：開幕致詞" value={agendaForm.title} onChange={(event) => setAgendaForm({ ...agendaForm, title: event.target.value })} /></label>
                      <label>活動說明<textarea rows="3" maxLength={500} placeholder="簡單介紹活動內容…" value={agendaForm.description} onChange={(event) => setAgendaForm({ ...agendaForm, description: event.target.value })} /></label>
                      <label>活動場地<select required value={agendaForm.venueId} onChange={(event) => setAgendaForm({ ...agendaForm, venueId: event.target.value })}>
                        <option value="" disabled>選擇場地</option>
                        {venues.map((venue) => <option value={venue.id} key={venue.id}>{venue.name}</option>)}
                      </select></label>
                      <div className="time-fields">
                        <label>開始時間<input required type="datetime-local" value={agendaForm.startTime} onChange={(event) => setAgendaForm({ ...agendaForm, startTime: event.target.value })} /></label>
                        <label>結束時間<input required type="datetime-local" value={agendaForm.endTime} onChange={(event) => setAgendaForm({ ...agendaForm, endTime: event.target.value })} /></label>
                      </div>
                      {isChecking && <div className="checking-note"><span className="spinner" /> 正在比對場地檔期…</div>}
                      {conflict?.hasConflict && (
                        <div className="conflict-alert" role="alert">
                          <div className="alert-symbol"><ArrowDownRight size={17} /></div>
                          <div><strong>時段衝突，無法新增</strong><p>{conflict.venueName} 已有預約：</p>
                            {conflict.conflicts.map((item) => <small key={item.id}>{item.activityName}・{formatTime(item.startTime)}–{formatTime(item.endTime)}</small>)}
                          </div>
                        </div>
                      )}
                      {conflict && !conflict.hasConflict && !conflict.error && !isChecking && (
                        <div className="available-alert"><CheckCircle2 size={17} /> 場地時段可用，沒有預約衝突。</div>
                      )}
                      {conflict?.error && <div className="conflict-alert" role="alert">{conflict.error}</div>}
                      <button className="button-primary full-button" type="submit" disabled={busy || isChecking || conflict?.hasConflict || !agendaForm.title.trim()}>
                        新增至活動議程 <ArrowRight size={16} />
                      </button>
                    </form>
                  </section>
                  <div className="tip-card"><Sparkles size={17} /><div><strong>智慧檔期比對</strong><p>開始與結束時間變更時，系統會即時查詢所有場地預約，避免行程重疊。</p></div></div>
                </aside>
              </div>
            )}

            {section === 'participants' && (
              <div className="participants-layout">
                <section className="panel participants-panel">
                  <div className="panel-heading"><div><h2>參與者名單</h2><p>共 {participants.length} 位來賓・已報到 {checkedInCount} 位</p></div><span className="count-badge">{checkedInCount} / {participants.length} 已報到</span></div>
                  {participants.length === 0 ? <EmptyState text="尚無參與者，請新增名單並建立報到 QR Code。" /> :
                    <div className="participant-table-wrap"><table className="participant-table"><thead><tr><th>參與者</th><th>電子郵件</th><th>報到狀態</th><th>QR Code</th></tr></thead><tbody>
                      {participants.map((person) => <tr key={person.id}>
                        <td><span className="person-cell"><span className="person-avatar">{person.name.slice(0, 1)}</span><strong>{person.name}</strong></span></td>
                        <td className="email-cell">{person.email || '—'}</td>
                        <td><span className={`status-pill ${person.isCheckedIn ? 'status-done' : 'status-waiting'}`}>{person.isCheckedIn ? <><CheckCircle2 size={13} /> 已報到</> : <><Clock3 size={13} /> 尚未報到</>}</span></td>
                        <td><button className="text-button" onClick={() => setSelectedParticipant(person)}><QrCode size={14} /> 查看</button></td>
                      </tr>)}
                    </tbody></table></div>}
                </section>
                <div className="participant-side">
                  <section className="panel form-panel">
                    <div className="panel-heading form-heading"><span className="form-title-icon"><Users size={18} /></span><div><h2>新增參與者</h2><p>自動產生專屬報到 QR Code</p></div></div>
                    <form onSubmit={createParticipant} className="stack-form">
                      <label>姓名<input required maxLength={80} placeholder="來賓姓名" value={participantForm.name} onChange={(event) => setParticipantForm({ ...participantForm, name: event.target.value })} /></label>
                      <label>電子郵件<input type="email" maxLength={200} placeholder="guest@example.com" value={participantForm.email} onChange={(event) => setParticipantForm({ ...participantForm, email: event.target.value })} /></label>
                      <button className="button-primary full-button" disabled={busy || !participantForm.name.trim()}><Plus size={16} /> 建立參與者</button>
                    </form>
                  </section>
                  {selectedParticipant && <section className="panel qr-panel">
                    <button className="close-button" aria-label="關閉 QR Code" onClick={() => setSelectedParticipant(null)}><X size={17} /></button>
                    <span className="eyebrow">專屬報到憑證</span><h2>{selectedParticipant.name}</h2>
                    <div className="qr-box"><QRCodeSVG value={selectedParticipant.qrCode} size={160} /></div>
                    <p>請出示此 QR Code 完成現場報到</p><code>{selectedParticipant.qrCode}</code>
                  </section>}
                </div>
              </div>
            )}

            {section === 'qa' && (
              <div className="qa-admin-layout">
                <div className="qa-summary-row">
                  <div className="panel qa-summary"><span className="summary-icon summary-orange"><MessageCircle size={18} /></span><div><small>提問總數</small><strong>{questions.length}</strong></div></div>
                  <div className="panel qa-summary"><span className="summary-icon summary-blue"><Clock3 size={18} /></span><div><small>待審核</small><strong>{pendingCount}</strong></div></div>
                  <div className="panel qa-summary"><span className="summary-icon summary-green"><CheckCircle2 size={18} /></span><div><small>已公開</small><strong>{questions.length - pendingCount}</strong></div></div>
                </div>
                <section className="panel qa-list-panel">
                  <div className="panel-heading"><div><h2>來賓提問</h2><p>核准的問題會即時顯示於賓客前台</p></div><span className="quiet-label"><span className="live-dot" /> 即時更新</span></div>
                  {questions.length === 0 ? <EmptyState text="目前還沒有收到提問。" /> :
                    <div className="qa-list">{[...questions].sort((a, b) => Number(a.isApproved) - Number(b.isApproved) || new Date(b.createdAt) - new Date(a.createdAt)).map((question) => (
                      <article className="qa-item" key={question.id}>
                        <span className="qa-bubble"><MessageCircle size={17} /></span>
                        <div className="qa-copy"><div className="qa-meta"><strong>{question.name}</strong><span>{new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit' }).format(new Date(question.createdAt))}</span>
                          <span className={`status-pill ${question.isApproved ? 'status-done' : 'status-waiting'}`}>{question.isApproved ? '已公開' : '待審核'}</span></div>
                          <p>{question.question}</p></div>
                        <button className={question.isApproved ? 'button-outline' : 'button-primary qa-action'} disabled={busy} onClick={() => reviewQuestion(question, !question.isApproved)}>
                          {question.isApproved ? '取消公開' : <><Check size={14} /> 核准公開</>}
                        </button>
                      </article>
                    ))}</div>}
                </section>
              </div>
            )}
          </section>
        </main>
      ) : (
        <GuestFront
          scheduleByDay={scheduleByDay}
          approvedQuestions={approvedQuestions}
          venues={venues}
          eventDate={eventDate}
          questionForm={questionForm}
          setQuestionForm={setQuestionForm}
          submitQuestion={submitQuestion}
          busy={busy}
          chatOpen={chatOpen}
          setChatOpen={setChatOpen}
          chatQuestion={chatQuestion}
          setChatQuestion={setChatQuestion}
          chatMessages={chatMessages}
          sendChat={sendChat}
        />
      )}

      {toast && <div className="toast-message"><CheckCircle2 size={17} /> {toast}</div>}
    </div>
  )
}

function StatCard({ icon, label, value, suffix, tone }) {
  return <div className="panel stat-card"><span className={`stat-icon tone-${tone}`}>{icon}</span><div className="stat-copy"><small>{label}</small><strong>{value}<span>{suffix}</span></strong></div></div>
}

function EmptyState({ text }) {
  return <div className="empty-state"><span><CalendarDays size={20} /></span><p>{text}</p></div>
}

function GuestFront({ scheduleByDay, approvedQuestions, venues, eventDate, questionForm, setQuestionForm, submitQuestion, busy, chatOpen, setChatOpen, chatQuestion, setChatQuestion, chatMessages, sendChat }) {
  const venue = venues[0]
  return (
    <main className="guest-page">
      <section className="guest-hero">
        <div className="hero-glow" />
        <div className="guest-hero-inner">
          <span className="hero-kicker"><span className="live-dot" /> 相聚時刻・即時資訊</span>
          <h1>拾光，讓每一刻<br /><em>都值得珍藏。</em></h1>
          <p>歡迎參與生命故事日，與我們一起收藏溫暖的相遇。</p>
          <div className="hero-details">
            <span><CalendarDays size={16} /> {formatDate(Object.values(scheduleByDay).flat()[0]?.startTime ?? eventDate)}</span>
            <span><MapPin size={16} /> {venue?.name ?? '活動場地'}</span>
          </div>
          <a className="hero-cta" href="#guest-schedule">探索今日行程 <ArrowRight size={16} /></a>
        </div>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <div className="hero-stamp"><Sparkles size={20} /><span>一場關於<br />記憶與相遇的<br />溫柔聚會</span></div>
      </section>

      <div className="guest-content">
        <section id="guest-schedule" className="guest-section">
          <div className="guest-section-heading"><span className="section-index">01 / 活動安排</span><h2>今天的行程</h2><p>每個時刻，都為相聚而準備。</p></div>
          <div className="guest-timeline">
            {Object.entries(scheduleByDay).length === 0 ? <EmptyState text="活動行程即將公布，敬請期待。" /> :
              Object.entries(scheduleByDay).flatMap(([day, items]) => [
                <div className="guest-day-label" key={`day-${day}`}><CalendarDays size={15} /> {day}</div>,
                ...items.map((item, index) => (
                  <article className="guest-agenda-item" key={item.id}>
                    <div className="guest-agenda-time">{formatTime(item.startTime)}<span>至 {formatTime(item.endTime)}</span></div>
                    <span className={`guest-agenda-dot guest-dot-${index % 3}`} />
                    <div className="guest-agenda-card"><span className="guest-agenda-venue"><MapPin size={12} /> {item.venueName}</span><h3>{item.title}</h3><p>{item.description || '期待與您一同參與。'}</p></div>
                  </article>
                )),
              ])}
          </div>
        </section>

        <section className="guest-section directions-section">
          <div className="guest-section-heading"><span className="section-index">02 / 場地指南</span><h2>找到相聚的地方</h2><p>抵達場館後，跟著指引輕鬆找到活動空間。</p></div>
          <div className="directions-card">
            <div className="venue-map" aria-label="活動場地示意圖">
              <span className="map-room room-one">報到處</span><span className="map-room room-two">主會場</span><span className="map-room room-three">休息區</span>
              <span className="map-route"><ArrowDownRight size={19} /></span><span className="map-pin"><MapPin size={18} /></span>
              <span className="map-caption">場地示意圖</span>
            </div>
            <div className="directions-copy"><span className="venue-icon venue-icon-0"><MapPin size={18} /></span><span className="eyebrow">活動主場地</span><h3>{venue?.name ?? '活動場地'}</h3><p>{venue?.location ?? '活動地點資訊'}</p><div className="direction-tip"><ArrowRight size={16} /><span>入口處設有報到服務台，出示您的 QR Code 即可入場。</span></div></div>
          </div>
        </section>

        <section className="guest-section guest-qa-section">
          <div className="guest-section-heading"><span className="section-index">03 / 現場交流</span><h2>一起聊聊</h2><p>分享你的好奇，讓每個問題都成為交流的開始。</p></div>
          <div className="guest-qa-grid">
            <section className="guest-questions panel">
              <div className="guest-panel-title"><span><MessageCircle size={17} /></span><div><strong>大家的提問</strong><small>已審核公開的問題</small></div></div>
              {approvedQuestions.length === 0 ? <p className="qa-empty">目前還沒有公開的提問，來當第一位發問的人吧！</p> :
                <div className="guest-question-list">{approvedQuestions.map((item) => <article className="guest-question" key={item.id}><span className="question-avatar">{item.name.slice(0, 1)}</span><div><strong>{item.name}</strong><p>{item.question}</p></div></article>)}</div>}
            </section>
            <form className="panel ask-panel" onSubmit={submitQuestion}>
              <div className="guest-panel-title"><span><Send size={16} /></span><div><strong>提出一個問題</strong><small>經主辦方審核後將公開顯示</small></div></div>
              <label>怎麼稱呼你？<input maxLength={80} placeholder="可不填，預設匿名" value={questionForm.name} onChange={(event) => setQuestionForm({ ...questionForm, name: event.target.value })} /></label>
              <label>你的問題<textarea required rows="3" maxLength={500} placeholder="寫下想和大家分享的問題…" value={questionForm.question} onChange={(event) => setQuestionForm({ ...questionForm, question: event.target.value })} /></label>
              <button className="button-primary full-button" disabled={busy || !questionForm.question.trim()}>送出提問 <ArrowRight size={15} /></button>
            </form>
          </div>
        </section>

        <footer className="guest-footer"><span className="brand-mark"><Sparkles size={16} /></span><span>拾光・活動</span><small>期待與你相見</small></footer>
      </div>

      <button className="chat-launcher" onClick={() => setChatOpen(!chatOpen)} aria-label={chatOpen ? '關閉 AI 導覽小幫手' : '開啟 AI 導覽小幫手'}>{chatOpen ? <X size={21} /> : <Bot size={22} />}<span>AI 導覽小幫手</span></button>
      {chatOpen && <section className="chat-window" aria-label="AI 導覽小幫手對話框">
        <div className="chat-header"><span className="chat-bot-icon"><Bot size={19} /></span><span><strong>拾光小幫手</strong><small><span className="live-dot" /> 隨時為你服務</small></span><button onClick={() => setChatOpen(false)} aria-label="關閉"><X size={17} /></button></div>
        <div className="chat-body">{chatMessages.map((message, index) => <div className={`chat-message chat-${message.from}`} key={`${index}-${message.text}`}>{message.text}</div>)}<div className="chat-suggestions"><button onClick={() => setChatQuestion('怎麼報到？')}>怎麼報到？</button><button onClick={() => setChatQuestion('場地位置在哪？')}>場地位置在哪？</button></div></div>
        <form className="chat-form" onSubmit={sendChat}><input aria-label="輸入問題" placeholder="輸入想詢問的內容…" value={chatQuestion} onChange={(event) => setChatQuestion(event.target.value)} /><button aria-label="送出訊息" disabled={!chatQuestion.trim()}><Send size={17} /></button></form>
      </section>}
    </main>
  )
}

export default App
