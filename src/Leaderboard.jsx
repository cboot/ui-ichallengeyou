import { useEffect, useState } from 'react'

const SORT_OPTIONS = [
  { key: 'LEVEL', label: 'Highest level' },
  { key: 'BATTLES', label: 'Most battles' },
  { key: 'WINS', label: 'Most wins' },
  { key: 'WIN_RATE', label: 'Best win rate' },
]

const PAGE_SIZE = 10

function formatPercent(value) {
  return `${value.toFixed(2)}%`
}

export default function Leaderboard({ token, onSelect }) {
  const [sort, setSort] = useState('LEVEL')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!token) {
      setData(null)
      return
    }
    setLoading(true)
    setError(null)
    fetch(`/api/leaderboard?sort=${sort}&page=${page}&size=${PAGE_SIZE}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async res => {
        if (!res.ok) {
          const text = await res.text()
          throw new Error(`${res.status}: ${text}`)
        }
        return res.json()
      })
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [sort, page, token])

  function changeSort(next) {
    setSort(next)
    setPage(0)
  }

  return (
    <div className="leaderboard">
      <div className="leaderboard-controls">
        {SORT_OPTIONS.map(option => (
          <button
            key={option.key}
            className={sort === option.key ? 'active' : ''}
            onClick={() => changeSort(option.key)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {data && (
        <>
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Character</th>
                <th>Player</th>
                <th>Level</th>
                <th>XP</th>
                <th>Battles</th>
                <th>Wins</th>
                <th>Win rate</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((entry, i) => (
                <tr
                  key={entry.id}
                  className="leaderboard-row"
                  onClick={() => onSelect && onSelect(entry)}
                >
                  <td>{data.number * data.size + i + 1}</td>
                  <td>{entry.name}</td>
                  <td>{entry.playerName}</td>
                  <td>{entry.level}</td>
                  <td>{entry.experience.toLocaleString()}</td>
                  <td>{entry.battlesFought}</td>
                  <td>{entry.battlesWon}</td>
                  <td>{formatPercent(entry.winRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="leaderboard-paging">
            <button
              disabled={page <= 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>
              Page {data.number + 1} of {data.totalPages}
            </span>
            <button
              disabled={!data || page >= data.totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  )
}
