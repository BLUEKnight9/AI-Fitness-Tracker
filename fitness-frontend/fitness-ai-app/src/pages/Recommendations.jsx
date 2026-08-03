import { useState, useEffect } from 'react';
import {
  Sparkles, TrendingUp, Lightbulb, ShieldCheck,
  BarChart2, ChevronDown, ChevronUp, RefreshCw,
  Calendar, Dumbbell,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getUserRecommendations } from '../api/recommendations';
import ActivityBadge from '../components/ui/ActivityBadge';
import './Recommendations.css';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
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

function RecCard({ rec }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`rec-card ${expanded ? 'rec-card--expanded' : ''}`}>
      {/* Header */}
      <div className="rec-card__top" onClick={() => setExpanded((v) => !v)}>
        <div className="rec-card__left">
          <ActivityBadge type={rec.activityType} size="md" />
          <div className="rec-card__meta">
            <span className="rec-card__date">
              <Calendar size={12} />
              {formatDate(rec.createdAt)}
            </span>
            <span className="rec-card__time">{formatTime(rec.createdAt)}</span>
          </div>
        </div>
        <button
          className="rec-card__toggle"
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Analysis summary — always visible */}
      <div className="rec-card__summary">
        <div className="rec-summary-label">
          <BarChart2 size={13} /> Analysis
        </div>
        <p className="rec-summary-text">{rec.recommendation}</p>
      </div>

      {/* Expanded sections */}
      {expanded && (
        <div className="rec-card__body">
          {rec.improvements?.length > 0 && (
            <div className="rec-section">
              <div className="rec-section__title rec-section__title--purple">
                <TrendingUp size={13} /> Improvements
              </div>
              <ul className="rec-list">
                {rec.improvements.map((item, i) => (
                  <li key={i} className="rec-list__item rec-list__item--purple">{item}</li>
                ))}
              </ul>
            </div>
          )}

          {rec.suggestions?.length > 0 && (
            <div className="rec-section">
              <div className="rec-section__title rec-section__title--green">
                <Lightbulb size={13} /> Next Workout Suggestions
              </div>
              <ul className="rec-list">
                {rec.suggestions.map((item, i) => (
                  <li key={i} className="rec-list__item rec-list__item--green">{item}</li>
                ))}
              </ul>
            </div>
          )}

          {rec.safety?.length > 0 && (
            <div className="rec-section">
              <div className="rec-section__title rec-section__title--orange">
                <ShieldCheck size={13} /> Safety Tips
              </div>
              <ul className="rec-list">
                {rec.safety.map((item, i) => (
                  <li key={i} className="rec-list__item rec-list__item--orange">{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Recommendations() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('ALL');

  const ACTIVITY_TYPES = [
    'ALL','RUNNING','WALKING','CYCLING','SWIMMING','YOGA','CARDIO','WEIGHT_TRAINING',
  ];

  async function fetchRecs() {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getUserRecommendations(user.id);
      // Sort newest first
      const sorted = [...(res.data || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setRecommendations(sorted);
    } catch (err) {
      setError('Failed to load recommendations. Make sure the AI service is running.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRecs();
  }, [user?.id]);

  const filtered = filter === 'ALL'
    ? recommendations
    : recommendations.filter((r) => r.activityType === filter);

  return (
    <div className="recommendations-page">
      {/* Header */}
      <div className="rec-page__header">
        <div>
          <h1 className="rec-page__title">
            <Sparkles size={22} /> AI Insights
          </h1>
          <p className="rec-page__subtitle">
            Personalized recommendations generated by AI after each workout
          </p>
        </div>
        <button className="refresh-btn" onClick={fetchRecs} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spinning' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats bar */}
      {!loading && recommendations.length > 0 && (
        <div className="rec-stats-bar">
          <div className="rec-stat-item">
            <span className="rec-stat-value">{recommendations.length}</span>
            <span className="rec-stat-label">Total Insights</span>
          </div>
          <div className="rec-stat-divider" />
          <div className="rec-stat-item">
            <span className="rec-stat-value">
              {[...new Set(recommendations.map((r) => r.activityType))].length}
            </span>
            <span className="rec-stat-label">Activity Types</span>
          </div>
          <div className="rec-stat-divider" />
          <div className="rec-stat-item">
            <span className="rec-stat-value">
              {recommendations[0]
                ? formatDate(recommendations[0].createdAt)
                : '—'}
            </span>
            <span className="rec-stat-label">Latest</span>
          </div>
        </div>
      )}

      {/* Filter chips */}
      {!loading && recommendations.length > 0 && (
        <div className="rec-filters">
          {ACTIVITY_TYPES.filter(
            (t) => t === 'ALL' || recommendations.some((r) => r.activityType === t)
          ).map((t) => (
            <button
              key={t}
              className={`filter-chip ${filter === t ? 'filter-chip--active' : ''}`}
              onClick={() => setFilter(t)}
            >
              {t === 'ALL' ? 'All' : t.replace('_', ' ')}
              {t !== 'ALL' && (
                <span className="filter-chip__count">
                  {recommendations.filter((r) => r.activityType === t).length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {loading && (
        <div className="rec-list-container">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rec-card">
              <div className="rec-card__top">
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <Skeleton width={100} height={26} radius={20} />
                  <Skeleton width={80} height={14} />
                </div>
              </div>
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Skeleton height={14} />
                <Skeleton height={14} width="80%" />
                <Skeleton height={14} width="60%" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rec-error">
          <p>{error}</p>
          <button className="btn-outline" onClick={fetchRecs}>Try Again</button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rec-empty">
          {recommendations.length === 0 ? (
            <>
              <Dumbbell size={48} />
              <h3>No insights yet</h3>
              <p>Log an activity and AI will automatically generate personalized recommendations for you.</p>
            </>
          ) : (
            <>
              <Sparkles size={48} />
              <h3>No {filter.replace('_', ' ')} insights</h3>
              <p>Try a different filter or log a {filter.replace('_', ' ')} activity.</p>
            </>
          )}
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="rec-list-container">
          {filtered.map((rec) => (
            <RecCard key={rec.id} rec={rec} />
          ))}
        </div>
      )}
    </div>
  );
}
