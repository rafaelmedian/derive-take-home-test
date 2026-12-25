/** Example profiles, by example account. The real app would use the name and picture people set. */
const PROFILES: Record<string, { name: string; photo?: string }> = {
  guest: { name: 'New account' },
  newcomer: { name: 'firstlight', photo: '/avatars/newcomer.jpg' },
  trader: { name: 'nightdesk', photo: '/avatars/trader.jpg' },
  owner: { name: 'longhold', photo: '/avatars/owner.jpg' },
  whale: { name: 'bookside', photo: '/avatars/whale.jpg' },
}
export const profile = (pid: string) => PROFILES[pid] ?? PROFILES.guest
