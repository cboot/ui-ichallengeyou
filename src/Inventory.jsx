import { useEffect, useState } from 'react'

function Inventory({ get, post, user, onCharacterUpdated }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const mainCharacterId = user?.player?.characters?.[0]?.id
  const mainCharacterName = user?.player?.characters?.[0]?.name

  useEffect(() => {
    loadInventory()
  }, [])

  async function loadInventory() {
    setLoading(true)
    setError(null)
    try {
      const data = await get('/api/inventory')
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function equip(item) {
    if (!mainCharacterId) {
      setError('No character found')
      return
    }
    setLoading(true)
    setError(null)
    setMessage(null)
    try {
      const character = await post('/api/inventory/equip', { itemId: item.id, characterId: mainCharacterId })
      setMessage(`Equipped ${item.master.name} on ${mainCharacterName}`)
      onCharacterUpdated(character.id, character)
      await loadInventory()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="inventory-view">
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      {loading && <p>Loading...</p>}
      {items.length === 0 && !loading && <p className="empty-list">No items in inventory.</p>}
      <div className="inventory-list">
        {items.map(item => (
          <div className="inventory-card" key={item.id}>
            <h3>{item.master.name}</h3>
            <p className="item-tier">{item.tier}</p>
            <ul className="item-stats">
              {item.stats.map((stat, i) => (
                <li key={i}>{stat.statType}: {stat.value}</li>
              ))}
            </ul>
            <button onClick={() => equip(item)} disabled={loading || !mainCharacterId}>
              Equip
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Inventory
