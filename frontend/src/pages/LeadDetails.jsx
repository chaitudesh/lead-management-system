import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errorText } from '../api'
import { Field, Status, useLoad } from '../components'

const blank = { status_id: '', message: '', next_date: '' }

export default function LeadDetails() {
  const { id } = useParams()
  const { data: lead, loading, error, reload } = useLoad(`/leads/${id}`)
  const statuses = useLoad('/statuses')
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  if (!lead) return <Status loading={loading} error={error} />
  const bind = (k) => ({ value: form[k], error: errors[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function submit(e) {
    e.preventDefault()
    const found = {}
    if (!form.status_id) found.status_id = 'Select a status.'
    if (!form.message.trim()) found.message = 'Message is required.'
    setErrors(found)
    setResult(null)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await api.post(`/leads/${id}/updates`, form)
      setForm(blank)
      setResult({ type: 'success', text: 'Update added.' })
      reload()
    } catch (err) {
      setErrors(err.response?.data?.errors || {})
      setResult({ type: 'danger', text: errorText(err) })
    }
    setBusy(false)
  }

  return (
    <div className="row g-4">
      <div className="col-lg-5">
        <div className="themed-card mb-4">
          <h1 className="h4">{lead.name}</h1>
          <p className="mb-1">{lead.country_code} {lead.phone}</p>
          <p className="mb-1">Status: {lead.status}</p>
          <p className="small text-muted">Created by {lead.creator} on {lead.created_at}. Last updated {lead.updated_at}.</p>
          <Link className="btn dashboard-btn-secondary" to={`/leads/${id}/edit`}>Edit lead</Link>
        </div>
        <form className="themed-form" onSubmit={submit} noValidate>
          <span className="themed-form-eyebrow">Lead activity</span>
          <h2 className="h5">Add an update</h2>
          {result && <div className={`alert alert-${result.type}`}>{result.text}</div>}
          <Field label="Status" as="select" {...bind('status_id')}>
            <option value="">Select status</option>
            {statuses.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Field>
          <Field label="Message" as="textarea" rows={3} {...bind('message')} />
          <Field label="Next interaction date (optional)" type="date" {...bind('next_date')} />
          <button className="btn dashboard-btn-primary" disabled={busy}>Add update</button>
        </form>
      </div>
      <div className="col-lg-7">
        <h2 className="h5">History</h2>
        {!lead.history.length && <p className="text-muted">No updates yet.</p>}
        {lead.history.map((h) => (
          <div className="card card-body mb-2" key={h.id}>
            <div><strong>{h.status}</strong>, by {h.user} on {h.created_at}</div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{h.message}</div>
            {h.next_date && <small className="text-muted">Next interaction: {h.next_date}</small>}
          </div>
        ))}
      </div>
    </div>
  )
}
