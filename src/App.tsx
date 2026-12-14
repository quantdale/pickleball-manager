import { useEffect, useState } from 'react'
import './App.css'
import { ChampionshipPodium } from './reboot/components/ChampionshipPodium'
import { CourtsideLounge } from './reboot/components/CourtsideLounge'
import { LiveCourtArena } from './reboot/components/LiveCourtArena'
import { ResortReceiptModal } from './reboot/components/ResortReceiptModal'
import {
  launchConfetti,
  playMascotBoop,
  playPaddlePop,
  playShuffleChime,
} from './reboot/soundAndConfetti'
import {
  RESORT_THEMES,
  applyResortTheme,
  getThemeById,
  loadSavedTheme,
  type ResortThemeId,
} from './reboot/themes'
import { useClubState } from './reboot/useClubState'

type TabKey = 'arena' | 'lounge' | 'podium' | 'split'

const DINK_QUIPS = [
  'Stay out of the kitchen... unless you brought snacks! 🍍',
  'Soft hands win championships — give me a crisp third-shot drop! 🏓',
  'Sunscreen on, paddles up! Center Court is sizzling today! ☀️',
  'Remember: a lucky net cord still counts as pure skill! 😉',
  'Pet me again for +10% cross-court dink accuracy! ✨',
  'Who is buying the post-match mango smoothies? Check Club Split! 🥭',
]

export function App() {
  const club = useClubState()

  const [activeTab, setActiveTab] = useState<TabKey>('arena')
  const [themeId, setThemeId] = useState<ResortThemeId>(() => loadSavedTheme())
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [receiptModalOpen, setReceiptModalOpen] = useState(false)
  const [mascotLine, setMascotLine] = useState(
    'Welcome to Smash Club! Tap the giant scores on Center Court to start a rally! 🏓',
  )
  const [mascotBouncing, setMascotBouncing] = useState(false)
  const [petCount, setPetCount] = useState(0)

  const currentTheme = getThemeById(themeId)

  useEffect(() => {
    applyResortTheme(themeId)
  }, [themeId])

  const handleSelectTheme = (nextTheme: ResortThemeId) => {
    setThemeId(nextTheme)
    playPaddlePop(soundEnabled, 1.18)
    const themeObj = getThemeById(nextTheme)
    setMascotLine(
      nextTheme === 'night-stadium'
        ? 'Floodlights ON! Welcome to Night Lights Stadium! 🌙⚡'
        : `Vibe switched to ${themeObj.name}! ${themeObj.emoji}`,
    )
  }

  const handlePetMascot = () => {
    playMascotBoop(soundEnabled)
    setMascotBouncing(true)
    const nextCount = petCount + 1
    setPetCount(nextCount)
    setMascotLine(DINK_QUIPS[nextCount % DINK_QUIPS.length])
    if (nextCount % 5 === 0) {
      launchConfetti({ count: 36 })
    }
    window.setTimeout(() => setMascotBouncing(false), 520)
  }

  const handleSwitchTab = (tab: TabKey) => {
    setActiveTab(tab)
    playPaddlePop(soundEnabled, 1.04)
  }

  const handleReloadDemo = () => {
    club.loadDemoClub()
    playShuffleChime(soundEnabled)
    setMascotLine(
      'Sunday Sunshine Open Play restored! 8 players & 3 classic matches ready! 🌴',
    )
  }

  return (
    <div className="smashclub-app">
      {/* Sun-Drenched Resort Hero Banner */}
      <header className="resort-hero">
        <div
          className="resort-hero-backdrop"
          style={{ backgroundImage: `url(${currentTheme.heroImage})` }}
          aria-hidden="true"
        />
        <div className="resort-hero-scrim" aria-hidden="true" />

        <div className="resort-hero-inner">
          <div className="hero-top-controls">
            <div className="club-brand-pill">
              <span className="brand-ball">🎾</span>
              <span>SMASH CLUB</span>
              <span className="brand-divider">·</span>
              <span className="brand-sandbox">LOCAL CLUBHOUSE</span>
            </div>

            <div className="hero-utility-bar">
              {/* Theme Switcher */}
              <div className="theme-switcher" role="group" aria-label="Resort theme">
                {RESORT_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-pill-btn ${themeId === t.id ? 'active' : ''}`}
                    onClick={() => handleSelectTheme(t.id)}
                    title={t.tagline}
                  >
                    <span>{t.emoji}</span>
                    <span className="theme-pill-label">{t.shortLabel}</span>
                  </button>
                ))}
              </div>

              {/* Sound Toggle */}
              <button
                type="button"
                className={`icon-clay-btn ${soundEnabled ? 'is-on' : ''}`}
                onClick={() => {
                  const next = !soundEnabled
                  setSoundEnabled(next)
                  if (next) playPaddlePop(true, 1.2)
                }}
                title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              >
                {soundEnabled ? '🔊 SFX' : '🔇 Muted'}
              </button>

              {/* Quick Demo Reset */}
              <button
                type="button"
                className="icon-clay-btn"
                onClick={handleReloadDemo}
                title="Reset to Sunday Sunshine Open Play demo"
              >
                🌴 Demo
              </button>
            </div>
          </div>

          <div className="hero-main-row">
            <div className="hero-title-block">
              <span className="hero-session-badge">
                ☀️ {club.activeSession?.name ?? 'Resort Open Play'}
              </span>
              <h1>Smash Club</h1>
              <p className="hero-subtitle">
                {club.players.length} club members ·{' '}
                {club.activeSession?.games.length ?? 0} matches played · $
                {club.sessionSummary?.totalRent.toFixed(2) ?? '0.00'} court tab
              </p>
            </div>

            {/* Pettable Mascot Dink */}
            <div className="mascot-dock">
              <div className="mascot-speech-bubble" role="status">
                <span className="mascot-name-tag">DINK THE MASCOT</span>
                <p>{mascotLine}</p>
              </div>
              <button
                type="button"
                className={`mascot-avatar-btn ${mascotBouncing ? 'is-bouncing' : ''}`}
                onClick={handlePetMascot}
                title="Pet Dink for court wisdom!"
                aria-label="Pet Dink the pickleball mascot"
              >
                <img
                  src="/art/mascot_dink.jpg"
                  alt="Dink the Smash Club Mascot"
                  className="mascot-img"
                />
                <span className="mascot-pet-tag">Pet me!</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="resort-stage">
        {activeTab === 'arena' && (
          <LiveCourtArena
            players={club.players}
            liveCourt={club.liveCourt}
            soundEnabled={soundEnabled}
            onUpdateScore={club.updateLiveScore}
            onResetScore={club.resetLiveScore}
            onSwapSides={club.swapLiveSides}
            onUpdateSlots={club.setLiveSlots}
            onDraftMatch={club.draftBalancedMatch}
            onRecordGame={club.recordGame}
            onMascotSpeak={setMascotLine}
          />
        )}

        {activeTab === 'lounge' && (
          <CourtsideLounge
            players={club.players}
            sessions={club.sessions}
            activeSession={club.activeSession}
            soundEnabled={soundEnabled}
            onAddPlayer={club.addPlayer}
            onSetQueueStatus={club.setQueueStatus}
            onMagicMatchmaker={club.draftBalancedMatch}
            onGoToCourt={() => handleSwitchTab('arena')}
            onMascotSpeak={setMascotLine}
          />
        )}

        {activeTab === 'podium' && (
          <ChampionshipPodium
            players={club.players}
            sessions={club.sessions}
          />
        )}

        {activeTab === 'split' && (
          <ResortReceiptModal
            session={club.activeSession}
            summary={club.sessionSummary}
            soundEnabled={soundEnabled}
            onUpdateRent={club.updateSessionRent}
            onMascotSpeak={setMascotLine}
          />
        )}
      </main>

      {/* Optional Modal Receipt Preview */}
      {receiptModalOpen && (
        <ResortReceiptModal
          session={club.activeSession}
          summary={club.sessionSummary}
          soundEnabled={soundEnabled}
          isModal
          onClose={() => setReceiptModalOpen(false)}
          onUpdateRent={club.updateSessionRent}
          onMascotSpeak={setMascotLine}
        />
      )}

      {/* Floating Clay Resort Navigation Pill Bar */}
      <nav className="floating-resort-nav" aria-label="Primary clubhouse navigation">
        <button
          type="button"
          className={`nav-pill-item ${activeTab === 'arena' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('arena')}
        >
          <span className="nav-icon">🏓</span>
          <span className="nav-label">Court Arena</span>
        </button>
        <button
          type="button"
          className={`nav-pill-item ${activeTab === 'lounge' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('lounge')}
        >
          <span className="nav-icon">🌴</span>
          <span className="nav-label">Lounge &amp; Queue</span>
        </button>
        <button
          type="button"
          className={`nav-pill-item ${activeTab === 'podium' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('podium')}
        >
          <span className="nav-icon">🏆</span>
          <span className="nav-label">Podium</span>
        </button>
        <button
          type="button"
          className={`nav-pill-item ${activeTab === 'split' ? 'active' : ''}`}
          onClick={() => handleSwitchTab('split')}
        >
          <span className="nav-icon">🧾</span>
          <span className="nav-label">Club Split</span>
        </button>
      </nav>
    </div>
  )
}

export default App
