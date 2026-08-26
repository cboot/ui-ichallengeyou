import { useEffect, useMemo, useRef, useState } from 'react'

const TURN_MS = 2000
const STRIKE_MS = 1000

function hpColor(ratio) {
  if (ratio > 0.6) return '#22c55e'
  if (ratio > 0.3) return '#eab308'
  return '#ef4444'
}

function Side({ name, side, isAttacker, isPlaying, roundIndex, hp, max, hitDamage }) {
  if (!name) return null
  const value = Math.max(0, hp ?? max ?? 0)
  const safeMax = max || 1
  const ratio = Math.min(1, value / safeMax)
  const color = hpColor(ratio)
  const shapeClass = side === 'left' ? 'circle' : 'square'
  const attackClass = isAttacker && isPlaying
    ? side === 'left' ? 'attacking-right' : 'attacking-left'
    : ''
  const shapeKey = isAttacker ? `${side}-${roundIndex}-${isPlaying}` : side

  return (
    <div className={`combatant-side ${side}`}>
      <div className="combatant-name">{name}</div>
      <div className="hp-bar-wrap">
        <div className="hp-text">
          <span>HP</span>
          <span>{value} / {max}</span>
        </div>
        <div className="hp-bar">
          <div
            className="hp-fill"
            style={{ width: `${Math.round(ratio * 100)}%`, backgroundColor: color }}
          />
        </div>
      </div>
      <div className="shape-arena">
        <div
          key={shapeKey}
          className={`shape ${shapeClass} ${attackClass}`}
        />
        {hitDamage != null && (
          <div key={`pop-${roundIndex}`} className="damage-popup">
            -{hitDamage}
          </div>
        )}
      </div>
    </div>
  )
}

export default function CombatReplay({ report, onClose, onFinished }) {
  const [roundIndex, setRoundIndex] = useState(0)
  const [hpByName, setHpByName] = useState({})
  const [isPlaying, setIsPlaying] = useState(false)
  const [isFinished, setIsFinished] = useState(false)
  const [hit, setHit] = useState(null)
  const hitTimer = useRef(null)
  const finishedRef = useRef(false)

  const { rounds, leftName, rightName, maxHp, initialHp } = useMemo(() => {
    if (!report?.roundDetails?.length) {
      return {
        rounds: [],
        leftName: '',
        rightName: '',
        maxHp: {},
        initialHp: {},
      }
    }

    const rs = report.roundDetails
    const hp = {}
    const max = {}

    for (const r of rs) {
      if (!(r.attacker in hp)) {
        hp[r.attacker] = r.attackerHealth
        max[r.attacker] = r.attackerHealth
      }
      if (!(r.defender in hp)) {
        const before = r.defenderHealth + r.damage
        hp[r.defender] = before
        max[r.defender] = before
      }

      hp[r.attacker] = r.attackerHealth
      max[r.attacker] = Math.max(max[r.attacker], r.attackerHealth)
      hp[r.defender] = r.defenderHealth
      max[r.defender] = Math.max(max[r.defender], r.defenderHealth)
    }

    const leftName = rs[0].attacker
    const rightName = rs[0].defender

    return {
      rounds: rs,
      leftName,
      rightName,
      maxHp: max,
      initialHp: { ...max },
    }
  }, [report])

  useEffect(() => {
    if (report?.id) {
      setRoundIndex(0)
      setHpByName(initialHp)
      setIsFinished(false)
      setIsPlaying(true)
      setHit(null)
      finishedRef.current = false
    }
  }, [report?.id, initialHp])

  useEffect(() => {
    if (!isPlaying || isFinished) return
    if (roundIndex >= rounds.length) {
      if (rounds.length > 0) {
        setIsFinished(true)
        setIsPlaying(false)
        if (!finishedRef.current) {
          finishedRef.current = true
          onFinished?.()
        }
      }
      return
    }

    const round = rounds[roundIndex]

    const damageTimer = setTimeout(() => {
      setHpByName(prev => ({
        ...prev,
        [round.attacker]: round.attackerHealth,
        [round.defender]: round.defenderHealth,
      }))

      if (hitTimer.current) clearTimeout(hitTimer.current)
      setHit({ name: round.defender, damage: round.damage })
      hitTimer.current = setTimeout(() => setHit(null), 600)
    }, STRIKE_MS)

    const nextTimer = setTimeout(() => {
      setRoundIndex(i => i + 1)
    }, TURN_MS)

    return () => {
      clearTimeout(damageTimer)
      clearTimeout(nextTimer)
      if (hitTimer.current) clearTimeout(hitTimer.current)
    }
  }, [isPlaying, isFinished, roundIndex, rounds])

  const currentRound = rounds[roundIndex]
  const attackerName = currentRound?.attacker ?? null
  const isDone = isFinished || roundIndex >= rounds.length

  function currentHp(name) {
    const max = maxHp[name] || 1
    const value = Math.max(0, hpByName[name] ?? max)
    return { value, max, ratio: Math.min(1, value / max) }
  }


  function togglePlay() {
    if (isFinished) {
      setRoundIndex(0)
      setHpByName(initialHp)
      setIsFinished(false)
      setIsPlaying(true)
      setHit(null)
    } else {
      setIsPlaying(p => !p)
    }
  }

  function restart() {
    setRoundIndex(0)
    setHpByName(initialHp)
    setIsFinished(false)
    setIsPlaying(true)
    setHit(null)
  }

  const playLabel = isFinished
    ? 'Play again'
    : isPlaying
    ? 'Pause'
    : roundIndex === 0
    ? 'Play'
    : 'Resume'

  const leftHp = currentHp(leftName)
  const rightHp = currentHp(rightName)

  return (
    <div className="combat-replay">
      <div className="replay-status">
        {isDone ? (
          <span className="winner-text">Winner: {report.winnerName}</span>
        ) : (
          <span>Turn {roundIndex + 1} of {rounds.length}</span>
        )}
      </div>

      {isDone && report.goldGained != null && (
        <div className="rewards-bar">
          <span>Gold: {report.goldGained}</span>
          {report.loserGoldLost ? <span>Loser gold lost: {report.loserGoldLost}</span> : null}
          <span>XP: {report.experienceGained}</span>
        </div>
      )}

      <div className="combat-arena">
        <Side
          name={leftName}
          side="left"
          isAttacker={attackerName === leftName}
          isPlaying={isPlaying}
          roundIndex={roundIndex}
          hp={leftHp.value}
          max={leftHp.max}
          hitDamage={hit?.name === leftName ? hit.damage : null}
        />
        <div className="vs-divider">VS</div>
        <Side
          name={rightName}
          side="right"
          isAttacker={attackerName === rightName}
          isPlaying={isPlaying}
          roundIndex={roundIndex}
          hp={rightHp.value}
          max={rightHp.max}
          hitDamage={hit?.name === rightName ? hit.damage : null}
        />
      </div>

      <div className="attack-log">
        {isDone ? (
          <span>
            {report.winnerName} defeated {report.loserName}
          </span>
        ) : currentRound ? (
          <span>
            Turn {roundIndex + 1}: {currentRound.attacker}{' '}
            {currentRound.skillName ? `uses ${currentRound.skillName}` : 'attacks'}{' '}
            {currentRound.defender} for {currentRound.damage} damage
          </span>
        ) : null}
      </div>

      <div className="replay-controls">
        <button onClick={togglePlay} disabled={rounds.length === 0}>
          {playLabel}
        </button>
        <button onClick={restart} disabled={rounds.length === 0}>
          Restart
        </button>
        {onClose && <button onClick={onClose}>Close</button>}
      </div>
    </div>
  )
}
