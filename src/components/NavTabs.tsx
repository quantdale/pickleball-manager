type NavView = 'session' | 'players' | 'leaderboard'

type NavTabsProps = {
  currentView: NavView
  onChange: (view: NavView) => void
  supabaseMode: boolean
}

const tabs: Array<{ id: NavView; label: string }> = [
  { id: 'session', label: 'Session' },
  { id: 'players', label: 'Players' },
  { id: 'leaderboard', label: 'Leaderboard' },
]

export function NavTabs({ currentView, onChange, supabaseMode }: NavTabsProps) {
  return (
    <nav className="nav-tabs">
      <div className="nav-tabs-inner">
        <div className="nav-tabs-brand">
          <span className="nav-brand-name">PaddleSession</span>
          {supabaseMode && (
            <span className="badge badge-cloud">Cloud</span>
          )}
        </div>
        <div className="nav-tabs-buttons">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={
                currentView === tab.id ? 'nav-tab nav-tab-active' : 'nav-tab'
              }
              onClick={() => onChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}

export type { NavView }
