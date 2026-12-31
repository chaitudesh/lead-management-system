import { useState } from 'react'
import api, { errorText } from '../api'
import { Field, Status, Table, useLoad } from '../components'

const blank = { name: '', email: '', password: '', role: 'user', is_active: 1 }

export default function Users() {
  const users = useLoad('/users')
  const [page, setPage] = useState(1)
  const perPage = 10
  const [form, setForm] = useState(blank)
  const [errors, setErrors] = useState({})
  const [result, setResult] = useState(null)
  const bind = (k) => ({ value: form[k], error: errors[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const open = (u) => { setForm(u); setErrors({}); setResult(null) }

  async function save(user) {
    setErrors({})
    setResult(null)
    try {
      user.id ? await api.put(`/users/${user.id}`, user) : await api.post('/users', user)
      setForm(blank)
      const action = user.id
        ? (Number(user.is_active) === 1 ? 'User activated.' : 'User deactivated.')
        : 'User created.'
      setResult({ type: 'success', text: action })
      users.reload()
    } catch (err) {
      const found = err.response?.data?.errors
      setErrors(found || {})
      setResult({ type: 'danger', text: found ? Object.values(found).join(' ') : errorText(err) })
    }
  }

  const pagedUsers = users.data?.slice((page - 1) * perPage, page * perPage) || []
  const totalPages = users.data ? Math.max(1, Math.ceil(users.data.length / perPage)) : 1

  function submit(e) {
    e.preventDefault()
    const found = {}
    if (!form.name.trim()) found.name = 'Name is required.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = 'Enter a valid email.'
    if ((!form.id || form.password) && (form.password || '').length < 8) found.password = 'Use at least 8 characters.'
    if (Object.keys(found).length) return setErrors(found)
    save(form)
  }

  return (
    <div className="row g-4">
      <div className="col-lg-8">
        <h1 className="h4">Users</h1>
        {result && <div className={`alert alert-${result.type}`}>{result.text}</div>}
        <Status loading={users.loading} error={users.error} />
        {users.data && <Table heads={['Name', 'Email', 'Role', 'Account', 'Actions']} empty="No users yet."
          rows={pagedUsers.map((u) => (
            <tr key={u.id}>
              <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td>
              <td>{Number(u.is_active) ? 'Active' : 'Inactive'}</td>
              <td className="text-nowrap">
                <button className="btn btn-sm btn-outline-secondary me-2" onClick={() => open({ ...u, password: '' })}>Edit</button>
                <button
                  className={`btn btn-sm ${Number(u.is_active) ? 'btn-outline-danger' : 'btn-outline-success'}`}
                  onClick={() => save({ ...u, is_active: Number(u.is_active) ? 0 : 1 })}
                >
                  {Number(u.is_active) ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))} />}
        {users.data && (
          <div className="table-pagination d-flex justify-content-between align-items-center gap-2 mt-3">
            <button className="btn btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages} ({users.data.length} users)</span>
            <button className="btn btn-outline-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      <div className="col-lg-4">
        <form className="themed-form" onSubmit={submit} noValidate>
          <span className="themed-form-eyebrow">Team access</span>
          <h2 className="h5">{form.id ? 'Edit user' : 'Add user'}</h2>
          <p className="themed-form-description">Manage account details and permissions.</p>
          <Field label="Name" {...bind('name')} />
          <Field label="Email" type="email" {...bind('email')} />
          <Field label={form.id ? 'New password (optional)' : 'Password'} type="password" autoComplete="new-password" {...bind('password')} />
          <Field label="Role" as="select" {...bind('role')}><option value="user">User</option><option value="admin">Admin</option></Field>
          <div className="themed-form-actions">
            <button className="btn dashboard-btn-primary">Save user</button>
            {form.id && <button type="button" className="btn dashboard-btn-secondary" onClick={() => open(blank)}>Cancel</button>}
          </div>
        </form>
      </div>
    </div>
  )
}
