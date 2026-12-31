import { Link } from 'react-router-dom'
import { Status, useLoad } from '../components'

const statusColors = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#f59e0b', '#ef4444']

function Icon({ name, size = 20 }) {
  const paths = {
    leads: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    follow: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    recent: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
}

function displayDate(value) {
  if (!value) return 'No date'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
}

export default function Dashboard() {
  const { data, loading, error } = useLoad('/dashboard')
  if (!data) return <Status loading={loading} error={error} />

  const statuses = data.by_status || []
  const total = data.total || 0
  const maxStatus = Math.max(...statuses.map((item) => Number(item.total)), 1)
  const followUps = data.upcoming || []
  const recent = data.recent || []

  return (
    <div className="dashboard-theme">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">Sales overview</span>
          <h1>Lead dashboard</h1>
          <p>Stay on top of your pipeline and follow up at the right time.</p>
        </div>
        <div className="dashboard-actions">
          <Link className="btn dashboard-btn-secondary" to="/leads"><Icon name="list" size={18} /> View leads</Link>
          <Link className="btn dashboard-btn-primary" to="/leads/new"><Icon name="plus" size={18} /> Add lead</Link>
        </div>
      </section>

      <section className="dashboard-kpis" aria-label="Lead summary">
        <article className="dashboard-kpi dashboard-kpi-total">
          <div className="dashboard-kpi-icon"><Icon name="leads" /></div>
          <div>
            <span>Total leads</span>
            <strong>{total}</strong>
            <small>All leads in your pipeline</small>
          </div>
        </article>
        {statuses.slice(0, 3).map((item, index) => (
          <article className="dashboard-kpi" key={item.status}>
            <div className="dashboard-kpi-icon" style={{ color: statusColors[index], background: `${statusColors[index]}16` }}>
              <Icon name="follow" />
            </div>
            <div>
              <span>{item.status}</span>
              <strong>{item.total}</strong>
              <small>{total ? `${Math.round((item.total / total) * 100)}% of pipeline` : 'No leads yet'}</small>
            </div>
          </article>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-panel pipeline-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Pipeline health</h2>
              <p>Leads by current status</p>
            </div>
            <span className="dashboard-live">Live</span>
          </div>
          <div className="pipeline-chart">
            {statuses.map((item, index) => (
              <div className="pipeline-row" key={item.status}>
                <div className="pipeline-label">
                  <span>{item.status}</span>
                  <strong>{item.total}</strong>
                </div>
                <div className="pipeline-track">
                  <span style={{ width: `${(item.total / maxStatus) * 100}%`, background: statusColors[index % statusColors.length] }} />
                </div>
              </div>
            ))}
            {!statuses.length && <p className="dashboard-empty">No pipeline data available yet.</p>}
          </div>
        </section>

        <section className="dashboard-panel follow-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Upcoming follow-ups</h2>
              <p>Scheduled actions that need attention</p>
            </div>
            <div className="dashboard-heading-icon"><Icon name="follow" /></div>
          </div>
          <div className="dashboard-list">
            {followUps.map((lead) => (
              <Link className="dashboard-list-item" key={lead.id} to={`/leads/${lead.id}`}>
                <span className="dashboard-avatar">{initials(lead.name)}</span>
                <span className="dashboard-list-copy">
                  <strong>{lead.name}</strong>
                  <small>{lead.status || 'Follow-up scheduled'}</small>
                </span>
                <time>{displayDate(lead.next_date)}</time>
              </Link>
            ))}
            {!followUps.length && <div className="dashboard-empty-state">No follow-ups scheduled.</div>}
          </div>
        </section>

        <section className="dashboard-panel recent-panel">
          <div className="dashboard-panel-heading">
            <div>
              <h2>Recently active leads</h2>
              <p>Latest updates across your pipeline</p>
            </div>
            <Link className="dashboard-text-link" to="/leads">View all</Link>
          </div>
          <div className="dashboard-list">
            {recent.map((lead) => (
              <Link className="dashboard-list-item" key={lead.id} to={`/leads/${lead.id}`}>
                <span className="dashboard-avatar dashboard-avatar-purple">{initials(lead.name)}</span>
                <span className="dashboard-list-copy">
                  <strong>{lead.name}</strong>
                  <small>{lead.status || 'Lead updated'}</small>
                </span>
                <time>{displayDate(lead.updated_at)}</time>
              </Link>
            ))}
            {!recent.length && <div className="dashboard-empty-state">No recent lead activity.</div>}
          </div>
        </section>
      </div>
    </div>
  )
}
