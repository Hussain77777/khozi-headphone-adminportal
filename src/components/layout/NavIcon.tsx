import { memo } from 'react'

type IconName = 'dashboard' | 'families' | 'headphones' | 'recovery' | 'support' | 'notifications' | 'data' | 'team' | 'activity' | 'menu'

const paths: Record<IconName, string> = {
  dashboard: 'M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z',
  families: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 19v-1a3.5 3.5 0 0 0-2.6-3.4M16.2 4.2a3.5 3.5 0 0 1 0 6.6',
  headphones: 'M4 13v3a2 2 0 0 0 2 2h1v-7H6a2 2 0 0 0-2 2Zm16 0v3a2 2 0 0 1-2 2h-1v-7h1a2 2 0 0 1 2 2ZM4 13a8 8 0 0 1 16 0',
  recovery: 'M8 11V8a4 4 0 1 1 8 0v3M7 11h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z',
  support: 'M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  notifications: 'M6 16h12l-1.2-2.2A6 6 0 0 1 16 11V9a4 4 0 1 0-8 0v2a6 6 0 0 1-.8 2.8L6 16Zm4 2a2 2 0 0 0 4 0',
  data: 'M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z',
  team: 'M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5 19v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1',
  activity: 'M8 7h11M8 12h11M8 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01',
  menu: 'M4 7h16M4 12h16M4 17h16'
}

function NavIcon({ name }: { name: IconName }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export default memo(NavIcon)
export type { IconName }
