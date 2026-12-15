import { useStore } from '../../state/store.jsx'
import { getZones } from '../../state/selectors.js'
import FloorPlan, { SeatLegend } from '../../components/FloorPlan.jsx'
import { EntrancePanel, OccupancyCard } from '../../components/monitors.jsx'
import { Panel, ZoneGrid } from '../../components/ui.jsx'

export default function StudentCrowd() {
  const { state } = useStore()
  const zones = getZones(state)
  const calmest = [...zones].sort((a, b) => a.pct - b.pct)[0]
  const busiest = [...zones].sort((a, b) => b.pct - a.pct)[0]
  return (
    <>
      <OccupancyCard />
      <div className="tip-box">
        💡 Busiest right now: <strong>{busiest.code} {busiest.name}</strong> ({busiest.pct}%). Calmest: <strong>{calmest.code} {calmest.name}</strong> ({calmest.pct}%).
      </div>
      <ZoneGrid zones={zones} />
      <div className="grid-main-side">
        <Panel title="Live floor plan">
          <FloorPlan mode="view" myStudentId={state.session.studentId} />
          <SeatLegend />
        </Panel>
        <EntrancePanel />
      </div>
    </>
  )
}
