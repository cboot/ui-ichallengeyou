import { useEffect, useState } from 'react'

const VIEWS = {
  LOGIN: 'Login',
  REGISTER: 'Register',
  CHALLENGE: 'Challenge',
  ACCEPT: 'Accept',
  REPORT: 'Report',
}

function App() {
  const [view, setView] = useState(VIEWS.LOGIN)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('token') || '')

  const [login, setLogin] = useState({ usernameOrEmail: '', password: '' })

  const [reg, setReg] = useState({ username: '', email: '', password: '', nickname: '', characterName: '' })

  const [challenge, setChallenge] = useState(null)

  const [challengeToken, setChallengeToken] = useState('')
  const [result, setResult] = useState(null)

  const [reportId, setReportId] = useState('')
  const [report, setReport] = useState(null)

  async function post(path, body) {
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers['Authorization'] = `Bearer ${token}`
    const res = await fetch(path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`${res.status}: ${text}`)
    }
    return res.json()
  }

  async function get(path) {
    const headers = {}
    if (token) headers['Authorization'] = `Bearer ${token}`
    const res = await fetch(path, { headers })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`${res.status}: ${text}`)
    }
    return res.json()
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tokenParam = params.get('token')
    if (tokenParam) {
      setChallengeToken(tokenParam)
    }

    if (token) {
      setLoading(true)
      get('/api/users/me')
        .then(data => {
          setUser(data)
          setView(tokenParam ? VIEWS.ACCEPT : VIEWS.CHALLENGE)
        })
        .catch(() => {
          setToken('')
          localStorage.removeItem('token')
          setView(VIEWS.LOGIN)
        })
        .finally(() => setLoading(false))
    } else {
      setView(VIEWS.LOGIN)
    }
  }, [])

  function mainCharacter(u) {
    return u?.player?.characters?.[0]?.id
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await post('/api/users/login', login)
      setToken(data.accessToken)
      localStorage.setItem('token', data.accessToken)
      setUser(data)
      setView(VIEWS.CHALLENGE)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await post('/api/users/register', reg)
      setToken(data.accessToken)
      localStorage.setItem('token', data.accessToken)
      setUser(data)
      setView(VIEWS.CHALLENGE)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateChallenge() {
    const attackerId = mainCharacter(user)
    if (!attackerId) {
      setError('No character found')
      return
    }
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
    const defenderId = mainCharacter(user)
    if (!defenderId) {
      setError('No character found')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await post(`/api/challenges/${challengeToken}/accept`, { defenderId })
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

  function logout() {
    setUser(null)
    setToken('')
    localStorage.removeItem('token')
    setChallenge(null)
    setResult(null)
    setReport(null)
    setView(VIEWS.LOGIN)
  }

  return (
    <div className="app">
      <header>
        <h1>I Challenge You</h1>
        <p>Login, challenge a friend, and fight.</p>
      </header>

      {user && (
        <nav>
          {Object.values(VIEWS).filter(v => v !== VIEWS.LOGIN && v !== VIEWS.REGISTER).map(v => (
            <button
              key={v}
              className={v === view ? 'active' : ''}
              onClick={() => { setView(v); setError(null) }}
            >
              {v}
            </button>
          ))}
          <button onClick={logout}>Logout</button>
        </nav>
      )}

      {!user && (
        <nav>
          <button className={view === VIEWS.LOGIN ? 'active' : ''} onClick={() => { setView(VIEWS.LOGIN); setError(null) }}>Login</button>
          <button className={view === VIEWS.REGISTER ? 'active' : ''} onClick={() => { setView(VIEWS.REGISTER); setError(null) }}>Register</button>
        </nav>
      )}

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {view === VIEWS.LOGIN && (
        <section>
          <h2>Login</h2>
          <form onSubmit={handleLogin}>
            <label>
              Username or email
              <input value={login.usernameOrEmail} onChange={e => setLogin({ ...login, usernameOrEmail: e.target.value })} required />
            </label>
            <label>
              Password
              <input type="password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} required />
            </label>
            <button type="submit">Login</button>
          </form>
        </section>
      )}

      {view === VIEWS.REGISTER && (
        <section>
          <h2>Register</h2>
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
              Password
              <input type="password" value={reg.password} onChange={e => setReg({ ...reg, password: e.target.value })} required />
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
        </section>
      )}

      {view === VIEWS.CHALLENGE && (
        <section>
          <h2>Create a challenge</h2>
          {user && (
            <>
              <p>Playing as: <strong>{user.username}</strong></p>
              <p>Character: {user.player.characters[0].name} ({user.player.characters[0].id})</p>
              <button onClick={handleCreateChallenge}>Create challenge link</button>
            </>
          )}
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
          {user && (
            <>
              <p>Defender: <strong>{user.username}</strong></p>
              <p>Character: {user.player.characters[0].name} ({user.player.characters[0].id})</p>
            </>
          )}
          <form onSubmit={handleAcceptChallenge}>
            <label>
              Challenge token
              <input value={challengeToken} onChange={e => setChallengeToken(e.target.value)} required />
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
