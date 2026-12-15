import { useStore } from '../../state/store.jsx'
import { getZones } from '../../state/selectors.js'
import FloorPlan, { SeatLegend } from '../../components/FloorPlan.jsx'
import { EntrancePanel, OccupancyCard } from '../../components/monitors.jsx'
import { Panel, ZoneGrid, ZoneTable } from '../../components/ui.jsx'

export default function AdminFloor() {
  const { state } = useStore()
  return (
    <>
      <OccupancyCard />
      <div className="grid-main-side">
        <Panel title="Live cafeteria floor plan" subtitle="Read-only view. Updates instantly as students and staff act.">
          <FloorPlan mode="view" />
          <SeatLegend />
        </Panel>
        <EntrancePanel />
      </div>
      <Panel title="Zone hierarchy" subtitle="The four zones together form the complete mess floor plan. Capacities are set in Configuration.">
        <ZoneTable zones={getZones(state)} />
      </Panel>
      <ZoneGrid zones={getZones(state)} />
    </>
  )
}
