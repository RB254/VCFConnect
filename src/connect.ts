import { createClient } from '@supabase/supabase-js'
import { projectId, publicAnonKey } from '../utils/supabase/info'

export const db = createClient(
  import.meta.env.VITE_SUPABASE_URL || `https://${projectId}.supabase.co`,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || publicAnonKey,
)

export type EventItem = { id: string; title: string; category: string; venue: string; starts_at: string; deadline?: string | null; capacity?: number | null; description: string; image_key: string; status?: string; department_id?: string | null }
export type Announcement = { id: string; title: string; body: string; created_at: string }
export type Department = { id: string; name: string; description: string }
export type Activity = { id: string; title: string; description: string }
export type Profile = { full_name: string; interests: string; talents: string; preferred_activities: string }
export type Role = 'member' | 'department_leader' | 'youth_leader' | 'admin'

const relative = (weekday: number, weeks = 0) => {
  const now = new Date()
  const day = new Date(now.getTime() + 3 * 3600000).getUTCDay()
  now.setUTCDate(now.getUTCDate() + ((weekday - day + 7) % 7 || 7) + 7 * weeks)
  now.setUTCHours(14, 0, 0, 0)
  return now.toISOString()
}
export const sampleEvents: EventItem[] = [
  { id: 'vibe-night', title: 'VCF Vibe Night', category: 'Worship', venue: 'Main Hall', starts_at: relative(5), image_key: 'worship', description: 'An evening of live worship, honest conversations and good company. Come as you are.' },
  { id: 'sports-day', title: 'Youth Sports Day', category: 'Sports', venue: 'Community Grounds', starts_at: relative(6, 1), image_key: 'sports', description: 'Bring your trainers for football, team games and an afternoon outdoors.' },
  { id: 'outreach', title: 'Community Outreach', category: 'Outreach', venue: 'Community Centre', starts_at: relative(6, 2), image_key: 'impact', description: 'Spend an afternoon serving together and helping pack supplies for a local community initiative.' },
]
const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString()
export const sampleAnnouncements: Announcement[] = [
  { id: 'welcome', title: 'Welcome to VCF CONNECT!', body: 'Your new home for everything VCF Youth.', created_at: daysAgo(0) },
  { id: 'volunteers', title: 'Volunteer team sign-ups', body: 'Explore ways to serve and get involved.', created_at: daysAgo(2) },
  { id: 'camp', title: 'Youth camp is coming', body: 'Keep an eye out for the camp announcement.', created_at: daysAgo(5) },
]
export const sampleActivities: Activity[] = [
  {id: 'photo', title: 'The Good Around Us', description: 'This week, look for one small act of kindness and capture what it meant to you.'},
  {id: 'team', title: 'Bring Your A-Game', description: 'Try a new team sport or invite someone to play with you this week.'},
]
export const sampleDepartments: Department[] = [
  'Youth Leadership', 'Media and Communications', 'Worship and Creative Arts', 'Spiritual Development', 'Outreach and Evangelism', 'Career and Entrepreneurship', 'Events and Fellowship',
].map((name, i) => ({id: String(i), name, description: ['Support the youth ministry and its leaders.', 'Tell stories through media and design.', 'Make space for worship and creativity.', 'Grow in faith through study and reflection.', 'Serve and welcome the wider community.', 'Explore careers, skills and entrepreneurship.', 'Bring people together through youth events.'][i]}))
export const dateLabel = (iso: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', weekday: 'short' }) => new Intl.DateTimeFormat('en-KE', { ...options, timeZone: 'Africa/Nairobi' }).format(new Date(iso))
