import { useCallback, useEffect, useState } from 'react'
import api, { errorText } from './api'

export function useLoad(url, params) {
  const [state, setState] = useState({ loading: true })
  const [version, setVersion] = useState(0)
  const key = JSON.stringify(params)
  useEffect(() => {
    let stale = false
    setState((s) => ({ data: s.url === url ? s.data : undefined, url, loading: true }))
    api.get(url, { params })
      .then((r) => !stale && setState({ data: r.data, url }))
      .catch((e) => !stale && setState({ error: errorText(e), url }))
    return () => { stale = true }
  }, [url, key, version])
  return { ...state, reload: useCallback(() => setVersion((v) => v + 1), []) }
}

export const Status = ({ loading, error }) => (
  <>
    {loading && <div className="text-center py-3"><div className="spinner-border" role="status" aria-label="Loading" /></div>}
    {error && <div className="alert alert-danger">{error}</div>}
  </>
)

export function Field({ label, error, as: Tag = 'input', children, ...props }) {
  const base = Tag === 'select' ? 'form-select' : 'form-control'
  return (
    <label className="themed-field d-block mb-3">
      <span className="form-label d-block">{label}</span>
      <Tag className={`${base} ${error ? 'is-invalid' : ''}`} {...props}>{children}</Tag>
      {error && <span className="invalid-feedback d-block">{error}</span>}
    </label>
  )
}

export function Table({ heads, rows, empty }) {
  if (!rows.length) return <p className="text-muted py-3">{empty}</p>
  return (
    <div className="table-responsive bg-white border rounded">
      <table className="table table-hover align-middle mb-0">
        <thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  )
}

export const Confirm = ({ message, onYes, onNo }) => (
  <div className="modal d-block" style={{ background: '#0008' }} role="dialog" aria-modal="true">
    <div className="modal-dialog modal-dialog-centered">
      <div className="modal-content">
        <div className="modal-body">{message}</div>
        <div className="modal-footer">
          <button className="btn btn-outline-secondary" autoFocus onClick={onNo}>Cancel</button>
          <button className="btn btn-danger" onClick={onYes}>Delete lead</button>
        </div>
      </div>
    </div>
  </div>
)
