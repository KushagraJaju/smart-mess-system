// Everything about the currently signed-in demo student.
import { useStore } from '../../state/store.jsx'
import { activeTicketOf, latestTicketOf, seatOf, studentById } from '../../state/selectors.js'

export function useMe() {
  const { state, act } = useStore()
  const me = studentById(state, state.session.studentId)
  return {
    state,
    act,
    me,
    entry: state.inside[me.id] || null,
    ticket: activeTicketOf(state, me.id) || null,
    lastTicket: latestTicketOf(state, me.id) || null,
    seat: seatOf(state, me.id) || null,
  }
}
