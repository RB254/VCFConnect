import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, ClipboardCheck, FileText, UsersRound } from 'lucide-react'
import { db, dateLabel, type Department, type EventItem, type Role } from './connect'

const panel = 'rounded-2xl border border-[#e7eaf0] bg-white p-4 sm:p-5'
const control = 'mt-1 block min-h-11 w-full rounded-lg border border-[#cbd1dc] px-3 py-2'
const action = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-orange px-4 py-2 text-sm font-bold hover:bg-[#ffbd50] disabled:opacity-60'
const secondary = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-[#dce1eb] px-3 py-2 text-sm font-bold hover:bg-canvas disabled:opacity-60'
type Entry = { id: string; title: string; status: string; department_id: string; description?: string; body?: string }
type RosterEntry = { user_id: string; full_name: string; checked_in: boolean }
type Result = { error: {message: string} | null }
type Tab = 'Events' | 'Announcements' | 'Vibe' | 'Departments' | 'Access'
const tabs: Tab[] = ['Events', 'Announcements', 'Vibe', 'Departments', 'Access']
const read = (form: FormData, key: string) => String(form.get(key) ?? '').trim()
const eatValue = (value?: string | null) => value ? new Date(Date.parse(value) + 3 * 3600000).toISOString().slice(0, 16) : ''

export default function Leadership({ role, userId, reloadPublic }: {role: Role; userId: string; reloadPublic: () => void}) {
  const staff = role === 'admin' || role === 'youth_leader'
  const [tab, setTab] = useState<Tab>('Events')
  const [events, setEvents] = useState<EventItem[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [notes, setNotes] = useState<Entry[]>([])
  const [activities, setActivities] = useState<Entry[]>([])
  const [counts, setCounts] = useState({ registrations: 0, attendance: 0, members: 0 })
  const [roster, setRoster] = useState<RosterEntry[]>([])
  const [rosterId, setRosterId] = useState('')
  const [edit, setEdit] = useState('')
  const [revision, setRevision] = useState(0)
  const [message, setMessage] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [rosterLoading, setRosterLoading] = useState(false)
  const visibleTabs = tabs.filter(value => (value !== 'Access' || role === 'admin') && (value !== 'Departments' || staff))
  const table = tab === 'Vibe' ? 'activities' : 'announcements'
  const targetEvent = events.find(event => event.id === edit)
  const targetNote = (tab === 'Vibe' ? activities : notes).find(note => note.id === edit)
  const targetDept = departments.find(dept => dept.id === edit)
  useEffect(() => {
    let ignore = false
    async function load() {
      setLoading(true); setLoadError('')
      const [allDepartments, scope] = await Promise.all([
        db.from('departments').select('id,name,description').order('name'),
        staff ? Promise.resolve({data: null, error: null}) : db.from('department_members').select('department_id').eq('user_id', userId).eq('is_leader', true),
      ])
      const depts = (allDepartments.data ?? []).filter(item => staff || scope.data?.some(row => row.department_id === item.id))
      if (ignore) return
      setDepartments(depts)
      if (allDepartments.error || scope.error) setLoadError('Could not load department access.')
      if (!depts.length) { setLoading(false); return }
      const keys = depts.map(item => item.id)
      const responses = await Promise.all([
        db.from('events').select('*').in('department_id', keys).order('starts_at'),
        db.from('announcements').select('*').in('department_id', keys).order('created_at', {ascending: false}),
        db.from('activities').select('*').in('department_id', keys).order('title'),
      ])
      if (ignore) return
      setEvents(responses[0].data ?? []); setNotes(responses[1].data ?? []); setActivities(responses[2].data ?? [])
      const ids = (responses[0].data ?? []).map(item => item.id)
      const countResults = await Promise.all([
        ids.length ? db.from('event_registrations').select('*', {count: 'exact', head: true}).in('event_id', ids) : Promise.resolve({count: 0, error: null}),
        ids.length ? db.from('attendance').select('*', {count: 'exact', head: true}).in('event_id', ids) : Promise.resolve({count: 0, error: null}),
        staff ? db.from('profiles').select('id', { count: 'exact', head: true }) : Promise.resolve({count: 0, error: null}),
      ])
      if (ignore) return
      if ([...responses, ...countResults].some(item => item.error)) setLoadError('Some leadership data could not be loaded.')
      setCounts({registrations: countResults[0].count ?? 0, attendance: countResults[1].count ?? 0, members: countResults[2].count ?? 0})
      setLoading(false)
    }
    void load()
    return () => { ignore = true }
  }, [staff, userId, revision])
  useEffect(() => {
    let ignore = false
    setRoster([])
    if (!rosterId) return
    setRosterLoading(true)
    void db.rpc('event_roster', {event_key: rosterId}).then(({data,error}) => {
      if (ignore) return
      setRosterLoading(false)
      if (error) setMessage(error.message)
      else setRoster(data ?? [])
    })
    return () => { ignore = true }
  }, [rosterId, revision])
  async function write(request: PromiseLike<Result>, success: string, reset?: () => void) {
    setBusy(true); setMessage('')
    try {
      const {error} = await request
      setMessage(error?.message ?? success)
      if (!error) { reset?.(); setRevision(value => value + 1); reloadPublic() }
    } catch { setMessage('Could not save. Check your connection and try again.') }
    finally { setBusy(false) }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const reset = () => {setEdit(''); form.reset()}
    if (tab === 'Events') {
      const category = read(data, 'category')
      const record = {title: read(data,'title'), description: read(data,'description'), venue: read(data,'venue'), department_id: read(data,'department'), category, starts_at: `${read(data,'start')}:00+03:00`, deadline: read(data,'deadline') ? `${read(data,'deadline')}:00+03:00` : null, capacity: read(data,'capacity') ? Number(read(data,'capacity')) : null, image_key: category === 'Sports' ? 'sports' : category === 'Outreach' ? 'impact' : 'worship' }
      void write(edit ? db.from('events').update(record).eq('id',edit).select('id').single() : db.from('events').insert(record), edit ? 'Event updated.' : 'Draft event created.', reset)
    } else if (tab === 'Announcements' || tab === 'Vibe') {
      const record = {title: read(data,'title'), department_id: read(data,'department'), [table === 'activities' ? 'description' : 'body']: read(data,'description')}
      void write(edit ? db.from(table).update(record).eq('id',edit).select('id').single() : db.from(table).insert(record), edit ? 'Content updated.' : 'Draft created.', reset)
    } else {
      const record = {name: read(data,'title'), description: read(data,'description')}
      void write(edit ? db.from('departments').update(record).eq('id',edit).select('id').single() : db.from('departments').insert(record), 'Department saved.', reset)
    }
  }
  function assign(e: FormEvent<HTMLFormElement>, purpose: 'role' | 'department') {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const user = read(form,'user')
    if (purpose === 'role') void write(db.rpc('assign_vcf_role', {member_key: user, new_role: read(form,'role')}), 'Role updated.')
    else if (read(form,'assignment') === 'remove') void write(db.from('department_members').delete().eq('department_id',read(form,'department')).eq('user_id',user).select('user_id').single(), 'Assignment removed.')
    else void write(db.from('department_members').upsert({department_id: read(form,'department'), user_id: user, is_leader: read(form,'assignment') === 'lead'}), 'Assignment saved.')
  }
  const rows = tab === 'Events' ? events : tab === 'Announcements' ? notes : activities
  const selectDepartment = (current?: string | null) => <label className="text-sm font-semibold">Department<select className={control} name="department" defaultValue={current || ''} required><option value="" disabled>Select a department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
  const metrics = [{label: 'Upcoming events', value: events.filter(event => event.status === 'published' && Date.parse(event.starts_at) >= Date.now()).length, Icon: CalendarDays}, {label: 'Registrations', value: counts.registrations, Icon: ClipboardCheck}, {label: 'Checked in', value: counts.attendance, Icon: UsersRound}, {label: staff ? 'Onboarded members' : 'Drafts', value: staff ? counts.members : [...events, ...notes, ...activities].filter(item => item.status === 'draft').length, Icon: FileText}]
  return <div>
    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{role === 'admin' ? 'Administration' : role === 'youth_leader' ? 'Youth leadership' : 'Department dashboard'}</h1>
    <p className="mb-5 mt-2 text-sm text-muted">Manage scoped content, event registrations and attendance.</p>
    {loading && <p role="status" className="mb-3 text-sm text-muted">Loading leadership data…</p>}
    {loadError && <p role="alert" className="mb-3 text-sm text-[#8a381b]">{loadError} <button className={secondary} onClick={() => setRevision(value => value + 1)}>Retry</button></p>}
    {message && <p role="status" className="mb-4 rounded-xl bg-[#fff0d6] p-3 text-sm">{message}</p>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{metrics.map(({label,value,Icon}) => <div className={panel} key={label}><Icon className="mb-2 text-[#87510a]" size={20}/><p className="text-2xl font-bold">{value}</p><p className="text-sm text-muted">{label}</p></div>)}</div>
    <nav aria-label="Leadership sections" className="my-5 flex flex-wrap gap-2">{visibleTabs.map(item => <button key={item} aria-pressed={tab === item} className={tab === item ? action : secondary} onClick={() => {setTab(item);setEdit('');setRosterId('');setMessage('')}}>{item}</button>)}</nav>
    {!loading && !departments.length && !staff && <p className={`${panel} text-sm text-muted`}>No departments have been assigned to this account yet.</p>}
    {tab !== 'Access' && (departments.length > 0 || tab === 'Departments') && <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className={panel}>
        <h2 className="mb-2 text-lg font-bold">{tab}</h2>
        {tab === 'Departments' ? <ul className="divide-y divide-[#e8ebf1]">{departments.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-bold">{item.name}</p><p className="mt-1 text-sm text-muted">{item.description}</p></div><button onClick={() => setEdit(item.id)} className={secondary}>Edit</button></li>)}</ul> : rows.length ? <ul className="divide-y divide-[#e8ebf1]">{rows.map(item => <li key={item.id} className="py-3"><p className="break-words text-sm font-bold">{item.title}</p><p className="mt-1 text-sm capitalize text-muted">{item.status}{'starts_at' in item && ` · ${dateLabel(item.starts_at)}`}</p><div className="mt-2 flex flex-wrap gap-2">{(staff || item.status === 'draft') && <button onClick={() => setEdit(item.id)} className={secondary}>Edit</button>}{staff && item.status === 'draft' && <button disabled={busy} className={action} onClick={() => write(db.from(tab === 'Events' ? 'events' : table).update({status: 'published'}).eq('id',item.id).select('id').single(), 'Published.')}>Publish</button>}{staff && item.status === 'published' && <button disabled={busy} className={secondary} onClick={() => {if (window.confirm(`Remove “${item.title}” from public view?`)) void write(db.from(tab === 'Events' ? 'events' : table).update({status: 'cancelled'}).eq('id',item.id).select('id').single(), 'Removed from public view.')}}>{tab === 'Events' ? 'Cancel event' : 'Unpublish'}</button>}{tab === 'Events' && item.status === 'published' && <button aria-pressed={rosterId === item.id} className={secondary} onClick={() => setRosterId(rosterId === item.id ? '' : item.id)}>Attendance</button>}</div></li>)}</ul> : <p className="text-sm text-muted">There’s nothing here yet.</p>}
      </section>
      <section className={panel}><h2 className="mb-4 text-lg font-bold">{edit ? 'Edit' : 'Create'} {tab === 'Departments' ? 'department' : tab === 'Events' ? 'event' : tab === 'Vibe' ? 'activity' : 'announcement'}</h2>
        <form onSubmit={save} key={`${tab}:${edit}`} className="grid gap-3">
          <label className="text-sm font-semibold">{tab === 'Departments' ? 'Name' : 'Title'}<input className={control} name="title" minLength={2} maxLength={100} required defaultValue={targetEvent?.title || targetNote?.title || targetDept?.name}/></label>
          {tab !== 'Departments' && selectDepartment(targetEvent?.department_id || targetNote?.department_id)}
          {tab === 'Events' && <>
            <label className="text-sm font-semibold">Category<select className={control} name="category" defaultValue={targetEvent?.category || 'Worship'}>{['Worship','Sports','Outreach','Fellowship','Learning'].map(item => <option key={item}>{item}</option>)}</select></label>
            <label className="text-sm font-semibold">Venue<input className={control} name="venue" minLength={2} maxLength={120} required defaultValue={targetEvent?.venue}/></label>
            <label className="text-sm font-semibold">Start time (EAT)<input className={control} type="datetime-local" name="start" required defaultValue={eatValue(targetEvent?.starts_at)}/></label>
            <label className="text-sm font-semibold">Registration deadline (EAT, optional)<input className={control} type="datetime-local" name="deadline" defaultValue={eatValue(targetEvent?.deadline)}/></label>
            <label className="text-sm font-semibold">Capacity (optional)<input className={control} type="number" name="capacity" min={1} max={5000} defaultValue={targetEvent?.capacity ?? ''}/></label>
          </>}
          <label className="text-sm font-semibold">{tab === 'Announcements' ? 'Message' : 'Description'}<textarea className={control} name="description" rows={3} required minLength={2} maxLength={tab === 'Departments' ? 500 : tab === 'Announcements' ? 700 : 600} defaultValue={targetEvent?.description || targetNote?.description || targetNote?.body || targetDept?.description}/></label>
          <div className="flex flex-wrap gap-2"><button className={action} disabled={busy}>{edit ? 'Save changes' : tab === 'Departments' ? 'Create department' : 'Save draft'}</button>{edit && <button type="button" className={secondary} onClick={() => setEdit('')}>Stop editing</button>}</div>
        </form>
      </section>
    </div>}
    {tab === 'Events' && rosterId && <section className={`${panel} mt-4`}><h2 className="text-lg font-bold">Attendance · {events.find(event => event.id === rosterId)?.title}</h2>{rosterLoading ? <p role="status" className="mt-2 text-sm text-muted">Loading registrations…</p> : roster.length ? <ul className="divide-y divide-[#e8ebf1]">{roster.map(item => <li key={item.user_id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="text-sm font-semibold">{item.full_name} · {item.checked_in ? 'Checked in' : 'Registered'}</span><button className={item.checked_in ? secondary : action} disabled={busy} onClick={() => write(db.rpc('set_attendance',{event_key: rosterId, member_key: item.user_id, present: !item.checked_in}), item.checked_in ? 'Check-in undone.' : 'Attendance recorded.')}>{item.checked_in ? 'Undo check-in' : 'Check in'}</button></li>)}</ul> : <p className="mt-2 text-sm text-muted">No registrations to display.</p>}</section>}
    {((tab === 'Departments' && staff) || (tab === 'Access' && role === 'admin')) && <section className={`${panel} mt-4 max-w-xl`}><h2 className="mb-2 text-lg font-bold">{tab === 'Access' ? 'Assign a role' : 'Manage department assignments'}</h2><p className="mb-3 text-sm text-muted">Use a verified test account UUID. Department leaders need both the department leader role and a leader assignment.</p><form className="grid gap-3" onSubmit={e => assign(e,tab === 'Access' ? 'role' : 'department')}><label className="text-sm font-semibold">Account UUID<input className={control} name="user" required pattern="[a-fA-F0-9-]{36}"/></label>{tab === 'Access' ? <label className="text-sm font-semibold">Role<select className={control} name="role">{['member','department_leader','youth_leader','admin'].map(value => <option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select></label> : <>{selectDepartment()}<label className="text-sm font-semibold">Assignment<select className={control} name="assignment"><option value="join">Member</option><option value="lead">Leader</option><option value="remove">Remove</option></select></label></>}<button className={action} disabled={busy}>Save assignment</button></form></section>}
  </div>
}
