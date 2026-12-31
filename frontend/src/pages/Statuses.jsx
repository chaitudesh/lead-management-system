import { useState } from 'react'
import api, { errorText } from '../api'
import { Field, Status, useLoad } from '../components'

const blank = { name: '', is_active: 1 }

export default function Statuses() {
  const statuses = useLoad('/statuses/manage')
  const [page, setPage] = useState(1)
  const perPage = 10
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const bind = (key) => ({
    value: form[key],
    error: errors[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  })

  function open(status = blank) {
    setForm({ ...status })
    setErrors({})
    setResult(null)
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setResult(null)
    try {
      const payload = { ...form, is_active: Number(form.is_active) }
      form.id ? await api.put(`/statuses/${form.id}`, payload) : await api.post('/statuses', payload)
      open()
      statuses.reload()
      setResult({ type: 'success', text: 'Status saved.' })
    } catch (error) {
      const found = error.response?.data?.errors
      setErrors(found || {})
      setResult({ type: 'danger', text: found ? Object.values(found).join(' ') : errorText(error) })
    } finally {
      setBusy(false)
    }
  }

  async function remove(status) {
    if (!window.confirm(`Delete ${status.name}? This is only allowed when it is not in use.`)) return
    try {
      await api.delete(`/statuses/${status.id}`)
      statuses.reload()
      if (form.id === status.id) open()
      setResult({ type: 'success', text: 'Status deleted.' })
    } catch (error) {
      setResult({ type: 'danger', text: errorText(error) })
    }
  }

  async function toggle(status) {
    const activating = Number(status.is_active) !== 1
    try {
      await api.put(`/statuses/${status.id}`, { name: status.name, is_active: activating ? 1 : 0 })
      statuses.reload()
      setResult({ type: 'success', text: `Status ${activating ? 'activated' : 'deactivated'}.` })
    } catch (error) {
      setResult({ type: 'danger', text: errorText(error) })
    }
  }

  const pagedStatuses = statuses.data?.slice((page - 1) * perPage, page * perPage) || []
  const totalPages = statuses.data ? Math.max(1, Math.ceil(statuses.data.length / perPage)) : 1

  return (
    <div className="row g-4">
      <div className="col-lg-8">
        <h1 className="h4">Lead statuses</h1>
        <p className="text-muted">Manage statuses available to lead forms and updates.</p>
        {result && <div className={`alert alert-${result.type}`}>{result.text}</div>}
        <Status loading={statuses.loading} error={statuses.error} />
        {statuses.data && (
          <div className="table-responsive bg-white border rounded">
            <table className="table table-hover align-middle mb-0">
              <thead><tr><th>Name</th><th>State</th><th>Actions</th></tr></thead>
              <tbody>
                {pagedStatuses.map((status) => (
                  <tr key={status.id}>
                    <td>{status.name}</td>
                    <td><span className={`badge ${Number(status.is_active) === 1 ? 'text-bg-success' : 'text-bg-secondary'}`}>{Number(status.is_active) === 1 ? 'Active' : 'Inactive'}</span></td>
                    <td className="text-nowrap">
                      <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => open(status)}>Edit</button>
                      <button
                        className={`btn btn-sm me-2 ${Number(status.is_active) === 1 ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => toggle(status)}
                      >
                        {Number(status.is_active) === 1 ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(status)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {statuses.data && (
          <div className="table-pagination d-flex justify-content-between align-items-center gap-2 mt-3">
            <button className="btn btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages} ({statuses.data.length} statuses)</span>
            <button className="btn btn-outline-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      <div className="col-lg-4">
        <form className="themed-form" onSubmit={submit} noValidate>
          <span className="themed-form-eyebrow">Status configuration</span>
          <h2 className="h5">{form.id ? 'Edit status' : 'Add status'}</h2>
          <p className="themed-form-description">Inactive statuses cannot be selected for leads.</p>
          <Field label="Name" maxLength={50} {...bind('name')} />
          <Field label="State" as="select" {...bind('is_active')}>
            <option value={1}>Active</option>
            <option value={0}>Inactive</option>
          </Field>
          <div className="themed-form-actions">
            <button className="btn dashboard-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save status'}</button>
            {form.id && <button type="button" className="btn dashboard-btn-secondary" onClick={() => open()}>Cancel</button>}
          </div>
        </form>
      </div>
    </div>
  )
}
