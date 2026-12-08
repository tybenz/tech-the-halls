import { useEffect, useRef, useState } from 'react'
import { balance, freshPlayers, loadPlayers, redeem, savePlayers, suggestions, tiers } from './game'
import type { Player, Tier } from './game'
import './index.css'

const number = (value: number) => String(value)

function App() {
  const [players, setPlayers] = useState(loadPlayers)
  const [selected, setSelected] = useState<number | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const player = selected === null ? null : players[selected]
  const remaining = player ? balance(player) : 0
  const ways = player && player.history.length > 0 ? suggestions(remaining) : []

  useEffect(() => { setSaveFailed(!savePlayers(players)) }, [players])
  useEffect(() => {
    if (editing !== null || resetting) {
      dialog.current?.showModal()
      input.current?.focus()
    } else dialog.current?.close()
  }, [editing, resetting])

  function updatePlayer(index: number, change: (p: Player) => Player) {
    setPlayers(current => current.map((p, i) => i === index ? change(p) : p))
  }

  function edit(index: number) {
    setEditing(index)
    setAmount(String(players[index].starting || ''))
    setError('')
  }

  function selectPlayer(index: number) {
    setSelected(index)
    setNotice('')
    if (players[index].starting === 0) edit(index)
  }

  function applyBalance(event: React.FormEvent) {
    event.preventDefault()
    const value = Number(amount)
    if (!amount.trim() || !Number.isInteger(value) || value < 0 || value > 99900 || value % 100 !== 0) {
      setError('Use steps of 100, up to 99900.')
      return
    }
    if (editing !== null) updatePlayer(editing, p => ({ ...p, starting: value, history: [] }))
    setEditing(null)
    setNotice('Starting balance saved.')
  }

  function deduct(tier: Tier) {
    if (selected === null || !player) return
    updatePlayer(selected, p => redeem(p, tier))
    setNotice(`Tier ${tier} redeemed.`)
  }

  function closeDialog() {
    setEditing(null)
    setResetting(false)
  }

  return (
    <div className="app">
      {saveFailed && <p className="storage-warning" role="alert">Unable to save. Keep this tab open.</p>}
      {!player ? (
        <main className="dashboard">
          <img className="logo" src={`${import.meta.env.BASE_URL}tech-the-halls.svg`} alt="Tech the Halls" />
          <h1>Players</h1>
          <div className="player-list">
            {players.map((p, i) => (
              <button className="player-button" key={p.name} onClick={() => selectPlayer(i)} aria-label={`Open ${p.name}'s calculator, ${number(balance(p))} credits remaining`}>
                <span>{p.name}</span>
                <span className={`player-balance${p.starting ? ' number' : ''}`}>{p.starting ? number(balance(p)) : 'Set balance'}</span>
              </button>
            ))}
          </div>
          <button className="reset-button" onClick={() => setResetting(true)}>Reset game</button>
        </main>
      ) : (
        <main className="calculator">
          <header className="calculator-header">
            <button className="plain-button" onClick={() => setSelected(null)}>Players</button>
            <h1>{player.name}</h1>
            <button className="plain-button" onClick={() => edit(selected!)} aria-label="Edit starting balance">Edit</button>
          </header>
          <section className="balance-stage" aria-label="Remaining credits">
            <p>Remaining</p>
            <div className="big-balance" aria-live="polite" aria-atomic="true">{number(remaining)}</div>
          </section>
          <div className="suggestions-slot">
            {ways.length > 0 && <aside className="suggestions" aria-label="Ways to spend the remainder">
            {ways.map((way, i) => (
              <p className="combination" key={i}>
                {way.counts.flatMap((count, index) =>
                  Array.from({ length: count }, (_, giftIndex) => {
                    const tier = tiers[index].name
                    const rounded = tier === 'D' && way.bonus > 0 && giftIndex === count - 1
                    return (
                      <span className="combination-gift" key={`${tier}-${giftIndex}`} aria-label={rounded ? 'D, rounded up' : tier}>
                        <span className={`tier-badge tier-${tier}${rounded ? ' tier-badge-rounded' : ''}`} aria-hidden="true">{tier}</span>
                      </span>
                    )
                  })
                )}
              </p>
            ))}
            </aside>}
          </div>
          <div className="keypad" aria-label="Redeem by tier">
            {tiers.map(tier => {
              const roundup = tier.name === 'D' && (remaining === 100 || remaining === 200)
              return (
                <button key={tier.name} className={`tier tier-${tier.name}`} disabled={remaining < tier.cost && !roundup} onClick={() => deduct(tier.name)} aria-label={`Redeem ${tier.name} tier for ${roundup ? remaining : tier.cost} credits${roundup ? ', final gift round-up' : ''}`}>
                  <span className="tier-letter">{tier.name}</span>
                  <span className="tier-cost">−{number(roundup ? remaining : tier.cost)}</span>
                  {roundup && <span className="roundup-label">Round up</span>}
                </button>
              )
            })}
            <button className="undo" disabled={!player.history.length} onClick={() => {
              updatePlayer(selected!, p => ({ ...p, history: p.history.slice(0, -1) }))
              setNotice('Last gift undone.')
            }}>Undo</button>
          </div>

        </main>
      )}
      <span role="status" className="sr-only">{notice}</span>
      <dialog ref={dialog} aria-label={editing !== null ? 'Set starting balance' : 'Reset game'} onCancel={closeDialog} onClick={e => { if (e.target === dialog.current) closeDialog() }}>
        {editing !== null ? (
          <form onSubmit={applyBalance}>
            <h2>{players[editing].name}</h2>
            <label htmlFor="starting">Starting credits</label>
            <input ref={input} id="starting" type="number" min="0" max="99900" step="100" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} required />
            {players[editing].history.length > 0 && <p className="edit-warning">Saving clears this player’s redemptions.</p>}
            {error && <p role="alert" className="error">{error}</p>}
            <div className="dialog-actions"><button type="button" className="secondary" onClick={closeDialog}>Cancel</button><button className="primary" type="submit">Save</button></div>
          </form>
        ) : (
          <div>
            <h2>Reset all players?</h2>
            <div className="dialog-actions"><button className="secondary" onClick={closeDialog}>Cancel</button><button className="primary danger" onClick={() => { setPlayers(freshPlayers()); closeDialog(); setNotice('Game reset.') }}>Reset</button></div>
          </div>
        )}
      </dialog>
    </div>
  )
}

export default App
