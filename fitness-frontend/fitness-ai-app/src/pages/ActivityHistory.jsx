import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList, Flame, Clock, Calendar,
  ChevronDown, ChevronUp, Sparkles,
  RefreshCw, Dumbbell, Search, X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getActivities } from '../api/activities';
import { getActivityRecommendation } from '../api/recommendations';
import ActivityBadge from '../components/ui/ActivityBadge';
import './ActivityHistory.css';

/* ── helpers ── */
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });
}

function Skeleton({ width = '100%', height = 16, radius = 6 }) {
  return <div className="skeleton" style={{ width, height, borderRadius: radius }} />;
}

/* ── Single activity row with expandable AI rec ── */
function ActivityRow({ activity }) {
  const [expanded, setExpanded] = useState(false);
  const [rec, setRec] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recFetched, setRecFetched] = useState(false);

  async function handleExpand() {
    const next = !expanded;
    setExpanded(next);
    // Fetch recommendation only once on first expand
    if (next && !recFetched) {
      setRecLoading(true);
      try {
        const res = await getActivityRecommendation(activity.id);
        if (res.data?.recommendation) setRec(res.data);
      } catch {
        // No recommendation yet — that's fine
      } finally {
        setRecLoading(false);
        setRecFetched(true);
      }
    }
  }

  const metrics = activity.additionalMetrics
    ? Object.entries(activity.additionalMetrics)
    : [];

  return (
    <div className={`activity-row-card ${expanded ? 'activity-row-card--expanded' : ''}`}>
      {/* Main row */}
      <div className="activity-row-card__main" onClick={handleExpand}>
        <div className="activity-row-card__left">
          <ActivityBadge type={activity.type} size="md" />
          <div className="activity-row-card__meta">
            <span className="activity-row-card__date">
              <Calendar size={12} />
              {formatDate(activity.startTime || activity.createdAt)}
            </span>
            <span className="activity-row-card__time">
              {formatTime(activity.startTime || activity.createdAt)}
            </span>
          </div>
        </div>

        <div className="activity-row-card__stats">
          <div className="activity-stat">
            <Flame size={13} />
            <span>{activity.caloriesBurned} kcal</span>
          </div>
          <div className="activity-stat">
            <Clock size={13} />
            <span>{activity.duration} min</span>
          </div>
        </div>

        <button
          className="activity-row-card__toggle"
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="activity-row-card__detail">
          {/* Additional metrics */}
          {metrics.length > 0 && (
            <div className="detail-section">
              <p className="detail-section__title">Metrics</p>
              <div className="metrics-grid">
                {metrics.map(([k, v]) => (
                  <div key={k} className="metric-chip">
                    <span className="metric-chip__key">{k}</span>
                    <span className="metric-chip__val">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Recommendation */}
          <div className="detail-section">
            <p className="detail-section__title ai-title">
              <Sparkles size={12} /> AI Recommendation
            </p>

            {recLoading && (
              <div className="rec-inline-loading">
                <div className="rec-inline-spinner" />
                <span>Loading recommendation…</span>
              </div>
            )}

            {!recLoading && !rec && recFetched && (
              <p className="rec-inline-empty">
                No recommendation yet for this activity.
              </p>
            )}

            {rec && !recLoading && (
              <div className="rec-inline">
                <p className="rec-inline__analysis">{rec.recommendation}</p>

                {rec.improvements?.length > 0 && (
                  <div className="rec-inline__section">
                    <span className="rec-inline__label rec-inline__label--purple">Improvements</span>
                    <ul className="rec-inline__list">
                      {rec.improvements.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {rec.suggestions?.length > 0 && (
                  <div className="rec-inline__section">
                    <span className="rec-inline__label rec-inline__label--green">Next Workouts</span>
                    <ul className="rec-inline__list">
                      {rec.suggestions.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {rec.safety?.length > 0 && (
                  <div className="rec-inline__section">
                    <span className="rec-inline__label rec-inline__label--orange">Safety</span>
                    <ul className="rec-inline__list">
                      {rec.safety.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main page ── */
export default function ActivityHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('newest');

  const TYPES = ['ALL','RUNNING','WALKING','CYCLING','SWIMMING','YOGA','CARDIO','WEIGHT_TRAINING'];

  async function fetchActivities() {
    setLoading(true);
    setError(null);
    try {
      const res = await getActivities();
      setActivities(res.data || []);
    } catch {
      setError('Failed to load activities. Make sure the activity service is running.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchActivities(); }, []);

  /* ── Derived stats ── */
  const totalCalories = activities.reduce((s, a) => s + (a.caloriesBurned || 0), 0);
  const totalMinutes  = activities.reduce((s, a) => s + (a.duration || 0), 0);
  const uniqueTypes   = [...new Set(activities.map((a) => a.type))].length;

  /* ── Filtered + sorted list ── */
  const filtered = activities
    .filter((a) => typeFilter === 'ALL' || a.type === typeFilter)
    .filter((a) => {
      if (!search.trim()) return true;
      return a.type.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => {
      const da = new Date(a.startTime || a.createdAt);
      const db = new Date(b.startTime || b.createdAt);
      return sortOrder === 'newest' ? db - da : da - db;
    });

  return (
    <div className="activity-history">
      {/* Header */}
      <div className="ah-header">
        <div>
          <h1 className="ah-title">
            <ClipboardList size={22} /> Activity History
          </h1>
          <p className="ah-subtitle">All your logged workouts in one place</p>
        </div>
        <div className="ah-header-actions">
          <button className="refresh-btn" onClick={fetchActivities} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spinning' : ''} />
            Refresh
          </button>
          <button className="btn-primary" onClick={() => navigate('/log-activity')}>
            <Dumbbell size={14} /> Log Activity
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {!loading && activities.length > 0 && (
        <div className="ah-stats-bar">
          <div className="ah-stat">
            <span className="ah-stat__value">{activities.length}</span>
            <span className="ah-stat__label">Total Workouts</span>
          </div>
          <div className="ah-stat-divider" />
          <div className="ah-stat">
            <span className="ah-stat__value">{totalCalories.toLocaleString()}</span>
            <span className="ah-stat__label">Total Calories</span>
          </div>
          <div className="ah-stat-divider" />
          <div className="ah-stat">
            <span className="ah-stat__value">{(totalMinutes / 60).toFixed(1)}h</span>
            <span className="ah-stat__label">Total Time</span>
          </div>
          <div className="ah-stat-divider" />
          <div className="ah-stat">
            <span className="ah-stat__value">{uniqueTypes}</span>
            <span className="ah-stat__label">Activity Types</span>
          </div>
        </div>
      )}

      {/* Controls */}
      {!loading && activities.length > 0 && (
        <div className="ah-controls">
          {/* Search */}
          <div className="ah-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search by type…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ah-search__input"
            />
            {search && (
              <button className="ah-search__clear" onClick={() => setSearch('')}>
                <X size={13} />
              </button>
            )}
          </div>

          {/* Sort */}
          <select
            className="ah-sort"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      )}

      {/* Type filter chips */}
      {!loading && activities.length > 0 && (
        <div className="ah-filters">
          {TYPES.filter(
            (t) => t === 'ALL' || activities.some((a) => a.type === t)
          ).map((t) => (
            <button
              key={t}
              className={`filter-chip ${typeFilter === t ? 'filter-chip--active' : ''}`}
              onClick={() => setTypeFilter(t)}
            >
              {t === 'ALL' ? 'All' : t.replace('_', ' ')}
              {t !== 'ALL' && (
                <span className="filter-chip__count">
                  {activities.filter((a) => a.type === t).length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="ah-list">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="activity-row-card">
              <div className="activity-row-card__main" style={{ cursor: 'default' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flex: 1 }}>
                  <Skeleton width={110} height={26} radius={20} />
                  <Skeleton width={100} height={14} />
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <Skeleton width={70} height={14} />
                  <Skeleton width={60} height={14} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="ah-error">
          <p>{error}</p>
          <button className="btn-outline" onClick={fetchActivities}>Try Again</button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && activities.length === 0 && (
        <div className="ah-empty">
          <Dumbbell size={48} />
          <h3>No activities yet</h3>
          <p>Start logging your workouts to see them here.</p>
          <button className="btn-primary" onClick={() => navigate('/log-activity')}>
            Log your first activity
          </button>
        </div>
      )}

      {/* No results after filter */}
      {!loading && !error && activities.length > 0 && filtered.length === 0 && (
        <div className="ah-empty">
          <Search size={40} />
          <h3>No results</h3>
          <p>Try a different filter or search term.</p>
          <button className="btn-outline" onClick={() => { setSearch(''); setTypeFilter('ALL'); }}>
            Clear filters
          </button>
        </div>
      )}

      {/* Activity list */}
      {!loading && !error && filtered.length > 0 && (
        <div className="ah-list">
          <p className="ah-count">
            Showing {filtered.length} of {activities.length} activities
          </p>
          {filtered.map((a) => (
            <ActivityRow key={a.id} activity={a} />
          ))}
        </div>
      )}
    </div>
  );
}
