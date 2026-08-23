import { useEffect, useState } from 'react'

const VIEWS = {
  REGISTER: 'Register',
  CHALLENGE: 'Challenge',
  ACCEPT: 'Accept',
  REPORT: 'Report',
}

function App() {
  const [view, setView] = useState(VIEWS.REGISTER)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Register
  const [reg, setReg] = useState({ username: '', email: '', nickname: '', characterName: '' })
  const [registered, setRegistered] = useState(null)

  // Challenge
  const [attackerId, setAttackerId] = useState('')
  const [challenge, setChallenge] = useState(null)

  // Accept
  const [token, setToken] = useState('')
  const [defenderId, setDefenderId] = useState('')
  const [result, setResult] = useState(null)

  // Report
  const [reportId, setReportId] = useState('')
  const [report, setReport] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tokenParam = params.get('token')
    if (tokenParam) {
      setToken(tokenParam)
      setView(VIEWS.ACCEPT)
    }
  }, [])

  useEffect(() => {
    if (registered?.player?.characters?.length) {
      setAttackerId(registered.player.characters[0].id)
    }
  }, [registered])

  async function post(path, body) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`${res.status}: ${text}`)
    }
    return res.json()
  }

  async function get(path) {
    const res = await fetch(path)
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`${res.status}: ${text}`)
    }
    return res.json()
  }

  async function handleRegister(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await post('/api/users/register', reg)
      setRegistered(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateChallenge(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await post('/api/challenges', { attackerId })
      setChallenge(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAcceptChallenge(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await post(`/api/challenges/${token}/accept`, { defenderId })
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleLoadReport(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await get(`/api/combats/${reportId}`)
      setReport(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header>
        <h1>I Challenge You</h1>
        <p>Share a link, accept a fight, and see the report.</p>
      </header>

      <nav>
        {Object.values(VIEWS).map(v => (
          <button
            key={v}
            className={v === view ? 'active' : ''}
            onClick={() => { setView(v); setError(null) }}
          >
            {v}
          </button>
        ))}
      </nav>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {view === VIEWS.REGISTER && (
        <section>
          <h2>Create account & character</h2>
          <form onSubmit={handleRegister}>
            <label>
              Username
              <input value={reg.username} onChange={e => setReg({ ...reg, username: e.target.value })} required />
            </label>
            <label>
              Email
              <input type="email" value={reg.email} onChange={e => setReg({ ...reg, email: e.target.value })} required />
            </label>
            <label>
              Player nickname
              <input value={reg.nickname} onChange={e => setReg({ ...reg, nickname: e.target.value })} required />
            </label>
            <label>
              Character name
              <input value={reg.characterName} onChange={e => setReg({ ...reg, characterName: e.target.value })} required />
            </label>
            <button type="submit">Register</button>
          </form>
          {registered && (
            <div className="card">
              <strong>Registered!</strong>
              <pre>{JSON.stringify(registered, null, 2)}</pre>
            </div>
          )}
        </section>
      )}

      {view === VIEWS.CHALLENGE && (
        <section>
          <h2>Create a challenge</h2>
          <form onSubmit={handleCreateChallenge}>
            <label>
              Your character id
              <input value={attackerId} onChange={e => setAttackerId(e.target.value)} required />
            </label>
            <button type="submit">Create challenge link</button>
          </form>
          {challenge && (
            <div className="card">
              <p><strong>Token:</strong> {challenge.token}</p>
              <p><strong>Backend accept endpoint:</strong> {challenge.acceptUrl}</p>
              {(() => {
                const shareLink = `${window.location.origin}/?token=${challenge.token}`
                return (
                  <>
                    <p><strong>Share URL:</strong> {shareLink}</p>
                    <button type="button" onClick={() => navigator.clipboard.writeText(shareLink)}>Copy share link</button>
                  </>
                )
              })()}
              <p>Open the share URL on another browser to auto-fill the Accept tab.</p>
            </div>
          )}
        </section>
      )}

      {view === VIEWS.ACCEPT && (
        <section>
          <h2>Accept a challenge</h2>
          <form onSubmit={handleAcceptChallenge}>
            <label>
              Challenge token
              <input value={token} onChange={e => setToken(e.target.value)} required />
            </label>
            <label>
              Your character id
              <input value={defenderId} onChange={e => setDefenderId(e.target.value)} required />
            </label>
            <button type="submit">Fight!</button>
          </form>
          {result && (
            <div className="card">
              <h3>Result</h3>
              <p><strong>Winner:</strong> {result.winnerName}</p>
              <p><strong>Loser:</strong> {result.loserName}</p>
              <p><strong>Rounds:</strong> {result.rounds}</p>
              <p><strong>Winner HP:</strong> {result.winnerRemainingHealth} | <strong>Loser HP:</strong> {result.loserRemainingHealth}</p>
              <p><strong>Combat report id:</strong> {result.combatReportId}</p>
              <div className="rounds">
                {result.roundDetails.map((r, i) => (
                  <div key={i}>
                    Round {r.roundNumber}: {r.attacker} attacks {r.defender} for {r.damage} dmg
                    {r.skillName ? ` [${r.skillName}]` : ''}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {view === VIEWS.REPORT && (
        <section>
          <h2>View combat report</h2>
          <form onSubmit={handleLoadReport}>
            <label>
              Combat report id
              <input value={reportId} onChange={e => setReportId(e.target.value)} required />
            </label>
            <button type="submit">Load</button>
          </form>
          {report && (
            <div className="card">
              <pre>{JSON.stringify(report, null, 2)}</pre>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default App
