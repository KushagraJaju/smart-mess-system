// Demo login: pick a role. No real authentication.
import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import Picker from '../components/Picker.jsx'

export default function Login() {
  const { state, act } = useStore()
  const [studentId, setStudentId] = useState(state.session.studentId || state.students[0].id)

  return (
    <div className="login">
      <div className="login-hero">
        <div className="login-logo">🍔</div>
        <h1>SmartMess</h1>
        <p>Smart Mess Access &amp; Crowd Management System</p>
        <span className="sim-tag big">DEMO MODE · no real login · all data simulated</span>
      </div>

      <div className="login-cards">
        <div className="login-card">
          <div className="login-icon">🎓</div>
          <h2>Student</h2>
          <p>Check crowd levels, scan in, join the queue, pick a seat and run your dining timer.</p>
          <div className="field">
            <span>Sign in as demo student</span>
            <Picker
              ariaLabel="Demo student"
              searchable
              value={studentId}
              onChange={setStudentId}
              options={state.students.map((s) => ({
                value: s.id,
                label: `${s.name} · ${s.roll}`,
                hint: s.mealPlan !== 'Active' ? 'plan expired' : '',
                tone: 'red',
              }))}
            />
          </div>
          <button className="btn btn-red btn-block" onClick={() => act('LOGIN', { role: 'student', studentId })}>
            Enter as Student
          </button>
        </div>

        <div className="login-card">
          <div className="login-icon">🧑‍🍳</div>
          <h2>Mess Staff</h2>
          <p>Verify students at the gate, run the queue and counters, manage seats and watch the crowd.</p>
          <div className="login-spacer" />
          <button className="btn btn-yellow btn-block" onClick={() => act('LOGIN', { role: 'staff' })}>
            Enter as Staff
          </button>
        </div>

        <div className="login-card">
          <div className="login-icon">🛠️</div>
          <h2>Administrator</h2>
          <p>See the whole operation, charts and statistics, change capacities and reset the demo.</p>
          <div className="login-spacer" />
          <button className="btn btn-dark btn-block" onClick={() => act('LOGIN', { role: 'admin' })}>
            Enter as Admin
          </button>
        </div>
      </div>
      <p className="login-foot">Tip: data is saved in this browser (localStorage). Use Admin → Configuration → Reset to start over.</p>
    </div>
  )
}
