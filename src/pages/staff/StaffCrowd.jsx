import { useStore } from '../../state/store.jsx'
import { getZones } from '../../state/selectors.js'
import { CrowdSimControls, EntrancePanel, OccupancyCard, SensorPanel } from '../../components/monitors.jsx'
import { Panel, ZoneGrid, ZoneTable } from '../../components/ui.jsx'

export default function StaffCrowd() {
  const { state, act } = useStore()

  const controls = (zone) => (
    <div className="zone-controls">
      <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: zone.id, delta: -5 })}>−5</button>
      <span className="small muted">simulate</span>
      <button className="btn btn-sm btn-ghost" onClick={() => act('ZONE_ADJUST', { zone: zone.id, delta: 5 })}>+5</button>
    </div>
  )

  return (
    <>
      <OccupancyCard />
      <Panel title="Zone hierarchy · live status" subtitle="Z01 to Z04 together make up the whole mess floor plan">
        <ZoneTable zones={getZones(state)} />
      </Panel>
      <h3 className="section-title">Zone-wise crowd monitoring</h3>
      <ZoneGrid zones={getZones(state)} renderControls={controls} />
      <div className="legend crowd-legend">
        <span><i className="level-bg-low" /> Low &lt; 40%</span>
        <span><i className="level-bg-moderate" /> Moderate 40–69%</span>
        <span><i className="level-bg-high" /> High 70–89%</span>
        <span><i className="level-bg-critical" /> Critical ≥ 90%</span>
      </div>
      <div className="grid-2">
        <CrowdSimControls />
        <EntrancePanel controls />
      </div>
      <SensorPanel />
    </>
  )
}
