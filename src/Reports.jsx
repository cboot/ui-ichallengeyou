import { useEffect, useState } from 'react'
import CombatReplay from './CombatReplay'

const TABS = {
  MY: 'my',
  SERVER: 'server',
  FAVORITES: 'favorites',
}

const PAGE_SIZE = 10

function formatInstant(value) {
  if (value == null) return ''
  const date = typeof value === 'number' ? new Date(value * 1000) : new Date(value)
  return isNaN(date.getTime()) ? '' : date.toLocaleString()
}

function resultLabel(report, characterId) {
  if (report.winnerId === characterId) return 'Victory'
  if (report.loserId === characterId) return 'Defeat'
  return ''
}

function resultClass(report, characterId) {
  if (report.winnerId === characterId) return 'victory'
  if (report.loserId === characterId) return 'defeat'
  return ''
}

export default function Reports({ user, get, post }) {
  const characterId = user?.player?.characters?.[0]?.id

  const [tab, setTab] = useState(TABS.MY)
  const [myPage, setMyPage] = useState(0)
  const [favPage, setFavPage] = useState(0)

  const [myData, setMyData] = useState(null)
  const [serverData, setServerData] = useState(null)
  const [favData, setFavData] = useState(null)

  const [expanded, setExpanded] = useState({})
  const [details, setDetails] = useState({})

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [replayReport, setReplayReport] = useState(null)

  useEffect(() => {
    if (!characterId) return
    if (tab === TABS.MY) loadMy()
    if (tab === TABS.SERVER) loadServer()
    if (tab === TABS.FAVORITES) loadFavorites()
  }, [tab, myPage, favPage, characterId])

  async function loadMy() {
    await fetchPage(`/api/combats/my?characterId=${characterId}&page=${myPage}&size=${PAGE_SIZE}`, setMyData)
  }

  async function loadServer() {
    await fetchList(`/api/combats/server?characterId=${characterId}`, setServerData)
  }

  async function loadFavorites() {
    await fetchPage(`/api/combats/favorites?characterId=${characterId}&page=${favPage}&size=${PAGE_SIZE}`, setFavData)
  }

  async function fetchPage(path, setter) {
    setLoading(true)
    setError(null)
    try {
      const data = await get(path)
      setter(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function fetchList(path, setter) {
    setLoading(true)
    setError(null)
    try {
      const data = await get(path)
      setter(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function toggleFavorite(report) {
    setLoading(true)
    setError(null)
    try {
      await post(`/api/combats/${report.id}/favorites?characterId=${characterId}`, {})
      if (tab === TABS.FAVORITES) loadFavorites()
      else if (tab === TABS.MY) loadMy()
      else if (tab === TABS.SERVER) loadServer()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function expandReport(report) {
    if (expanded[report.id]) {
      setExpanded({ ...expanded, [report.id]: false })
      return
    }
    if (!details[report.id]) {
      try {
        const data = await get(`/api/combats/${report.id}`)
        setDetails({ ...details, [report.id]: data })
      } catch (err) {
        setError(err.message)
      }
    }
    setExpanded({ ...expanded, [report.id]: true })
  }

  async function openReplay(report) {
    const cached = details[report.id]
    if (cached) {
      setReplayReport(cached)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await get(`/api/combats/${report.id}`)
      setReplayReport(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function changeTab(next) {
    setTab(next)
    setError(null)
  }

  function currentData() {
    if (tab === TABS.MY) return myData
    if (tab === TABS.SERVER) return serverData
    if (tab === TABS.FAVORITES) return favData
    return null
  }

  function currentPage() {
    if (tab === TABS.MY) return myPage
    if (tab === TABS.FAVORITES) return favPage
    return 0
  }

  function setCurrentPage(next) {
    if (tab === TABS.MY) setMyPage(next)
    if (tab === TABS.FAVORITES) setFavPage(next)
  }

  function renderList(items) {
    if (!items || items.length === 0) {
      return <p className="empty-list">No reports found.</p>
    }
    return (
      <ul className="report-list">
        {items.map(report => (
          <li key={report.id} className="report-card">
            <div className="report-header" onClick={() => expandReport(report)}>
              <div className="report-meta">
                <span className={`report-result ${resultClass(report, characterId)}`}>
                  {resultLabel(report, characterId)}
                </span>
                <span className="report-versus">
                  <strong>{report.winnerName}</strong> vs <strong>{report.loserName}</strong>
                </span>
                <span className="report-rounds">{report.rounds} rounds</span>
                <span className="report-date">{formatInstant(report.foughtAt)}</span>
              </div>
              <button
                className={`favorite-button ${report.favorite ? 'favorite' : ''}`}
                onClick={e => { e.stopPropagation(); toggleFavorite(report) }}
                title={report.favorite ? 'Remove from favourites' : 'Add to favourites'}
              >
                {report.favorite ? '★' : '☆'}
              </button>
            </div>
            {expanded[report.id] && (
              <div className="report-detail">
                {details[report.id] ? <ReportDetail report={details[report.id]} onReplay={() => openReplay(report)} /> : <p>Loading details...</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    )
  }

  function renderPagination(data) {
    if (!data || data.totalPages <= 1) return null
    return (
      <div className="report-paging">
        <button
          disabled={currentPage() <= 0}
          onClick={() => setCurrentPage(currentPage() - 1)}
        >
          Previous
        </button>
        <span>Page {data.number + 1} of {data.totalPages}</span>
        <button
          disabled={currentPage() >= data.totalPages - 1}
          onClick={() => setCurrentPage(currentPage() + 1)}
        >
          Next
        </button>
      </div>
    )
  }

  const data = currentData()
  const items = Array.isArray(data) ? data : data?.content

  return (
    <div className="reports">
      <div className="report-tabs">
        <button
          className={tab === TABS.MY ? 'active' : ''}
          onClick={() => changeTab(TABS.MY)}
        >
          My reports
        </button>
        <button
          className={tab === TABS.SERVER ? 'active' : ''}
          onClick={() => changeTab(TABS.SERVER)}
        >
          Server reports
        </button>
        <button
          className={tab === TABS.FAVORITES ? 'active' : ''}
          onClick={() => changeTab(TABS.FAVORITES)}
        >
          Favourite reports
        </button>
      </div>

      {tab === TABS.SERVER && (
        <div className="report-actions">
          <button onClick={loadServer} disabled={loading}>
            {loading ? 'Fetching...' : 'Fetch new reports'}
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {!loading && renderList(items)}
      {!loading && tab !== TABS.SERVER && renderPagination(data)}

      {replayReport && (
        <div className="replay-overlay" onClick={() => setReplayReport(null)}>
          <div className="replay-modal" onClick={e => e.stopPropagation()}>
            <div className="replay-modal-header">
              <h3>Combat replay</h3>
              <button onClick={() => setReplayReport(null)}>Close</button>
            </div>
            <CombatReplay report={replayReport} />
          </div>
        </div>
      )}
    </div>
  )
}

function ReportDetail({ report, onReplay }) {
  return (
    <div className="report-detail-card">
      <p><strong>Winner:</strong> {report.winnerName}</p>
      <p><strong>Loser:</strong> {report.loserName}</p>
      <p><strong>Rounds:</strong> {report.rounds}</p>
      <p><strong>Winner HP:</strong> {report.winnerRemainingHealth} | <strong>Loser HP:</strong> {report.loserRemainingHealth}</p>
      <p><strong>Experience gained:</strong> {report.experienceGained}</p>
      {report.goldGained != null && (
        <p><strong>Gold gained:</strong> {report.goldGained}{report.loserGoldLost ? ` (loser lost ${report.loserGoldLost})` : ''}</p>
      )}
      {onReplay && (
        <button className="replay-button" onClick={onReplay}>
          Replay combat
        </button>
      )}
      <div className="rounds">
        {report.roundDetails && report.roundDetails.map((r, i) => (
          <div key={i}>
            Round {r.roundNumber}: {r.attacker} attacks {r.defender} for {r.damage} dmg
            {r.skillName ? ` [${r.skillName}]` : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
