import { useState } from 'react'
import { useAppData } from './lib/store'
import { Onboarding } from './components/Onboarding'
import { Dashboard } from './components/Dashboard'
import { SOSOverlay } from './components/sos/SOSOverlay'

export default function App() {
  const { data, update, reset } = useAppData()
  const [sos, setSos] = useState(false)

  if (!data.profile) {
    return <Onboarding onDone={(profile) => update((d) => ({ ...d, profile }))} />
  }

  return (
    <>
      <Dashboard
        data={data}
        onSOS={() => setSos(true)}
        onSlip={(reason) =>
          update((d) => {
            const now = Date.now()
            const streak = now - d.profile!.quitAt
            return {
              ...d,
              slips: [...d.slips, { at: now, reason }],
              bestStreak: Math.max(d.bestStreak ?? 0, streak),
              profile: { ...d.profile!, quitAt: now },
            }
          })
        }
        onReset={reset}
        onSeenAchievements={(ids) => update((d) => ({ ...d, achievements: ids }))}
      />
      {sos && (
        <SOSOverlay
          data={data}
          onClose={() => setSos(false)}
          onComplete={(source) => {
            update((d) => ({ ...d, cravings: [...d.cravings, { at: Date.now(), source }] }))
            setSos(false)
          }}
        />
      )}
    </>
  )
}
