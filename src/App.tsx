import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ArrowDownRight, ArrowLeft, ArrowRight, Bell, BookOpen, CalendarDays, ChevronDown, ChevronRight, CircleHelp, Clock3, Flame, House, LayoutDashboard, MapPin, Megaphone, Menu, ShieldCheck, Sparkles, UserRound, UsersRound, X, Zap } from 'lucide-react'
import { db, dateLabel, sampleActivities, sampleAnnouncements, sampleDepartments, sampleEvents, type Activity, type Announcement, type Department, type EventItem, type Profile, type Role } from './connect'
import Leadership from './Leadership'

type Page = 'home' | 'events' | 'vibe' | 'community' | 'profile' | 'announcements' | 'departments' | 'privacy' | 'leadership' | 'welcome' | 'faith'
const primary = [
  { id: 'home', label: 'Home', icon: House }, { id: 'events', label: 'Events', icon: CalendarDays }, { id: 'vibe', label: 'VCF Vibe', icon: Zap }, { id: 'community', label: 'Community', icon: UsersRound }, { id: 'profile', label: 'Profile', icon: UserRound },
] as const
const secondary = [{ id: 'announcements', label: 'Announcements', icon: Megaphone }, { id: 'departments', label: 'Departments', icon: LayoutDashboard }] as const
const pages = [...primary, ...secondary]
const liveByDefault = import.meta.env.VITE_VCF_DEFAULT_MODE === 'live'
const getRoute = () => {
  const [route, id] = window.location.hash.slice(1).split('/')
  return { page: (pages.some(p => p.id === route) || ['privacy', 'leadership', 'welcome', 'faith'].includes(route) ? route : liveByDefault ? 'welcome' : 'home') as Page, id }
}
const card = 'rounded-2xl border border-[#e7eaf0] bg-white shadow-[0_2px_4px_#17243a05]'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors'
const gold = `${button} bg-orange text-navy hover:bg-[#ffbd50]`
const outline = `${button} border border-[#e1e5ec] bg-white hover:bg-[#f2f4f8]`
const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-[#cbd1dc] bg-white px-3 py-2 text-navy'
const imageSrc = (key: string) => `${import.meta.env.BASE_URL}vcf/${['hero', 'sports', 'impact', 'worship'].includes(key) ? key : 'worship'}.webp`
const eventLink = (item: EventItem, live = false) => `#events/${live ? `live-${item.id}` : item.id}`

function Photo({ image, className = '', eager = false }: { image: string; className?: string; eager?: boolean }) {
  return <img src={imageSrc(image)} alt="" loading={eager ? 'eager' : 'lazy'} onError={e => { e.currentTarget.hidden = true }} className={`absolute inset-0 size-full object-cover ${className}`} />
}
function Brand() {
  return <a href="#home" className="flex min-h-11 items-center gap-3 text-white">
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange text-navy"><svg viewBox="0 0 26 26" className="size-6" fill="none" aria-hidden="true"><path d="M13 3v20M6 10h14M6 19l2-2m12 2-2-2" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg></span>
    <span><span className="block font-display text-[17px] font-bold tracking-[-.02em]">VCF <span className="text-orange">CONNECT</span></span><span className="block text-xs text-[#d0d7e4]">Faith. Friends. Purpose.</span></span>
  </a>
}
function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} aria-labelledby="dialog-heading" onCancel={close} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl bg-white p-5 text-navy backdrop:bg-navy/65 sm:p-7">
    <div className="mb-5 flex items-center justify-between gap-3"><h2 id="dialog-heading" className="text-xl font-bold">{title}</h2><button onClick={close} aria-label="Close dialog" className={`${outline} size-11 !p-0`}><X size={19}/></button></div>{children}
  </dialog>
}
function SectionTitle({ title, subtitle, link, label }: { title: string; subtitle?: string; link?: string; label?: string }) {
  return <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-0"><div><h2 className="text-[20px] font-bold tracking-tight">{title}</h2>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</div>{link && <a href={link} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#87510a] hover:underline">{label || 'View all'} <ArrowRight size={16}/></a>}</div>
}
function EventCard({ event, live }: { event: EventItem; live: boolean }) {
  const badge = event.category === 'Sports' ? 'bg-[#e2f6ff] text-[#155474]' : event.category === 'Outreach' ? 'bg-[#e1f7eb] text-[#176046]' : 'bg-[#f0e8ff] text-[#592c8f]'
  return <article className={`${card} min-w-0 overflow-hidden`}>
    <a href={eventLink(event, live)} className="group block h-full focus-visible:outline-offset-[-3px]">
      <div className="relative isolate h-[116px] overflow-hidden bg-[#32294c]"><Photo image={event.image_key} className="motion-safe:transition-transform motion-safe:group-hover:scale-105" /><span className={`absolute left-3 top-3 rounded-md px-2 py-1 text-xs font-bold ${badge}`}>{event.category}</span></div>
      <div className="p-3.5"><div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#87510a]"><CalendarDays size={15} className="shrink-0"/>{dateLabel(event.starts_at)}</div><h3 className="break-words text-base font-bold leading-snug">{event.title}</h3><div className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin size={15} className="shrink-0"/>{event.venue}</div><div className="mt-3 flex items-center justify-between border-t border-[#edf0f4] pt-2 text-sm font-bold">View details <ChevronRight size={16}/></div></div>
    </a>
  </article>
}
const noteIcons = [Megaphone, UsersRound, Flame]
const noteColors = ['bg-[#fff0d6] text-[#88540b]', 'bg-[#eee9ff] text-[#594395]', 'bg-[#e4f5ed] text-[#20624f]']
function Notes({ notes, open }: { notes: Announcement[]; open: (note: Announcement) => void }) {
  return <div className={`${card} divide-y divide-[#edf0f4] px-3.5`}>{notes.length ? notes.map((note, i) => {
    const Icon = noteIcons[i % 3]
    return <button key={note.id} onClick={() => open(note)} className="flex w-full items-start gap-3 rounded-lg py-3.5 text-left hover:bg-canvas">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${noteColors[i % 3]}`}><Icon size={17}/></span>
      <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold">{note.title}</span><span className="mt-1 block text-sm leading-snug text-muted">{note.body}</span><span className="mt-1.5 block text-xs font-semibold text-muted">{dateLabel(note.created_at, { month: 'short', day: 'numeric' })}</span></span><ChevronRight size={16} className="mt-2 shrink-0 text-muted"/>
    </button>
  }) : <p className="p-4 text-sm text-muted">No announcements yet.</p>}</div>
}
function Verse() {
  return <aside className="relative isolate flex min-h-[198px] flex-col overflow-hidden rounded-2xl border border-[#f2e1be] bg-[#fff5e0] p-5 sm:p-6 xl:min-h-[246px]">
    <BookOpen aria-hidden="true" className="absolute -bottom-4 -right-9 -z-10 size-44 rotate-[-13deg] text-[#f6e5c1]" strokeWidth=".7"/>
    <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-[#ffe6b6] text-[#80510b]"><BookOpen size={18}/></span><span className="text-xs font-extrabold tracking-[.13em] text-[#80510b]">VERSE OF THE WEEK</span></div>
    <blockquote className="mt-4 font-display text-[18px] font-semibold leading-[1.5] tracking-tight">“Let all that you do be done in love.”</blockquote>
    <p className="mt-2 text-sm font-bold text-[#80510b]">1 Corinthians 16:14</p>
    <a href="#faith" className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 pt-2 text-sm font-bold hover:underline">Weekly reflection <ArrowRight size={16}/></a>
  </aside>
}
function Hero({ featured, preview }: { featured?: EventItem; preview: boolean }) {
  return <div className="relative isolate flex min-h-[246px] items-center overflow-hidden rounded-2xl bg-[#241a36] text-white">
    <Photo image="hero" className="object-[69%_50%] sm:object-[75%_50%]" eager />
    <div className="absolute inset-0 bg-gradient-to-r from-[#1f172f] from-8% via-[#241a36]/90 via-40% to-[#23182e]/25" />
    <div className="relative max-w-[475px] p-5 sm:p-7">
      <span className="inline-flex items-center gap-1.5 rounded-md bg-orange px-2.5 py-1 text-xs font-extrabold tracking-[.09em] text-navy"><Sparkles size={13}/> {featured ? 'FEATURED EVENT' : 'VCF YOUTH'}</span>
      <h2 className="mt-3.5 break-words text-[30px] leading-[1.1] font-bold tracking-[-.035em] sm:text-[38px]">{featured?.title || 'Find your people.'}</h2>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#fbf5ff]">{preview ? 'A night of worship, connection and good vibes. Come as you are, bring a friend.' : featured?.description || 'Faith, friendships and a place to grow together.'}</p>
      <a href={featured ? eventLink(featured, !preview) : '#events'} className={`${gold} mt-4`}>{featured ? 'Explore event' : 'Explore events'} <ArrowRight size={17}/></a>
    </div>
  </div>
}

export default function App() {
  const [route, setRoute] = useState(getRoute)
  const [session, setSession] = useState<Session | null>(null)
  const [publicMode, setPublicMode] = useState(() => liveByDefault || getRoute().page === 'welcome' || Boolean(getRoute().id?.startsWith('live-')))
  const [profile, setProfile] = useState<Profile | null>(null)
  const [role, setRole] = useState<Role>('member')
  const [events, setEvents] = useState<EventItem[]>([])
  const [notes, setNotes] = useState<Announcement[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [registrations, setRegistrations] = useState<string[]>([])
  const [interest, setInterest] = useState<string[]>([])
  const [notifications, setNotifications] = useState<{id: string; message: string; read_at: string | null}[]>([])
  const [loading, setLoading] = useState(false)
  const [liveError, setLiveError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState<'auth' | 'menu' | 'notifications' | null>(null)
  const [note, setNote] = useState<Announcement | null>(null)
  const [signup, setSignup] = useState(false)
  const [category, setCategory] = useState('All events')
  const [refresh, setRefresh] = useState(0)
  const preview = !session && !publicMode
  const canLead = Boolean(session && role !== 'member')
  const visibleEvents = preview ? sampleEvents : events
  const visibleNotes = preview ? sampleAnnouncements : notes
  const visibleActivities = preview ? sampleActivities : activities
  const visibleDepartments = preview ? sampleDepartments : departments
  const upcoming = visibleEvents.filter(e => new Date(e.starts_at).getTime() >= Date.now())
  const selectedEvent = visibleEvents.find(e => e.id === route.id?.replace(/^live-/, ''))
  const {page} = route

  useEffect(() => {
    const update = () => { const next = getRoute(); if (next.page === 'welcome' || next.id?.startsWith('live-')) setPublicMode(true); setRoute(next); setNotice(''); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', update)
    const { data } = db.auth.onAuthStateChange((_event, next) => { setSession(next); if (next) setPublicMode(true) })
    return () => { window.removeEventListener('hashchange', update); data.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (preview) return
    let ignore = false
    const load = async () => {
      setLoading(true); setLiveError('')
      const pub = await Promise.all([
        db.from('events').select('*').eq('status', 'published').order('starts_at'),
        db.from('announcements').select('*').eq('status', 'published').order('created_at', { ascending: false }),
        db.from('activities').select('id,title,description').eq('status', 'published'),
        db.from('departments').select('id,name,description').order('name'),
      ])
      const member = session ? await Promise.all([
        db.from('profiles').select('full_name,interests,talents,preferred_activities').eq('id', session.user.id).maybeSingle(),
        db.from('user_roles').select('role').eq('user_id', session.user.id).maybeSingle(),
        db.from('event_registrations').select('event_id').eq('user_id', session.user.id),
        db.from('activity_participation').select('activity_id').eq('user_id', session.user.id),
        db.from('notifications').select('id,message,read_at').eq('user_id', session.user.id).order('created_at', { ascending: false }),
      ]) : null
      if (ignore) return
      setEvents(pub[0].data ?? []); setNotes(pub[1].data ?? []); setActivities(pub[2].data ?? []); setDepartments(pub[3].data ?? [])
      setProfile(member?.[0].data ?? null); setRole(member?.[1].data?.role ?? 'member')
      setRegistrations(member?.[2].data?.map(r => r.event_id) ?? []); setInterest(member?.[3].data?.map(r => r.activity_id) ?? [])
      setNotifications(member?.[4].data ?? [])
      if ([...pub, ...(member ?? [])].some(r => r.error)) setLiveError('Live data could not be loaded. Check the connection and confirm the Phase 1 migration has been applied.')
      setLoading(false)
    }
    void load()
    return () => { ignore = true }
  }, [preview, session?.user.id, refresh])

  function navigate(target: Page) {
    setModal(null); window.location.hash = target
  }
  function flipPreview() {
    setModal(null); setNotice(''); setPublicMode(preview); window.location.hash = preview ? 'welcome' : 'home'
  }
  function openAuth() { setSignup(false); setNotice(''); setModal('auth') }
  async function perform(action: () => PromiseLike<{ error: {message: string} | null }>, success: string, reload = true) {
    setBusy(true); setNotice('')
    try { const { error } = await action(); setNotice(error?.message || success); if (!error && reload) setRefresh(x => x + 1); return !error }
    catch { setNotice('Could not complete the request. Check your connection and try again.'); return false }
    finally { setBusy(false) }
  }
  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const credentials = { email: String(data.get('email')).trim(), password: String(data.get('password')) }
    if (signup) {
      await perform(() => db.auth.signUp({ ...credentials, options: { emailRedirectTo: `${location.origin}${location.pathname}#profile` } }), 'Check your email to confirm your account, then sign in.', false)
    } else if (await perform(() => db.auth.signInWithPassword(credentials), 'Signed in.', false)) {
      setModal(null); if (!route.id?.startsWith('live-')) navigate('home')
    }
  }
  function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    void perform(() => db.rpc('save_member_profile', { p_name: String(form.get('name')).trim(), p_interests: String(form.get('interests')).trim(), p_talents: String(form.get('talents')).trim(), p_activities: String(form.get('activities')).trim(), p_adult: form.get('adult') === 'on' }), 'Profile saved.')
  }
  const initials = preview ? 'AM' : profile?.full_name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'VC'
  const greeting = preview ? 'Alex' : profile?.full_name.split(' ')[0]
  const pageTitle = page === 'leadership' ? 'Leadership' : page === 'privacy' ? 'Privacy & safeguarding' : page === 'welcome' ? 'Welcome' : page === 'faith' ? 'Weekly reflection' : pages.find(p => p.id === page)?.label
  const sidebarLink = (entry: typeof pages[number]) => {
    const Icon = entry.icon; const active = page === entry.id
    return <a key={entry.id} href={`#${entry.id}`} aria-current={active ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${active ? 'bg-orange text-navy' : 'text-[#e1e6ef] hover:bg-white/10'}`}><Icon size={18}/>{entry.label}{active && <ChevronRight className="ml-auto" size={15}/>}</a>
  }
  return <div className="min-h-dvh">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[226px] flex-col bg-navy px-[18px] pb-5 pt-6 lg:flex">
      <div className="px-2"><Brand/></div>
      <nav aria-label="Main navigation" className="mt-9 min-h-0 flex-1 overflow-y-auto">
        <p className="mb-2 px-3.5 text-xs font-bold tracking-[.14em] text-[#aebbd0]">WORKSPACE</p><div className="space-y-1">{primary.map(sidebarLink)}</div>
        <p className="mb-2 mt-7 px-3.5 text-xs font-bold tracking-[.14em] text-[#aebbd0]">EXPLORE</p><div className="space-y-1">{secondary.map(sidebarLink)}{canLead && <a href="#leadership" className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-white hover:bg-white/10"><ShieldCheck size={18}/> Leadership</a>}</div>
      </nav>
      <div className="mt-3 border-t border-white/15 pt-3"><a href="#privacy" className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-[#e1e6ef] hover:bg-white/10"><CircleHelp size={18}/> Help &amp; safeguarding</a><button className="mt-2 flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-[#23334d] p-2.5 text-left text-white hover:bg-[#304362]" onClick={() => session ? navigate('profile') : openAuth()}><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#ffdfa3] text-sm font-bold text-navy">{initials}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{preview ? 'Alex Mwangi' : profile?.full_name || (session ? 'My profile' : 'Member sign in')}</span><span className="block text-xs text-[#d5dfec]">{preview ? 'Preview member' : session ? 'VCF Youth' : 'VCF CONNECT'}</span></span><ChevronDown size={15}/></button></div>
    </aside>
    <div className="lg:ml-[226px]">
      <header className="border-b border-[#e8ebf1] bg-white">
        <div className="mx-auto flex max-w-[1500px] min-h-[65px] items-center justify-between gap-2 px-4 sm:px-7 xl:px-8">
          <div className="flex min-w-0 items-center gap-2"><button aria-label="Open menu" onClick={() => setModal('menu')} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-canvas lg:hidden"><Menu size={22}/></button><span className="hidden text-sm font-medium text-muted lg:inline">Workspace</span><ChevronRight size={15} className="hidden text-muted lg:inline"/><span className="hidden truncate text-sm font-bold lg:inline lg:text-base">{pageTitle}</span><a href="#home" className="inline-flex min-h-11 items-center whitespace-nowrap font-display text-sm font-bold lg:hidden">VCF <span className="ml-1 text-[#87510a]">CONNECT</span></a></div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {preview && <button aria-label="Preview mode — open live welcome page" onClick={flipPreview} className="min-h-11 px-1 text-sm font-bold text-[#80510b] hover:underline sm:px-2"><span className="sm:hidden">Demo</span><span className="hidden sm:inline">Preview mode ↗</span></button>}
            <button onClick={() => { setNotice(''); setModal('notifications') }} aria-label="Notifications" className="relative grid size-11 place-items-center rounded-xl border border-[#e8ebf1] hover:bg-canvas"><Bell size={19}/>{(preview || notifications.some(n => !n.read_at)) && <span className="absolute right-2.5 top-2.5 size-2 rounded-full border border-white bg-orange"/>}</button>
            <button onClick={() => session || preview ? navigate('profile') : openAuth()} aria-label={session || preview ? 'Open profile' : 'Sign in'} className="hidden size-11 place-items-center rounded-full bg-[#ffeed0] text-sm font-extrabold text-[#784b0a] hover:bg-[#ffdfa3] sm:grid">{initials}</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-5 sm:px-7 sm:pt-7 lg:pb-12 xl:px-8">
        {!preview && loading && <p role="status" className="mb-4 text-sm text-muted">Loading live data…</p>}
        {liveError && !preview && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fff1df] px-4 py-2 text-sm text-[#733d13]">{liveError}<button className={outline} onClick={() => setRefresh(x => x + 1)}>Retry</button></div>}
        {notice && modal !== 'auth' && <p role="status" className="mb-4 rounded-xl border border-[#d5e0f5] bg-[#eaf1fe] p-3 text-sm">{notice}</p>}
        {session && !profile && !loading && !liveError && page !== 'profile' && <a href="#profile" className="mb-4 flex min-h-11 items-center gap-2 rounded-xl bg-[#fff0d6] px-4 py-2 text-sm font-bold text-[#784b0a]">Complete your member onboarding <ArrowRight size={16}/></a>}
        {page === 'home' && <>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-1.5 flex items-center gap-2 text-xs font-extrabold tracking-[.15em] text-[#87510a]"><span className="size-2 rounded-full bg-orange"/> YOUR YOUTH SPACE</p><h1 className="font-display text-[29px] font-bold leading-tight tracking-[-.04em] sm:text-[37px]">{greeting ? `Hey, ${greeting}!` : 'Welcome to VCF Youth!'} <span className="inline-block align-middle text-orange"><Sparkles size={25}/></span></h1><p className="mt-1.5 text-sm text-muted sm:text-[15px]">Here’s what’s happening in your VCF Youth community.</p></div>
            <span className="hidden items-center gap-2 rounded-xl border border-[#e8ebf1] bg-white px-3 py-2.5 text-sm font-semibold text-muted sm:flex"><CalendarDays size={16}/>{dateLabel(new Date().toISOString(), {weekday: 'long', day: 'numeric', month: 'long'})}</span>
          </div>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2.25fr)_minmax(224px,1fr)]"><Hero featured={upcoming[0]} preview={preview}/><Verse/></div>
          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,2.25fr)_minmax(224px,1fr)] xl:gap-4">
            <section><SectionTitle title="Upcoming events" link="#events" label="All events"/><div className="grid gap-3 sm:grid-cols-3">{upcoming.slice(0, 3).map(event => <EventCard key={event.id} event={event} live={!preview}/>)}</div>{!upcoming.length && <p className={`${card} p-4 text-sm text-muted`}>No upcoming events yet.</p>}</section>
            <section><SectionTitle title="Announcements" link="#announcements"/><Notes notes={visibleNotes.slice(0, 3)} open={setNote}/></section>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <a href="#vibe" className={`${card} flex items-center gap-3 p-4 hover:border-[#e0b75e]`}><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#eee9ff] text-[#594395]"><Zap size={21}/></span><span className="flex-1"><strong className="block text-sm">The Vibe challenge</strong><span className="block text-sm text-muted">{visibleActivities[0]?.title || 'Explore current activities'}</span></span><ArrowDownRight size={19}/></a>
            <a href="#departments" className={`${card} flex items-center gap-3 p-4 hover:border-[#e0b75e]`}><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e4f5ed] text-[#20624f]"><UsersRound size={21}/></span><span className="flex-1"><strong className="block text-sm">Find your team</strong><span className="block text-sm text-muted">Explore youth departments</span></span><ArrowDownRight size={19}/></a>
          </div>
        </>}
        {page === 'welcome' && <><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-[#87510a]">VCF YOUTH MINISTRY</p><h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-5xl">Faith. Friends. Purpose.</h1></div>{!session && <button onClick={openAuth} className={gold}>Sign in or join <ArrowRight size={16}/></button>}</div><Hero preview={false}/><section className="mt-6"><SectionTitle title="Upcoming events" link="#events"/><div className="grid gap-3 sm:grid-cols-3">{upcoming.slice(0, 3).map(event => <EventCard key={event.id} event={event} live/>)}</div>{!upcoming.length && <p className="text-sm text-muted">There are no published events yet.</p>}</section>{!session && <button className={`${outline} mt-6`} onClick={flipPreview}>Explore the design preview</button>}</>}
        {page === 'events' && !route.id && <><PageIntro title="Events" text="Find the next opportunity to connect, serve and grow."/><div className="mb-4 flex flex-wrap gap-2">{['All events', ...new Set(visibleEvents.map(e => e.category))].map(label => <button key={label} aria-pressed={category === label} onClick={() => setCategory(label)} className={category === label ? gold : outline}>{label}</button>)}</div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleEvents.filter(e => category === 'All events' || e.category === category).map(event => <EventCard key={event.id} event={event} live={!preview}/>)}</div>{!visibleEvents.some(e => category === 'All events' || e.category === category) && <p className={`${card} p-4 text-sm text-muted`}>No events match this filter.</p>}</>}
        {page === 'events' && route.id && <><a className={`${outline} mb-4`} href="#events"><ArrowLeft size={16}/> All events</a>{selectedEvent ? <article className={`${card} max-w-4xl overflow-hidden`}><div className="relative h-40 bg-[#32294c] sm:h-60"><Photo image={selectedEvent.image_key} eager/></div><div className="p-5 sm:p-7"><p className="text-sm font-bold text-[#87510a]">{selectedEvent.category}</p><h1 className="my-2 text-3xl font-bold tracking-tight">{selectedEvent.title}</h1><div className="my-4 flex flex-wrap gap-4 text-sm font-semibold text-muted"><span className="flex items-center gap-2"><CalendarDays size={16}/>{dateLabel(selectedEvent.starts_at)}</span><span className="flex items-center gap-2"><Clock3 size={16}/>{dateLabel(selectedEvent.starts_at, {hour: 'numeric', minute: '2-digit'})} EAT</span><span className="flex items-center gap-2"><MapPin size={16}/>{selectedEvent.venue}</span></div><p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{selectedEvent.description}</p>{selectedEvent.deadline && <p className="mt-3 text-sm">Registration closes {dateLabel(selectedEvent.deadline, {weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})} EAT.</p>}<div className="mt-5 flex flex-wrap gap-3">{preview ? <><button className={gold} onClick={() => setRegistrations(r => r.includes(selectedEvent.id) ? r.filter(id => id !== selectedEvent.id) : [...r, selectedEvent.id])}>{registrations.includes(selectedEvent.id) ? 'Cancel preview registration' : 'Try preview registration'}</button>{registrations.includes(selectedEvent.id) && <p role="status" className="self-center text-sm font-semibold text-[#20624f]">Preview registration confirmed.</p>}</> : session ? registrations.includes(selectedEvent.id) ? <><span className="self-center text-sm font-semibold text-[#20624f]">Registration confirmed</span><button className={outline} disabled={busy} onClick={() => perform(() => db.rpc('cancel_event_registration', {event_key: selectedEvent.id}), 'Registration cancelled.')}>Cancel registration</button></> : profile ? <button className={gold} disabled={busy || Date.now() >= new Date(selectedEvent.deadline || selectedEvent.starts_at).getTime()} onClick={() => perform(() => db.rpc('register_for_event', {event_key: selectedEvent.id}), 'Registration confirmed.')}>{Date.now() >= new Date(selectedEvent.deadline || selectedEvent.starts_at).getTime() ? 'Registration closed' : 'Register for event'}</button> : <a href="#profile" className={gold}>Complete onboarding</a> : <button className={gold} onClick={openAuth}>Sign in to register</button>}</div>{preview && <p className="mt-3 text-sm text-muted">Fictional event. Preview registrations are not saved.</p>}</div></article> : !loading && <p className={`${card} p-4 text-sm text-muted`}>This event isn’t available.</p>}</>}
        {page === 'announcements' && <><PageIntro title="Announcements" text="Updates from your VCF Youth team."/><div className="max-w-2xl"><Notes notes={visibleNotes} open={setNote}/></div></>}
        {page === 'vibe' && <><PageIntro title="VCF Vibe" text="Make something, try something new, or get involved."/><div className="grid gap-4 sm:grid-cols-2">{visibleActivities.map(activity => <article key={activity.id} className={`${card} p-5`}><span className="mb-3 grid size-11 place-items-center rounded-xl bg-[#eee9ff] text-[#594395]"><Zap size={21}/></span><h2 className="text-xl font-bold">{activity.title}</h2><p className="my-3 text-sm text-muted">{activity.description}</p><button className={interest.includes(activity.id) ? outline : gold} disabled={busy} aria-pressed={interest.includes(activity.id)} onClick={() => {
          if (preview) setInterest(previous => previous.includes(activity.id) ? previous.filter(id => id !== activity.id) : [...previous, activity.id])
          else if (!session) openAuth()
          else if (!profile) navigate('profile')
          else void perform(() => db.rpc('set_activity_interest', {activity_key: activity.id, interested: !interest.includes(activity.id)}), interest.includes(activity.id) ? 'Interest removed.' : 'Interest recorded.')
        }}>{interest.includes(activity.id) ? 'Remove interest' : 'I’m interested'}</button></article>)}</div>{!visibleActivities.length && <p className={`${card} p-4 text-sm text-muted`}>There are no published activities yet.</p>}</>}
        {page === 'departments' && <><PageIntro title="Departments" text="Find a team that matches your interests."/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleDepartments.map(dept => <article key={dept.id} className={`${card} p-5`}><UsersRound size={21} className="mb-3 text-[#87510a]"/><h2 className="font-bold">{dept.name}</h2><p className="mt-2 text-sm text-muted">{dept.description}</p></article>)}</div>{!visibleDepartments.length && <p className={`${card} p-4 text-sm text-muted`}>No departments have been configured yet.</p>}</>}
        {page === 'profile' && <><PageIntro title="My profile" text="Manage your onboarding details and review your event registrations."/><div className={`${card} max-w-2xl p-5`}>{preview ? <><p className="font-bold">Alex Mwangi · Preview member</p><p className="my-3 text-sm text-muted">This is a fictional account. Sign in to create or manage a live profile.</p><button className={gold} onClick={openAuth}>Sign in</button></> : session ? <><form key={profile ? 'saved' : 'new'} onSubmit={saveProfile} className="grid gap-4"><label className="text-sm font-semibold">Full name<input className={field} required minLength={2} maxLength={100} name="name" autoComplete="name" defaultValue={profile?.full_name}/></label>{([['interests','Department interests'],['talents','Talents and skills'],['activities','Preferred activities']] as const).map(([key,label]) => <label key={key} className="text-sm font-semibold">{label} (optional)<input className={field} name={key} maxLength={240} defaultValue={key === 'activities' ? profile?.preferred_activities : profile?.[key]}/></label>)}{!profile && <label className="flex min-h-11 items-center gap-3 text-sm"><input name="adult" type="checkbox" required className="size-5 shrink-0"/> I am 18 or older. Youth onboarding is not yet open.</label>}<div className="flex flex-wrap gap-3"><button className={gold} disabled={busy}>Save profile</button><button type="button" className={outline} disabled={busy} onClick={async () => { if (await perform(() => db.auth.signOut(), 'Signed out.', false)) { setProfile(null); setRole('member'); setRegistrations([]); setInterest([]); setNotifications([]); navigate('welcome') } }}>Sign out</button></div></form></> : <button className={gold} onClick={openAuth}>Sign in or join</button>}</div>{(preview || session) && <section className="mt-5 max-w-2xl"><SectionTitle title="My registrations"/><div className={`${card} p-4`}>{visibleEvents.filter(item => registrations.includes(item.id)).map(item => <a key={item.id} href={eventLink(item, !preview)} className="flex min-h-11 items-center justify-between font-semibold">{item.title}<ChevronRight size={16}/></a>)}{!visibleEvents.some(item => registrations.includes(item.id)) && <p className="text-sm text-muted">No registrations yet.</p>}</div></section>}</>}
        {page === 'leadership' && (canLead && session ? <Leadership role={role} userId={session.user.id} reloadPublic={() => setRefresh(x => x + 1)}/> : <PageIntro title="Leadership" text="This workspace requires an authorised leadership account."/>)}
        {page === 'community' && <><PageIntro title="Community" text="Find a team, get involved and stay up to date."/><div className={`${card} max-w-2xl p-5`}><p className="mb-4 text-sm text-muted">In Phase 1, community news lives in announcements and you can explore youth ministry departments. Member directories and group features are not open yet.</p><div className="flex flex-wrap gap-2"><a className={gold} href="#departments">Browse departments</a><a className={outline} href="#announcements">Read announcements</a></div></div></>}
        {page === 'privacy' && <><PageIntro title="Privacy & safeguarding" text="A youth space should be safe before it is social."/><article className={`${card} max-w-2xl space-y-4 p-5 text-sm leading-relaxed text-muted`}><p>Use fictional data in this development environment. Do not submit prayer requests, health information, real contact records, or details about minors.</p><p>Phase 1 profile onboarding is limited to adults. Youth enrollment must wait until VCF has confirmed its consent and safeguarding process. There is no public member directory, messaging or location tracking.</p><p>Contact your church’s designated safeguarding lead through an established church channel if you have a concern. This site is not an emergency or confidential reporting service.</p></article></>}
        {page === 'faith' && <><PageIntro title="Weekly reflection" text="Take a moment to pause and reflect."/><div className="max-w-md"><Verse/></div><p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">Where could you choose to respond with love this week? Pick one small action you can take for someone around you.</p></>}
      </main>
    </div>
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-[#e7eaf0] bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">{primary.map(entry => <a key={entry.id} href={`#${entry.id}`} aria-current={page === entry.id ? 'page' : undefined} className={`flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-lg text-xs font-bold ${page === entry.id ? 'text-[#80510b]' : 'text-muted'}`}><span className={`grid h-7 w-11 place-items-center rounded-lg ${page === entry.id ? 'bg-[#ffebc5]' : ''}`}><entry.icon size={18}/></span>{entry.id === 'vibe' ? 'Vibe' : entry.label}</a>)}</nav>
    {modal === 'menu' && <Dialog title="Explore VCF CONNECT" close={() => setModal(null)}><div className="grid gap-2">{secondary.map(item => <button key={item.id} className={outline} onClick={() => navigate(item.id)}><item.icon size={17}/>{item.label}</button>)}{canLead && <button className={outline} onClick={() => navigate('leadership')}>Leadership</button>}<button className={outline} onClick={() => navigate('privacy')}>Privacy &amp; safeguarding</button>{!session && <button className={outline} onClick={flipPreview}>{preview ? 'View live welcome page' : 'Explore design preview'}</button>}{!session && <button className={gold} onClick={openAuth}>Sign in or join</button>}</div></Dialog>}
    {modal === 'notifications' && <Dialog title="Notifications" close={() => setModal(null)}>{preview ? <><p className="mb-3 text-sm text-muted">Sample notifications</p><Notes notes={sampleAnnouncements.slice(0, 2)} open={item => { setModal(null); setNote(item) }}/></> : notifications.length ? <ul className="divide-y divide-[#e8ebf1]">{notifications.map(item => <li key={item.id} className="flex flex-wrap items-center gap-2 py-3 text-sm"><span className="flex-1">{item.message}</span>{!item.read_at && <button className={outline} disabled={busy} onClick={() => perform(() => db.rpc('mark_notification_read', {notification_key: item.id}), 'Notification marked read.')}>Mark as read</button>}</li>)}</ul> : <p className="text-sm text-muted">{session ? 'No notifications yet.' : 'Sign in to see your notifications.'}</p>}</Dialog>}
    {modal === 'auth' && <Dialog title={signup ? 'Join VCF CONNECT' : 'Sign in'} close={() => { setModal(null); setNotice('') }}><p className="mb-4 text-sm text-muted">Development project. Use a test account only. Onboarding for under-18s is not open.</p><form onSubmit={auth} className="grid gap-3">{signup && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5 shrink-0" required/> I am 18 or older.</label>}<label className="text-sm font-semibold">Email<input name="email" type="email" className={field} autoComplete="email" required/></label><label className="text-sm font-semibold">Password<input name="password" type="password" className={field} minLength={signup ? 10 : 1} autoComplete={signup ? 'new-password' : 'current-password'} required/></label>{notice && <p role="status" className="rounded-lg bg-canvas p-2 text-sm">{notice}</p>}<button className={gold} disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button></form><button className="mt-2 min-h-11 text-sm font-bold text-[#80510b] hover:underline" onClick={() => { setSignup(!signup); setNotice('') }}>{signup ? 'Already registered? Sign in' : 'New here? Create a test account'}</button></Dialog>}
    {note && <Dialog title={note.title} close={() => setNote(null)}><p className="mb-2 text-sm font-semibold text-[#87510a]">{dateLabel(note.created_at)}</p><p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{note.body}</p></Dialog>}
  </div>
}
function PageIntro({ title, text }: {title: string; text: string}) {
  return <div className="mb-5"><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-muted">{text}</p></div>
}
