import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorText } from '../api'
import { Confirm, Status, Table, useLoad } from '../components'

const blank = { search: '', status_id: '', page: 1 }

function Filters({ value, statuses, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value, page: 1 })
  return (
    <div className="row g-2 mb-3 lead-filters">
      <div className="col-12 col-md-6"><input className="form-control" aria-label="Search" placeholder="Search name or phone" value={value.search} onChange={set('search')} /></div>
      <div className="col-7 col-md-4">
        <select className="form-select" aria-label="Status" value={value.status_id} onChange={set('status_id')}>
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="col-5 col-md-2"><button className="btn btn-outline-secondary w-100" onClick={() => onChange(blank)}>Reset</button></div>
    </div>
  )
}

export default function Leads({ admin }) {
  const [filters, setFilters] = useState(blank)
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState(null)
  const statuses = useLoad('/statuses')
  const leads = useLoad('/leads', filters)
  const meta = leads.data?.meta
  const fail = (e) => setNotice({ type: 'danger', text: errorText(e) })

  async function remove() {
    setTarget(null)
    try {
      await api.delete(`/leads/${target.id}`)
      setNotice({ type: 'success', text: 'Lead deleted.' })
      if (leads.data.data.length === 1 && filters.page > 1) setFilters({ ...filters, page: filters.page - 1 })
      else leads.reload()
    } catch (e) { fail(e) }
  }

  async function exportCsv() {
    try {
      const { data } = await api.get('/leads/export', { params: filters, responseType: 'blob' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(data)
      a.download = 'leads.csv'
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) { fail(e) }
  }

  async function importCsv(e) {
    const input = e.target
    if (!input.files[0]) return
    const body = new FormData()
    body.append('file', input.files[0])
    try {
      const { data } = await api.post('/leads/import', body)
      setNotice({ type: data.failed ? 'warning' : 'success', text: `${data.imported} imported, ${data.failed} failed.`, rows: data.errors })
      leads.reload()
    } catch (err) { fail(err) }
    input.value = ''
  }

  return (
    <>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <h1 className="h4 me-auto">Leads</h1>
        {admin && <>
          <label className="btn btn-outline-secondary csv-action">
            <span aria-hidden="true">↑</span>
            <span>Import CSV</span>
            <input type="file" accept=".csv" className="visually-hidden" onChange={importCsv} />
          </label>
          <button className="btn btn-outline-secondary" onClick={exportCsv}>Export CSV</button>
        </>}
        <Link className="btn dashboard-btn-primary" to="/leads/new">Add lead</Link>
      </div>
      {notice && (
        <div className={`alert alert-${notice.type}`}>
          {notice.text}
          {notice.rows?.map((r) => <div key={r.row} className="small">Row {r.row}: {r.errors.join(' ')}</div>)}
        </div>
      )}
      <Filters value={filters} statuses={statuses.data || []} onChange={setFilters} />
      <Status loading={leads.loading} error={leads.error} />
      {leads.data && <>
        <Table heads={['Name', 'Phone', 'Status', ...(admin ? ['Creator'] : []), 'Actions']} empty="No leads match. Reset the filters or add a lead."
          rows={leads.data.data.map((l) => (
            <tr key={l.id}>
              <td><Link to={`/leads/${l.id}`}>{l.name}</Link></td>
              <td className="text-nowrap">{l.country_code} {l.phone}</td>
              <td><span className="badge text-bg-light border">{l.status}</span></td>
              {admin && <td>{l.creator}</td>}
              <td className="text-nowrap">
                <Link className="btn btn-sm btn-outline-secondary me-2" to={`/leads/${l.id}/edit`}>Edit</Link>
                <button className="btn btn-sm btn-outline-danger" onClick={() => setTarget(l)}>Delete</button>
              </td>
            </tr>
          ))} />
        <div className="d-flex justify-content-between align-items-center mt-3">
          <button className="btn btn-outline-secondary" disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</button>
          <span>Page {meta.current_page} of {meta.total_pages || 1} ({meta.total} leads)</span>
          <button className="btn btn-outline-secondary" disabled={filters.page >= meta.total_pages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</button>
        </div>
      </>}
      {target && <Confirm message={`Delete ${target.name}? Its history is deleted too.`} onYes={remove} onNo={() => setTarget(null)} />}
    </>
  )
}
