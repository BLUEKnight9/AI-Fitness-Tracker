import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame, Clock, Activity, TrendingUp,
  Plus, ChevronRight, Sparkles, Calendar,
  Dumbbell,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import StatCard from '../components/ui/StatCard';
import ActivityBadge from '../components/ui/ActivityBadge';
import { useAuth } from '../auth/AuthContext';
import { getActivities } from '../api/activities';
import { getUserRecommendations } from '../api/recommendations';
import './Dashboard.css';

/* ── helpers ── */
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
  });
}
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });
}

const COLORS = ['#6366f1','#10b981','#f59e0b','#3b82f6','#ef4444','#8b5cf6','#06b6d4'];

/* ── Custom Tooltip ── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="chart-tooltip__value">
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
}

/* ── Skeleton ── */
function Skeleton({ width = '100%', height = 20, radius = 6 }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: radius }}
    />
  );
}

export default function Dashboard() {
  const [activities, setActivities] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  // user.id is the Keycloak subject (sub claim) — same value the gateway
  // injects as X-User-ID and what activity-service stores as userId
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    async function fetchData() {
      try {
        const [actRes, recRes] = await Promise.allSettled([
          getActivities(),
          getUserRecommendations(userId),
        ]);
        if (actRes.status === 'fulfilled') setActivities(actRes.value.data);
        if (recRes.status === 'fulfilled') setRecommendations(recRes.value.data);
      } catch (_) {
        // silently fall back to demo data
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [userId]);

  /* ── Derived stats ── */
  const totalCalories = activities.reduce((s, a) => s + (a.caloriesBurned || 0), 0);
  const totalMinutes  = activities.reduce((s, a) => s + (a.duration || 0), 0);
  const totalHours    = (totalMinutes / 60).toFixed(1);

  // Weekly calories chart data (last 7 days)
  const weeklyData = (() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return { date: d, label: d.toLocaleDateString('en-US', { weekday: 'short' }), calories: 0, duration: 0 };
    });
    activities.forEach((a) => {
      const aDate = new Date(a.startTime || a.createdAt);
      const idx = days.findIndex(
        (d) => d.date.toDateString() === aDate.toDateString()
      );
      if (idx !== -1) {
        days[idx].calories += a.caloriesBurned || 0;
        days[idx].duration += a.duration || 0;
      }
    });
    return days.map((d) => ({ name: d.label, Calories: d.calories, Duration: d.duration }));
  })();

  // Activity type breakdown
  const typeBreakdown = (() => {
    const map = {};
    activities.forEach((a) => {
      map[a.type] = (map[a.type] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  })();

  const recentActivities = [...activities]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const latestRec = recommendations[0];

  const chartData = weeklyData;
  const pieData   = typeBreakdown.length > 0 ? typeBreakdown : [];

  return (
    <div className="dashboard">
      {/* ── Header ── */}
      <div className="dashboard__header">
        <div>
          <h1 className="dashboard__title">
            {user?.firstName ? `Hey, ${user.firstName} 👋` : 'Dashboard'}
          </h1>
          <p className="dashboard__subtitle">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link to="/log-activity" className="btn-primary">
          <Plus size={16} />
          Log Activity
        </Link>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card">
              <Skeleton height={40} width={40} radius={10} />
              <Skeleton height={32} width="60%" />
              <Skeleton height={14} width="40%" />
            </div>
          ))
        ) : (
          <>
            <StatCard
              icon={Activity}
              label="Total Activities"
              value={activities.length}
              sub="All time"
              color="primary"
            />
            <StatCard
              icon={Flame}
              label="Calories Burned"
              value={totalCalories > 0 ? totalCalories.toLocaleString() : 0}
              sub="All time"
              color="warning"
            />
            <StatCard
              icon={Clock}
              label="Hours Trained"
              value={totalHours}
              sub="All time"
              color="success"
            />
            <StatCard
              icon={TrendingUp}
              label="AI Insights"
              value={recommendations.length}
              sub="Generated"
              color="info"
            />
          </>
        )}
      </div>

      {/* ── Charts Row ── */}
      <div className="charts-row">
        {/* Weekly Calories Area Chart */}
        <div className="chart-card chart-card--wide">
          <div className="chart-card__header">
            <div>
              <h3 className="chart-card__title">Weekly Activity</h3>
              <p className="chart-card__sub">Calories burned this week</p>
            </div>
            <div className="chart-legend">
              <span className="legend-dot legend-dot--primary" />
              <span>Calories</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="Calories"
                stroke="#6366f1"
                strokeWidth={2.5}
                fill="url(#calGrad)"
                dot={{ fill: '#6366f1', r: 4, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: '#818cf8' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Activity Type Pie */}
        <div className="chart-card">
          <div className="chart-card__header">
            <div>
              <h3 className="chart-card__title">Activity Mix</h3>
              <p className="chart-card__sub">By type</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v, n) => [v, n.replace('_', ' ')]}
                contentStyle={{
                  background: '#16161d',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 8,
                  color: '#f4f4f5',
                  fontSize: 13,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pie-legend">
            {pieData.slice(0, 4).map((d, i) => (
              <div key={d.name} className="pie-legend__item">
                <span className="pie-legend__dot" style={{ background: COLORS[i % COLORS.length] }} />
                <span>{d.name.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Duration Bar Chart ── */}
      <div className="chart-card chart-card--full">
        <div className="chart-card__header">
          <div>
            <h3 className="chart-card__title">Duration Trend</h3>
            <p className="chart-card__sub">Minutes per day this week</p>
          </div>
          <div className="chart-legend">
            <span className="legend-dot legend-dot--success" />
            <span>Minutes</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="Duration" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Bottom Row ── */}
      <div className="bottom-row">
        {/* Recent Activities */}
        <div className="section-card">
          <div className="section-card__header">
            <h3 className="section-card__title">
              <Dumbbell size={16} />
              Recent Activities
            </h3>
            <Link to="/activities" className="see-all">
              See all <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="activity-row skeleton-row">
                <Skeleton width={80} height={26} radius={20} />
                <Skeleton width={60} height={14} />
                <Skeleton width={50} height={14} />
              </div>
            ))
          ) : recentActivities.length > 0 ? (
            <div className="activity-list">
              {recentActivities.map((a) => (
                <div key={a.id} className="activity-row">
                  <ActivityBadge type={a.type} />
                  <div className="activity-row__meta">
                    <span className="activity-row__date">
                      <Calendar size={12} />
                      {formatDate(a.startTime || a.createdAt)}
                    </span>
                    <span className="activity-row__time">
                      {formatTime(a.startTime || a.createdAt)}
                    </span>
                  </div>
                  <div className="activity-row__stats">
                    <span className="stat-pill stat-pill--orange">
                      <Flame size={11} /> {a.caloriesBurned} kcal
                    </span>
                    <span className="stat-pill stat-pill--blue">
                      <Clock size={11} /> {a.duration} min
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Dumbbell size={32} />
              <p>No activities yet</p>
              <Link to="/log-activity" className="btn-primary btn-sm">Log your first</Link>
            </div>
          )}
        </div>

        {/* Latest AI Insight */}
        <div className="section-card ai-card">
          <div className="section-card__header">
            <h3 className="section-card__title">
              <Sparkles size={16} />
              Latest AI Insight
            </h3>
            <Link to="/recommendations" className="see-all">
              View all <ChevronRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Skeleton height={16} />
              <Skeleton height={16} width="80%" />
              <Skeleton height={16} width="60%" />
            </div>
          ) : latestRec ? (
            <div className="ai-insight">
              <div className="ai-insight__type">
                <ActivityBadge type={latestRec.activityType} size="sm" />
                <span className="ai-insight__date">
                  {formatDate(latestRec.createdAt)}
                </span>
              </div>
              <p className="ai-insight__text">{latestRec.recommendation}</p>
              {latestRec.improvements?.length > 0 && (
                <div className="ai-insight__section">
                  <p className="ai-insight__section-title">Improvements</p>
                  <ul className="ai-insight__list">
                    {latestRec.improvements.slice(0, 2).map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              )}
              {latestRec.safety?.length > 0 && (
                <div className="ai-insight__section">
                  <p className="ai-insight__section-title safety">Safety</p>
                  <ul className="ai-insight__list ai-insight__list--safety">
                    {latestRec.safety.slice(0, 2).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <Sparkles size={32} />
              <p>Log an activity to get AI insights</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
