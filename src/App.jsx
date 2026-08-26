import { useEffect, useState } from 'react'
import CombatReplay from './CombatReplay'
import CharacterSheet from './CharacterSheet'
import Leaderboard from './Leaderboard'
import Reports from './Reports'
import Store from './Store'
import Inventory from './Inventory'
import Training from './Training'

const VIEWS = {
  LOGIN: 'Login',
  REGISTER: 'Register',
  LANDING: 'Landing',
  CHALLENGE: 'Challenge',
  ACCEPT: 'Accept',
  REPLAY: 'Replay',
  REPORT: 'Report',
  CHARACTER_SHEET: 'Character Sheet',
  LEADERBOARD: 'Leaderboard',
  STORE: 'Store',
  INVENTORY: 'Inventory',
  TRAINING: 'Training',
}

function App() {
  const [view, setView] = useState(VIEWS.LOGIN)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [user, setUser] = useState(null)
  const [selectedCharacter, setSelectedCharacter] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('token') || '')

  const [login, setLogin] = useState({ usernameOrEmail: '', password: '' })

  const [reg, setReg] = useState({ username: '', email: '', password: '', nickname: '', characterName: '' })

  const [challenge, setChallenge] = useState(null)
  const [pending, setPending] = useState([])
  const [result, setResult] = useState(null)

  const [incomingToken, setIncomingToken] = useState(null)
  const [challengeInfo, setChallengeInfo] = useState(null)
  const [mockResult, setMockResult] = useState(null)
  const [showPostFight, setShowPostFight] = useState(false)
  const [highlightToken, setHighlightToken] = useState(null)
  const [battleTab, setBattleTab] = useState('create')
  const [characterTab, setCharacterTab] = useState('stats')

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
      setIncomingToken(tokenParam)
    }

    if (token) {
      setLoading(true)
      get('/api/users/me')
        .then(data => {
          setUser(data)
          setView(tokenParam ? VIEWS.ACCEPT : VIEWS.CHALLENGE)
          if (tokenParam) setHighlightToken(tokenParam)
        })
        .catch(() => {
          setToken('')
          localStorage.removeItem('token')
          setView(tokenParam ? VIEWS.LANDING : VIEWS.LOGIN)
          if (tokenParam) loadChallengeInfo(tokenParam)
        })
        .finally(() => setLoading(false))
    } else {
      setView(tokenParam ? VIEWS.LANDING : VIEWS.LOGIN)
      if (tokenParam) loadChallengeInfo(tokenParam)
    }
  }, [])

  useEffect(() => {
    if (!token || view !== VIEWS.CHARACTER_SHEET) return
    setLoading(true)
    setError(null)
    get('/api/users/me')
      .then(data => setUser(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [view, token])

  useEffect(() => {
    if (!token || view !== VIEWS.ACCEPT) return
    loadPending()
  }, [view, token])

  useEffect(() => {
    if (!highlightToken || !pending.length) return
    const el = document.getElementById(`pending-${highlightToken}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [pending, highlightToken])

  function mainCharacter(u) {
    return u?.player?.characters?.[0]?.id
  }

  async function handleSelectFromLeaderboard(entry) {
    const selfId = mainCharacter(user)
    if (entry.id === selfId) {
      setSelectedCharacter(null)
      setView(VIEWS.CHARACTER_SHEET)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const character = await get(`/api/characters/${entry.id}`)
      setSelectedCharacter(character)
      setView(VIEWS.CHARACTER_SHEET)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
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
      if (incomingToken && challengeInfo?.status === 'PENDING') {
        setHighlightToken(incomingToken)
        setView(VIEWS.ACCEPT)
      } else {
        setView(VIEWS.CHALLENGE)
      }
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
      if (incomingToken && challengeInfo?.status === 'PENDING') {
        setHighlightToken(incomingToken)
        setView(VIEWS.ACCEPT)
      } else {
        setView(VIEWS.CHALLENGE)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function registrationForm() {
    return (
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
        <button type="submit">Create account</button>
      </form>
    )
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

  async function loadPending() {
    setLoading(true)
    setError(null)
    try {
      const data = await get('/api/challenges/pending')
      setPending(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadChallengeInfo(challengeToken) {
    setLoading(true)
    setError(null)
    try {
      const data = await get(`/api/challenges/${challengeToken}`)
      setChallengeInfo(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handlePreview(challengeToken) {
    setLoading(true)
    setError(null)
    try {
      const data = await post(`/api/challenges/${challengeToken}/preview`, {})
      setMockResult(data)
      setShowPostFight(false)
      setView(VIEWS.REPLAY)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleReplayFinished() {
    setShowPostFight(true)
  }

  function handlePass() {
    setShowPostFight(false)
    setView(VIEWS.LANDING)
  }

  function handleAlreadyHaveAccount() {
    setView(VIEWS.LOGIN)
  }

  async function handleAccept(token) {
    const defenderId = mainCharacter(user)
    if (!defenderId) {
      setError('No character found')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await post(`/api/challenges/${token}/accept`, { defenderId })
      setResult(data)
      loadPending()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleReject(token) {
    setLoading(true)
    setError(null)
    try {
      await post(`/api/challenges/${token}/reject`, {})
      loadPending()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function updateCharacter(characterId, character) {
    if (selectedCharacter?.id === characterId) {
      setSelectedCharacter(character)
    }
    if (user?.player?.characters?.[0]?.id === characterId) {
      setUser(prev => {
        const updated = { ...prev, player: { ...prev.player, characters: [...prev.player.characters] } }
        updated.player.characters[0] = character
        return updated
      })
    }
  }

  async function handleAllocateStat(characterId, attribute) {
    setLoading(true)
    setError(null)
    try {
      const character = await post(`/api/characters/${characterId}/allocate?attribute=${attribute}`, {})
      updateCharacter(characterId, character)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleResetStats(characterId) {
    setLoading(true)
    setError(null)
    try {
      const character = await post(`/api/characters/${characterId}/reset`, {})
      updateCharacter(characterId, character)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function refreshUser() {
    if (!token) return
    try {
      const data = await get('/api/users/me')
      setUser(data)
    } catch {
      // refresh is best-effort; callers show their own errors
    }
  }

  function logout() {
    setUser(null)
    setSelectedCharacter(null)
    setToken('')
    localStorage.removeItem('token')
    setChallenge(null)
    setResult(null)
    setView(incomingToken && challengeInfo ? VIEWS.LANDING : VIEWS.LOGIN)
  }

  const SECTIONS = [
    { view: VIEWS.CHARACTER_SHEET, label: 'Character' },
    { view: VIEWS.ACCEPT, label: 'Messages' },
    { view: VIEWS.CHALLENGE, label: 'Battles' },
    { view: VIEWS.LEADERBOARD, label: 'Leaderboard' },
    { view: VIEWS.STORE, label: 'Store' },
  ]

  const activeCharacter = user?.player?.characters?.[0]
  const level = activeCharacter?.statistics?.level ?? 1
  const exp = activeCharacter?.statistics?.experience ?? 0
  const BASE_XP = 100
  const GROWTH = 1.5
  const currentThreshold = Math.round(BASE_XP * (Math.pow(GROWTH, level - 1) - 1) / (GROWTH - 1))
  const nextThreshold = Math.round(BASE_XP * (Math.pow(GROWTH, level) - 1) / (GROWTH - 1))
  const progress = nextThreshold > currentThreshold
    ? Math.min(1, Math.max(0, (exp - currentThreshold) / (nextThreshold - currentThreshold)))
    : 0

  return (
    <div className="app">
      <header className="app-header">
        {user ? (
          <>
            <div className="player-info">
              <span className="player-level">Lv. {level}</span>
              <span className="player-name">{activeCharacter?.name || 'Hero'}</span>
              <div className="player-xp">
                <div className="exp-bar">
                  <div className="exp-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
              </div>
            </div>
            <div className="player-actions">
              <span
                className={`status-led ${error ? 'error' : loading ? 'loading' : 'ok'}`}
                title={error ? 'Error' : loading ? 'Loading' : 'Ready'}
              />
              <span className="player-gold">{user.player?.gold ?? 0} gold</span>
              <button className="logout-button" onClick={logout}>Logout</button>
            </div>
          </>
        ) : (
          <>
            <div className="brand">
              <h1>I Challenge You</h1>
              <p>Login, challenge a friend, and fight.</p>
            </div>
            <nav className="auth-nav">
              <button className={view === VIEWS.LOGIN ? 'active' : ''} onClick={() => { setSelectedCharacter(null); setView(VIEWS.LOGIN); setError(null) }}>Login</button>
              <button className={view === VIEWS.REGISTER ? 'active' : ''} onClick={() => { setSelectedCharacter(null); setView(VIEWS.REGISTER); setError(null) }}>Register</button>
            </nav>
          </>
        )}
      </header>

      <main className="main-content">
      {error && <p className="error">{error}</p>}

      {view === VIEWS.LOGIN && (
        <section>
          {incomingToken && challengeInfo && (
            <p className="context-hint">You were challenged by <strong>{challengeInfo.attackerName}</strong>. Log in to accept the challenge.</p>
          )}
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
          {registrationForm()}
        </section>
      )}

      {view === VIEWS.LANDING && (
        <section>
          {challengeInfo ? (
            <div className="challenge-landing">
              <p className="landing-attacker"><strong>{challengeInfo.attackerName}</strong> has challenged you to a fight.</p>
              {challengeInfo.status !== 'PENDING' && (
                <p className="error">This challenge is {challengeInfo.status.toLowerCase()}. You can still watch the mock replay, but it can no longer be accepted.</p>
              )}
              <p className="landing-hint">What would you like to do?</p>
              <div className="landing-actions">
                <button className="new-user-button" onClick={() => handlePreview(incomingToken)}>I'm new</button>
                <button onClick={handleAlreadyHaveAccount}>I already have an account</button>
              </div>
            </div>
          ) : (
            <p>{loading ? 'Loading challenge...' : 'Challenge not found.'}</p>
          )}
        </section>
      )}

      {view === VIEWS.REPLAY && (
        <section>
          <p className="replay-hint">This is a mock battle with a temporary character similar to the challenger.</p>
          {mockResult ? (
            <>
              <CombatReplay report={mockResult} onFinished={handleReplayFinished} />
              {showPostFight && (
                <div className="card post-fight">
                  <h3>Create an account</h3>
                  <p>Want to keep playing? Create a user and give a name to your brand new level 1 character. The fighter you just watched was only a temporary mock.</p>
                  <div className="post-fight-actions">
                    {registrationForm()}
                    <button className="pass-button" onClick={handlePass}>Just pass</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p>{loading ? 'Preparing fight...' : 'No fight data.'}</p>
          )}
        </section>
      )}

      {view === VIEWS.CHALLENGE && (
        <section className="battles-view">
          <div className="battles-tabs">
            <button className={battleTab === 'create' ? 'active' : ''} onClick={() => setBattleTab('create')}>Create</button>
            <button className={battleTab === 'reports' ? 'active' : ''} onClick={() => setBattleTab('reports')}>Reports</button>
            <button className={battleTab === 'training' ? 'active' : ''} onClick={() => setBattleTab('training')}>Training</button>
          </div>
          {battleTab === 'create' && (
            <div className="card">
              <h3>Create a challenge</h3>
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
            </div>
          )}
          {battleTab === 'reports' && <Reports user={user} get={get} post={post} />}
          {battleTab === 'training' && <Training post={post} user={user} onUserUpdated={refreshUser} />}
        </section>
      )}

      {view === VIEWS.ACCEPT && (
        <section className="messages-view">
          <p className="messages-hint">Pending challenges from other players.</p>
          {user && (
            <>
              <p>Defender: <strong>{user.username}</strong></p>
              <p>Character: {user.player.characters[0].name} ({user.player.characters[0].id})</p>
            </>
          )}

          <h3>Pending challenges</h3>
          {pending.length === 0 && !loading && <p>No pending challenges.</p>}
          {pending.length > 0 && (
            <ul className="pending-list">
              {pending.map(item => (
                <li
                  key={item.token}
                  id={`pending-${item.token}`}
                  className={`pending-card ${item.token === highlightToken ? 'highlighted' : ''}`}
                >
                  <div className="pending-info">
                    <p><strong>Attacker:</strong> {item.attackerName}</p>
                    <p><strong>Created:</strong> {new Date(item.createdAt).toLocaleString()}</p>
                    {item.expiresAt && (
                      <p><strong>Expires:</strong> {new Date(item.expiresAt).toLocaleString()}</p>
                    )}
                    <p className="pending-token"><strong>Token:</strong> {item.token}</p>
                  </div>
                  <div className="pending-actions">
                    <button onClick={() => handleAccept(item.token)}>Accept</button>
                    <button onClick={() => handleReject(item.token)}>Reject</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {result && (
            <div className="card">
              <h3>Result</h3>
              <p><strong>Winner:</strong> {result.winnerName}</p>
              <p><strong>Loser:</strong> {result.loserName}</p>
              <p><strong>Rounds:</strong> {result.rounds}</p>
              <p><strong>Winner HP:</strong> {result.winnerRemainingHealth} | <strong>Loser HP:</strong> {result.loserRemainingHealth}</p>
              {result.goldGained != null && (
                <p><strong>Gold gained:</strong> {result.goldGained}{result.loserGoldLost ? ` (loser lost ${result.loserGoldLost})` : ''}</p>
              )}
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

      {view === VIEWS.CHARACTER_SHEET && (
        <section className="character-view">
          <div className="character-tabs">
            <button
              className={characterTab === 'stats' ? 'active' : ''}
              onClick={() => setCharacterTab('stats')}
            >
              Stats
            </button>
            <button
              className={characterTab === 'inventory' ? 'active' : ''}
              onClick={() => setCharacterTab('inventory')}
            >
              Inventory
            </button>
          </div>
          <CharacterSheet
            character={selectedCharacter || user?.player?.characters?.[0]}
            readOnly={selectedCharacter !== null}
            onAllocate={handleAllocateStat}
            onReset={handleResetStats}
            tab={characterTab}
          />
          {!selectedCharacter && characterTab === 'inventory' && (
            <Inventory get={get} post={post} user={user} onCharacterUpdated={updateCharacter} />
          )}
        </section>
      )}

      {view === VIEWS.LEADERBOARD && (
        <section>
          <Leaderboard token={token} onSelect={handleSelectFromLeaderboard} />
        </section>
      )}

      {view === VIEWS.STORE && (
        <Store get={get} post={post} user={user} onUserUpdated={refreshUser} />
      )}

      </main>
      {user && (
        <nav className="bottom-nav">
          <div className="bottom-nav-inner">
            {SECTIONS.map(s => (
              <button
                key={s.view}
                className={view === s.view ? 'active' : ''}
                onClick={() => { setSelectedCharacter(null); setView(s.view); setError(null) }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

export default App
