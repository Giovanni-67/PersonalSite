import { useSyncExternalStore } from 'react'

const query = window.matchMedia('(max-width: 720px)')
function subscribe(update) {
  query.addEventListener('change', update)
  return () => query.removeEventListener('change', update)
}
export default function usePhone() {
  return useSyncExternalStore(subscribe, () => query.matches)
}
