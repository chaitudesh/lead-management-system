import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorText } from '../api'
import { Field, Status, useLoad } from '../components'

function Form({ id, initial }) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const statuses = useLoad('/statuses')
  const navigate = useNavigate()
  const bind = (k) => ({ value: form[k], error: errors[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const countryOptions = [
    { code: '+91', flag: '🇮🇳', initials: 'IND' },
    { code: '+1', flag: '🇺🇸', initials: 'USA' },
    { code: '+44', flag: '🇬🇧', initials: 'GBR' },
    { code: '+61', flag: '🇦🇺', initials: 'AUS' },
    { code: '+971', flag: '🇦🇪', initials: 'UAE' },
    { code: '+966', flag: '🇸🇦', initials: 'SAU' },
    { code: '+880', flag: '🇧🇩', initials: 'BGD' },
    { code: '+92', flag: '🇵🇰', initials: 'PAK' },
    { code: '+65', flag: '🇸🇬', initials: 'SGP' },
    { code: '+60', flag: '🇲🇾', initials: 'MYS' },
  ]
  const selectedCountry = countryOptions.find((country) => country.code === form.country_code)
  if (form.country_code && !selectedCountry) countryOptions.push({ code: form.country_code, flag: '🌐', initials: 'OTH' })

  async function submit(e) {
    e.preventDefault()
    const found = {}
    if (!form.name.trim()) found.name = 'Name is required.'
    if (!/^\+[1-9]\d{0,3}$/.test(form.country_code)) found.country_code = 'Use a format like +91.'
    if (!/^\d{6,15}$/.test(form.phone)) found.phone = 'Phone must be 6 to 15 digits.'
    if (!form.status_id) found.status_id = 'Select a status.'
    setErrors(found)
    setError('')
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      const { data } = id ? await api.put(`/leads/${id}`, form) : await api.post('/leads', form)
      navigate(`/leads/${id || data.id}`)
    } catch (err) {
      if (err.response?.data?.errors) setErrors(err.response.data.errors)
      else setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form className="themed-form mx-auto" style={{ maxWidth: 520 }} onSubmit={submit} noValidate>
      <span className="themed-form-eyebrow">Lead information</span>
      <h1 className="h4 mb-2">{id ? 'Edit lead' : 'Add a new lead'}</h1>
      <p className="themed-form-description mb-4">Keep contact details and pipeline status up to date.</p>
      <Status error={error || statuses.error} />
      <Field label="Name" maxLength={100} {...bind('name')} />
      <label className="themed-field d-block mb-3">
        <span className="form-label d-block">Phone</span>
        <div className="phone-field-group">
          <select className={`form-select ${errors.country_code ? 'is-invalid' : ''}`} aria-label="Country code" value={form.country_code} onChange={bind('country_code').onChange}>
            {countryOptions.map((country) => <option key={country.code} value={country.code}>{country.initials} ({country.code})</option>)}
          </select>
          <input className={`form-control ${errors.phone ? 'is-invalid' : ''}`} type="tel" value={form.phone} onChange={bind('phone').onChange} aria-label="Phone number" />
        </div>
        {(errors.country_code || errors.phone) && <span className="invalid-feedback d-block">{errors.country_code || errors.phone}</span>}
      </label>
      <Field label="Status" as="select" {...bind('status_id')}>
        <option value="">Select status</option>
        {statuses.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </Field>
      <div className="themed-form-actions">
        <button className="btn dashboard-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save lead'}</button>
        <button type="button" className="btn dashboard-btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
      </div>
    </form>
  )
}

function Edit({ id }) {
  const { data, loading, error } = useLoad(`/leads/${id}`)
  return data ? <Form id={id} initial={data} /> : <Status loading={loading} error={error} />
}

export default function LeadForm() {
  const { id } = useParams()
  return id ? <Edit id={id} key={id} /> : <Form key="new" initial={{ name: '', country_code: '+91', phone: '', status_id: '' }} />
}
