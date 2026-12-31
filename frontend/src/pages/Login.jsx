import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errorText } from '../api'
import { Field } from '../components'

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function submit(e) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(form.email) || !form.password) return setError('Enter a valid email and your password.')
    setBusy(true)
    try {
      const { data } = await api.post('/login', form)
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      onLogin(data.user)
      navigate('/')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand"><span className="app-brand-mark" aria-hidden="true">L</span><strong>Lead Management</strong></div>
      <form className="themed-form auth-form" onSubmit={submit} noValidate>
        <span className="themed-form-eyebrow">Welcome back</span>
        <h1>Log in to your account</h1>
        <p>Access your lead pipeline and follow-up schedule.</p>
        {error && <div className="alert alert-danger">{error}</div>}
        <Field label="Email" type="email" autoComplete="username" {...bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...bind('password')} />
        <button className="btn dashboard-btn-primary w-100" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
    </div>
  )
}
