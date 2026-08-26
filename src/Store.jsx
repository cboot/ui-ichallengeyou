import { useEffect, useState } from 'react'

function Store({ get, post, user, onUserUpdated }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    loadStore()
  }, [])

  async function loadStore() {
    setLoading(true)
    setError(null)
    try {
      const data = await get('/api/store')
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function buy(masterId, name) {
    setLoading(true)
    setError(null)
    setMessage(null)
    try {
      const item = await post('/api/store/buy', { masterId })
      setMessage(`Bought ${item.master.name} (${item.tier})`)
      onUserUpdated()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const gold = user?.player?.gold ?? 0

  return (
    <section className="store-view">
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      {loading && <p>Loading...</p>}
      <div className="store-grid">
        {items.map(item => (
          <div className="store-card" key={item.id}>
            <h3>{item.name}</h3>
            <p className="store-description">{item.description}</p>
            <p className="store-price">{item.price} gold</p>
            <p className="store-slots">Slots: {item.allowedSlots.join(', ')}</p>
            <button
              onClick={() => buy(item.id, item.name)}
              disabled={loading || gold < item.price}
            >
              Buy
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Store
