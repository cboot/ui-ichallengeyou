import { useState } from 'react'
import CombatReplay from './CombatReplay'

function Training({ post, user, onUserUpdated }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const character = user?.player?.characters?.[0]
  const trainingCount = user?.player?.trainingCount ?? 0
  const maxTraining = 5
  const remaining = Math.max(0, maxTraining - trainingCount)

  async function train() {
    if (!character) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await post('/api/combats/training', { characterId: character.id })
      setResult(data)
      onUserUpdated()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="training-view">
      <p className="training-gold">Your gold: <strong>{user?.player?.gold ?? 0}</strong></p>
      <p className="training-remaining">
        Daily training attempts remaining: <strong>{remaining}</strong> / {maxTraining}
      </p>
      {error && <p className="error">{error}</p>}
      <button onClick={train} disabled={loading || remaining === 0}>
        {loading ? 'Training...' : 'Train'}
      </button>
      {result && (
        <div className="training-result card">
          <h3>Result</h3>
          <p><strong>Winner:</strong> {result.winnerName}</p>
          <p><strong>Loser:</strong> {result.loserName}</p>
          <p><strong>Rounds:</strong> {result.rounds}</p>
          <p><strong>Gold gained:</strong> {result.goldGained}</p>
          <p><strong>XP gained:</strong> {result.experienceGained}</p>
          <h4>Replay</h4>
          <CombatReplay report={{ ...result, id: result.combatReportId }} />
        </div>
      )}
    </div>
  )
}

export default Training
