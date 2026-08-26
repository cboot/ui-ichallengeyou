const BASE_XP = 100
const GROWTH = 1.5

function xpThreshold(level) {
  return Math.round(BASE_XP * (Math.pow(GROWTH, level - 1) - 1) / (GROWTH - 1))
}

const TIER_STYLES = {
  COMMON: '#9ca3af',
  GOOD: '#22c55e',
  RARE: '#3b82f6',
  EPIC: '#a855f7',
  LEGENDARY: '#f59e0b',
}

const SLOTS = [
  { key: 'leftEarring', label: 'L. Earring', area: 'left-earring' },
  { key: 'head', label: 'Head', area: 'head' },
  { key: 'rightEarring', label: 'R. Earring', area: 'right-earring' },
  { key: 'leftHand', label: 'Left hand', area: 'left-hand' },
  { key: 'twoHands', label: 'Two hands', area: 'two-hands' },
  { key: 'necklace', label: 'Necklace', area: 'necklace' },
  { key: 'rightHand', label: 'Right hand', area: 'right-hand' },
  { key: 'arms', label: 'Arms', area: 'arms' },
  { key: 'chest', label: 'Chest', area: 'chest' },
  { key: 'legs', label: 'Legs', area: 'legs' },
  { key: 'hands', label: 'Hands', area: 'hands' },
  { key: 'leftRing', label: 'L. Ring', area: 'left-ring' },
  { key: 'rightRing', label: 'R. Ring', area: 'right-ring' },
  { key: 'boots', label: 'Boots', area: 'boots' },
]

const ATTRIBUTE_ORDER = [
  { key: 'strength', label: 'Strength' },
  { key: 'agility', label: 'Agility' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'vitality', label: 'Vitality' },
  { key: 'luck', label: 'Luck' },
]

const DERIVED_STAT_ORDER = [
  { key: 'attack', label: 'Attack' },
  { key: 'defense', label: 'Defense' },
  { key: 'speed', label: 'Speed' },
  { key: 'maxHealth', label: 'Max Health' },
  { key: 'criticalChance', label: 'Crit Chance' },
  { key: 'criticalDamage', label: 'Crit Damage' },
  { key: 'evasion', label: 'Evasion' },
  { key: 'parry', label: 'Parry' },
  { key: 'energy', label: 'Energy' },
  { key: 'magicPower', label: 'Magic Power' },
]

function formatAttribute(name) {
  if (!name) return ''
  return String(name)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())
}

function ItemCard({ item }) {
  const tier = item?.tier || 'COMMON'
  const color = TIER_STYLES[tier] || TIER_STYLES.COMMON

  return (
    <div className="item-card" style={{ borderColor: color }}>
      <div className="item-name" style={{ color }}>
        {item.master?.name || 'Unknown item'}
      </div>
      <div className="item-tier">{tier}</div>
      {item.stats?.length > 0 && (
        <ul className="item-stats">
          {item.stats.map((s, i) => (
            <li key={i}>
              {formatAttribute(s.statType)} +{s.value}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function CharacterSheet({ character, readOnly = false, onAllocate, onReset, tab = 'stats' }) {
  if (!character) {
    return <p className="error">No character found.</p>
  }

  const attributes = character.statistics || {}
  const derivedStats = character.stats || {}
  const level = attributes.level || 1
  const exp = attributes.experience || 0
  const currentThreshold = xpThreshold(level)
  const nextThreshold = xpThreshold(level + 1)
  const progress =
    nextThreshold > currentThreshold
      ? Math.min(1, Math.max(0, (exp - currentThreshold) / (nextThreshold - currentThreshold)))
      : 0

  const unspentPoints = attributes.unspentStatPoints || 0
  const hasAllocatedStats = ATTRIBUTE_ORDER.some(stat => (attributes[stat.key] || 0) > 0)

  return (
    <div className={`character-sheet${readOnly ? ' read-only' : ''}`}>
      <div className="character-header">
        <h3>{character.name}</h3>
        {character.characterClass && (
          <span className="class-badge">{character.characterClass}</span>
        )}
        {readOnly && (
          <span className="view-only-badge">View only</span>
        )}
      </div>

      {tab !== 'inventory' && (
        <div className="level-panel">
          <div className="level-badge">
            <span className="level-label">Lv.</span>
            <span className="level-value">{level}</span>
          </div>
          <div className="exp-bar-wrap">
            <div className="exp-info">
              <span>Experience</span>
              <span>
                {exp.toLocaleString()} / {nextThreshold.toLocaleString()} XP
              </span>
            </div>
            <div className="exp-bar">
              <div
                className="exp-fill"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="equipment-panel">
          <h4>Equipment</h4>
          <div className="equipment-grid">
            {SLOTS.map(slot => {
              const item = character[slot.key]
              return (
                <div
                  key={slot.key}
                  className={`equipment-slot${item ? ' filled' : ''}`}
                  style={{ gridArea: slot.area }}
                >
                  <div className="slot-label">{slot.label}</div>
                  {item ? <ItemCard item={item} /> : <div className="empty-slot">Empty</div>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div className="attributes-panel">
          <h4>Derived Stats</h4>
      <div className="stats-grid">
        {DERIVED_STAT_ORDER.map(stat => (
          <div key={stat.key} className="stat-card">
            <span className="stat-label">{stat.label}</span>
            <span className="stat-value">{derivedStats[stat.key] ?? 0}</span>
          </div>
        ))}
      </div>

      <h4>Attributes</h4>
      <div className="stats-grid">
        {ATTRIBUTE_ORDER.map(stat => (
          <div key={stat.key} className="stat-card">
            <span className="stat-label">{stat.label}</span>
            <span className="stat-value">{attributes[stat.key] ?? 0}</span>
            {onAllocate && !readOnly && (
              <button
                className="allocate-button"
                onClick={() => onAllocate(character.id, stat.key.toUpperCase())}
                disabled={unspentPoints <= 0}
                title={unspentPoints > 0 ? `Spend 1 point on ${stat.label}` : 'No unspent points'}
              >
                +1
              </button>
            )}
          </div>
        ))}
      </div>

      {derivedStats.skills?.length > 0 && (
        <div className="skills-list">
          <h4>Equipped Skills</h4>
          <ul className="item-stats">
            {derivedStats.skills.map((skill, i) => (
              <li key={i}>
                {skill.name} — damage {skill.damage} (cd {skill.cooldown})
                {skill.scalingAttribute && `, scales with ${formatAttribute(skill.scalingAttribute)}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="stat-points-panel">
        <p className="unspent-points">
          Unspent stat points: <strong>{unspentPoints}</strong>
        </p>
        {onReset && !readOnly && (
          <button
            className="reset-stats-button"
            onClick={() => onReset(character.id)}
            disabled={!hasAllocatedStats}
            title={hasAllocatedStats ? 'Reallocate all spent stat points' : 'No stat points spent'}
          >
            Reset stat points
          </button>
        )}
      </div>
    </div>
  )}
    </div>
  )
}
