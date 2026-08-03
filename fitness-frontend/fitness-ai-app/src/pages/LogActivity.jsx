import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Dumbbell, Flame, Clock, Calendar,
  Plus, Trash2, ChevronDown, Sparkles,
  CheckCircle, ArrowLeft, TrendingUp,
  ShieldCheck, Lightbulb, BarChart2,
  RefreshCw, Ruler, Scale, Save,
} from 'lucide-react';
import { logActivity } from '../api/activities';
import { getActivityRecommendation } from '../api/recommendations';
import { getUserProfile, updateUserProfile } from '../api/users';
import { useAuth } from '../auth/AuthContext';
import Toast from '../components/ui/Toast';
import ActivityBadge from '../components/ui/ActivityBadge';
import {
  calculateBmi,
  calculateBmr,
  estimateCaloriesBurned,
  hasFitnessProfile,
} from '../utils/fitnessCalculations';
import './LogActivity.css';

const ACTIVITY_TYPES = [
  { value: 'RUNNING',         label: 'Running',         emoji: '🏃' },
  { value: 'WALKING',         label: 'Walking',         emoji: '🚶' },
  { value: 'CYCLING',         label: 'Cycling',         emoji: '🚴' },
  { value: 'SWIMMING',        label: 'Swimming',        emoji: '🏊' },
  { value: 'YOGA',            label: 'Yoga',            emoji: '🧘' },
  { value: 'CARDIO',          label: 'Cardio',          emoji: '❤️' },
  { value: 'WEIGHT_TRAINING', label: 'Weight Training', emoji: '🏋️' },
];

const METRIC_SUGGESTIONS = {
  RUNNING:         ['pace', 'distance', 'heartRate', 'steps'],
  WALKING:         ['distance', 'steps', 'heartRate'],
  CYCLING:         ['distance', 'speed', 'heartRate', 'cadence'],
  SWIMMING:        ['laps', 'distance', 'strokeRate'],
  YOGA:            ['flexibility', 'breathingRate'],
  CARDIO:          ['heartRate', 'maxHeartRate', 'sets'],
  WEIGHT_TRAINING: ['sets', 'reps', 'weight', 'restTime'],
};

const initialForm = {
  type: '',
  duration: '',
  startTime: new Date().toISOString().slice(0, 16),
  additionalMetrics: [],
};

const initialProfileForm = {
  heightCm: '',
  weightKg: '',
};

// Poll for AI recommendation. Starts after 2s, retries every 2s for up to 20s total.
async function pollRecommendation(activityId, maxAttempts = 10, intervalMs = 2000, onAttempt) {
  // Initial wait to give RabbitMQ and the AI service a moment before first check
  await new Promise((r) => setTimeout(r, 2000));
  for (let i = 0; i < maxAttempts; i++) {
    onAttempt?.(i + 1);
    try {
      const res = await getActivityRecommendation(activityId);
      // 200 with data = recommendation is ready
      if (res.data && res.data.recommendation) return res.data;
    } catch {
      // 404 = not generated yet, keep polling
      // any other error = also keep polling
    }
    if (i < maxAttempts - 1) await new Promise((r) => setTimeout(r, intervalMs));
  }
  return null;
}

export default function LogActivity() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // After submit: track the saved activity + AI recommendation
  const [savedActivity, setSavedActivity] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [recLoading, setRecLoading] = useState(false);
  const [recFailed, setRecFailed] = useState(false);
  const [pollAttempt, setPollAttempt] = useState(0);
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState(initialProfileForm);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});

  const userId = user?.id;
  const fitnessProfileReady = hasFitnessProfile(profile);

  useEffect(() => {
    async function loadProfile() {
      setProfileLoading(true);
      try {
        const res = await getUserProfile();
        setProfile(res.data);
        setProfileForm({
          heightCm: res.data?.heightCm || '',
          weightKg: res.data?.weightKg || '',
        });
      } catch (err) {
        const status = err?.response?.status;
        // 404 = user synced but no body stats yet — that's normal for first login
        if (status === 404 || status === 500) {
          // Profile not found yet — show the gate form
          setProfile(null);
        } else {
          setToast({
            message: 'Failed to load body stats. Please check the user service.',
            type: 'error',
          });
        }
      } finally {
        setProfileLoading(false);
      }
    }

    loadProfile();
  }, []);

  const profileBmrPreview = useMemo(
    () => calculateBmr(profileForm.heightCm, profileForm.weightKg),
    [profileForm.heightCm, profileForm.weightKg]
  );

  const profileBmiPreview = useMemo(
    () => calculateBmi(profileForm.heightCm, profileForm.weightKg),
    [profileForm.heightCm, profileForm.weightKg]
  );

  const estimatedCalories = useMemo(
    () => estimateCaloriesBurned({
      type: form.type,
      duration: form.duration,
      bmr: profile?.bmr || profileBmrPreview,
      additionalMetrics: form.additionalMetrics,
    }),
    [form.type, form.duration, form.additionalMetrics, profile?.bmr, profileBmrPreview]
  );

  /* ── Validation ── */
  function validate() {
    const e = {};
    if (!form.type)                        e.type          = 'Please select an activity type';
    if (!form.duration || form.duration <= 0) e.duration   = 'Duration must be greater than 0';
    if (!fitnessProfileReady)              e.profile       = 'Save height and weight before logging activity';
    if (fitnessProfileReady && !estimatedCalories) e.caloriesBurned = 'Complete activity details to estimate calories';
    if (!form.startTime)                   e.startTime     = 'Start time is required';
    form.additionalMetrics.forEach((m, i) => {
      if (!m.key.trim())   e[`metric_key_${i}`]   = 'Key required';
      if (!m.value.trim()) e[`metric_value_${i}`] = 'Value required';
    });
    return e;
  }

  /* ── Form handlers ── */
  function handleTypeSelect(value) {
    setForm((f) => ({ ...f, type: value, additionalMetrics: [] }));
    setErrors((e) => ({ ...e, type: undefined }));
  }
  function handleChange(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }
  function handleProfileChange(field, value) {
    setProfileForm((f) => ({ ...f, [field]: value }));
    setProfileErrors((e) => ({ ...e, [field]: undefined }));
    setErrors((e) => ({ ...e, profile: undefined }));
  }
  function validateProfile() {
    const e = {};
    const height = Number(profileForm.heightCm);
    const weight = Number(profileForm.weightKg);
    if (!height || height < 80 || height > 250) e.heightCm = 'Enter a height between 80 and 250 cm';
    if (!weight || weight < 25 || weight > 300) e.weightKg = 'Enter a weight between 25 and 300 kg';
    return e;
  }
  async function handleProfileSubmit(e) {
    e.preventDefault();
    const nextErrors = validateProfile();
    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }

    setProfileSaving(true);
    try {
      const res = await updateUserProfile({
        heightCm: Number(profileForm.heightCm),
        weightKg: Number(profileForm.weightKg),
      });
      setProfile(res.data);
      setErrors((current) => ({ ...current, profile: undefined }));
      setToast({ message: `Body stats saved! BMR: ${Math.round(res.data.bmr)} kcal/day`, type: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.message
        || (err?.response?.status === 404 ? 'User profile not found. Try logging out and back in.' : null)
        || 'Failed to save body stats. Make sure the user service is running.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setProfileSaving(false);
    }
  }
  function addMetric(key = '') {
    setForm((f) => ({ ...f, additionalMetrics: [...f.additionalMetrics, { key, value: '' }] }));
  }
  function updateMetric(index, field, value) {
    setForm((f) => {
      const metrics = [...f.additionalMetrics];
      metrics[index] = { ...metrics[index], [field]: value };
      return { ...f, additionalMetrics: metrics };
    });
    setErrors((e) => ({ ...e, [`metric_key_${index}`]: undefined, [`metric_value_${index}`]: undefined }));
  }
  function removeMetric(index) {
    setForm((f) => ({ ...f, additionalMetrics: f.additionalMetrics.filter((_, i) => i !== index) }));
  }

  /* ── Submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      const metricsObj = {};
      form.additionalMetrics.forEach((m) => {
        if (m.key.trim()) metricsObj[m.key.trim()] = m.value;
      });

      const payload = {
        userId,
        type: form.type,
        duration: parseInt(form.duration, 10),
        caloriesBurned: estimatedCalories,
        startTime: new Date(form.startTime).toISOString(),
        additionalMetrics: metricsObj,
      };

      const res = await logActivity(payload);
      const activity = res.data;
      setSavedActivity(activity);

      // Start polling for AI recommendation in background
      setRecLoading(true);
      setRecFailed(false);
      setPollAttempt(0);

      (async () => {
        const found = await pollRecommendation(activity.id, 10, 2000, setPollAttempt);
        if (found) setRecommendation(found);
        else setRecFailed(true);
        setRecLoading(false);
      })();

    } catch (err) {
      setToast({
        message: err?.response?.data?.message || 'Failed to log activity. Please try again.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  /* ── Retry polling ── */
  function retryRec() {
    if (!savedActivity) return;
    setRecLoading(true);
    setRecFailed(false);
    setPollAttempt(0);
    (async () => {
      const found = await pollRecommendation(savedActivity.id, 8, 2000, setPollAttempt);
      if (found) setRecommendation(found);
      else setRecFailed(true);
      setRecLoading(false);
    })();
  }

  function handleReset() {
    setForm(initialForm);
    setErrors({});
    setSavedActivity(null);
    setRecommendation(null);
    setRecLoading(false);
    setRecFailed(false);
    setPollAttempt(0);
  }

  /* ── Success + AI screen ── */
  if (savedActivity) {
    return (
      <div className="log-activity">
        <div className="log-activity__header">
          <button className="back-btn" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>

        <div className="success-layout">
          {/* Left — activity saved confirmation */}
          <div className="success-card">
            <div className="success-icon">
              <CheckCircle size={40} />
            </div>
            <h2>Activity Saved!</h2>
            <p>Your workout has been stored in the database.</p>

            <div className="saved-activity-details">
              <ActivityBadge type={savedActivity.type} size="lg" />
              <div className="saved-stats">
                <div className="saved-stat">
                  <Clock size={14} />
                  <span>{savedActivity.duration} min</span>
                </div>
                <div className="saved-stat">
                  <Flame size={14} />
                  <span>{savedActivity.caloriesBurned} kcal</span>
                </div>
              </div>
              <p className="saved-estimate-note">Estimated from your BMR and activity details.</p>
              {savedActivity.additionalMetrics && Object.keys(savedActivity.additionalMetrics).length > 0 && (
                <div className="saved-metrics">
                  {Object.entries(savedActivity.additionalMetrics).map(([k, v]) => (
                    <div key={k} className="saved-metric-pill">
                      <span className="saved-metric-key">{k}</span>
                      <span className="saved-metric-val">{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="success-actions">
              <button className="btn-outline" onClick={handleReset}>
                Log Another
              </button>
              <button className="btn-primary" onClick={() => navigate('/recommendations')}>
                <Sparkles size={15} /> All Insights
              </button>
            </div>
          </div>

          {/* Right — AI recommendation */}
          <div className="rec-card">
            <div className="rec-card__header">
              <Sparkles size={18} />
              <h3>AI Recommendation</h3>
            </div>

            {recLoading && (
              <div className="rec-loading">
                <div className="rec-spinner" />
                <div>
                  <p className="rec-loading__title">AI is analyzing your workout...</p>
                  <p className="rec-loading__sub">
                    Attempt {pollAttempt}/10 · checking every 2s
                  </p>
                </div>
              </div>
            )}

            {recFailed && !recLoading && (
              <div className="rec-failed">
                <p>AI recommendation is taking longer than expected.</p>
                <button className="btn-outline btn-sm" onClick={retryRec}>
                  <RefreshCw size={13} /> Retry
                </button>
                <button
                  className="btn-primary btn-sm"
                  onClick={() => navigate('/recommendations')}
                >
                  Check Later
                </button>
              </div>
            )}

            {recommendation && !recLoading && (
              <div className="rec-content">
                {/* Overall analysis */}
                <div className="rec-section rec-section--analysis">
                  <div className="rec-section__title">
                    <BarChart2 size={14} /> Analysis
                  </div>
                  <p className="rec-analysis-text">{recommendation.recommendation}</p>
                </div>

                {/* Improvements */}
                {recommendation.improvements?.length > 0 && (
                  <div className="rec-section">
                    <div className="rec-section__title rec-section__title--purple">
                      <TrendingUp size={14} /> Improvements
                    </div>
                    <ul className="rec-list">
                      {recommendation.improvements.map((item, i) => (
                        <li key={i} className="rec-list__item rec-list__item--purple">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Suggestions */}
                {recommendation.suggestions?.length > 0 && (
                  <div className="rec-section">
                    <div className="rec-section__title rec-section__title--green">
                      <Lightbulb size={14} /> Next Workout Suggestions
                    </div>
                    <ul className="rec-list">
                      {recommendation.suggestions.map((item, i) => (
                        <li key={i} className="rec-list__item rec-list__item--green">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Safety */}
                {recommendation.safety?.length > 0 && (
                  <div className="rec-section">
                    <div className="rec-section__title rec-section__title--orange">
                      <ShieldCheck size={14} /> Safety Tips
                    </div>
                    <ul className="rec-list">
                      {recommendation.safety.map((item, i) => (
                        <li key={i} className="rec-list__item rec-list__item--orange">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {toast && <Toast {...toast} onClose={() => setToast(null)} />}
      </div>
    );
  }

  const suggestions = METRIC_SUGGESTIONS[form.type] || [];
  const unusedSuggestions = suggestions.filter(
    (s) => !form.additionalMetrics.some((m) => m.key === s)
  );

  return (
    <div className="log-activity">
      {/* ── Header ── */}
      <div className="log-activity__header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={16} /> Back
        </button>
        <div>
          <h1 className="log-activity__title">Log Activity</h1>
          <p className="log-activity__subtitle">Track your workout and get AI-powered insights</p>
        </div>
      </div>

      {!profileLoading && !fitnessProfileReady && (
        <form className="profile-gate-card" onSubmit={handleProfileSubmit} noValidate>
          <div className="profile-gate-card__intro">
            <div className="profile-gate-card__icon">
              <Scale size={20} />
            </div>
            <div>
              <h2>Save body stats once</h2>
              <p>Height and weight are used to estimate BMR and reuse calorie estimates for your future logs.</p>
            </div>
          </div>

          <div className="profile-gate-card__fields">
            <div className="field-group">
              <label className="field-label" htmlFor="profileHeight">
                <Ruler size={13} /> Height (cm)
              </label>
              <input
                id="profileHeight"
                type="number"
                min="80"
                max="250"
                className={`field-input ${profileErrors.heightCm ? 'field-input--error' : ''}`}
                placeholder="e.g. 175"
                value={profileForm.heightCm}
                onChange={(e) => handleProfileChange('heightCm', e.target.value)}
              />
              {profileErrors.heightCm && <p className="field-error">{profileErrors.heightCm}</p>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="profileWeight">
                <Scale size={13} /> Weight (kg)
              </label>
              <input
                id="profileWeight"
                type="number"
                min="25"
                max="300"
                step="0.1"
                className={`field-input ${profileErrors.weightKg ? 'field-input--error' : ''}`}
                placeholder="e.g. 72"
                value={profileForm.weightKg}
                onChange={(e) => handleProfileChange('weightKg', e.target.value)}
              />
              {profileErrors.weightKg && <p className="field-error">{profileErrors.weightKg}</p>}
            </div>
          </div>

          <div className="profile-gate-card__estimate">
            <span>BMR preview</span>
            <strong>{profileBmrPreview ? `${profileBmrPreview.toLocaleString()} kcal/day` : '--'}</strong>
            <span>BMI {profileBmiPreview || '--'}</span>
          </div>

          <button className="btn-primary profile-gate-card__save" type="submit" disabled={profileSaving}>
            {profileSaving ? <><span className="spinner" /> Saving...</> : <><Save size={15} /> Save Stats</>}
          </button>
          {errors.profile && <p className="field-error profile-gate-card__error">{errors.profile}</p>}
        </form>
      )}

      {!profileLoading && fitnessProfileReady && (
        <div className="profile-ready-card">
          <div>
            <span className="profile-ready-card__label">Calorie basis</span>
            <strong>{Math.round(profile.bmr).toLocaleString()} kcal/day BMR</strong>
          </div>
          <div className="profile-ready-card__meta">
            <span>{profile.heightCm} cm</span>
            <span>{profile.weightKg} kg</span>
          </div>
          <Link className="profile-ready-card__link" to="/profile">Edit profile</Link>
        </div>
      )}

      <form className="log-form" onSubmit={handleSubmit} noValidate>
        <div className="form-layout">
          {/* ── Left Column ── */}
          <div className="form-left">
            {/* Activity Type */}
            <div className="form-section">
              <h3 className="form-section__title">
                <Dumbbell size={16} /> Activity Type
              </h3>
              <div className="type-grid">
                {ACTIVITY_TYPES.map(({ value, label, emoji }) => (
                  <button
                    key={value}
                    type="button"
                    className={`type-card ${form.type === value ? 'type-card--active' : ''}`}
                    onClick={() => handleTypeSelect(value)}
                  >
                    <span className="type-card__emoji">{emoji}</span>
                    <span className="type-card__label">{label}</span>
                  </button>
                ))}
              </div>
              {errors.type && <p className="field-error">{errors.type}</p>}
            </div>

            {/* Core Stats */}
            <div className="form-section">
              <h3 className="form-section__title">
                <Flame size={16} /> Core Stats
              </h3>
              <div className="fields-row">
                <div className="field-group">
                  <label className="field-label" htmlFor="duration">
                    <Clock size={13} /> Duration (minutes)
                  </label>
                  <input
                    id="duration" type="number" min="1" max="600"
                    className={`field-input ${errors.duration ? 'field-input--error' : ''}`}
                    placeholder="e.g. 45"
                    value={form.duration}
                    onChange={(e) => handleChange('duration', e.target.value)}
                  />
                  {errors.duration && <p className="field-error">{errors.duration}</p>}
                </div>
                <div className={`calorie-estimate ${errors.caloriesBurned ? 'calorie-estimate--error' : ''}`}>
                  <span className="calorie-estimate__label">
                    <Flame size={13} /> Estimated Calories
                  </span>
                  <strong>{estimatedCalories ? `${estimatedCalories} kcal` : '--'}</strong>
                  <span className="calorie-estimate__sub">Calculated from BMR and activity details</span>
                </div>
              </div>
              {errors.caloriesBurned && <p className="field-error">{errors.caloriesBurned}</p>}
              <div className="field-group">
                <label className="field-label" htmlFor="startTime">
                  <Calendar size={13} /> Start Time
                </label>
                <input
                  id="startTime" type="datetime-local"
                  className={`field-input ${errors.startTime ? 'field-input--error' : ''}`}
                  value={form.startTime}
                  onChange={(e) => handleChange('startTime', e.target.value)}
                />
                {errors.startTime && <p className="field-error">{errors.startTime}</p>}
              </div>
            </div>
          </div>

          {/* ── Right Column ── */}
          <div className="form-right">
            {/* Additional Metrics */}
            <div className="form-section">
              <div className="form-section__header">
                <h3 className="form-section__title">
                  <ChevronDown size={16} /> Additional Metrics
                  <span className="optional-badge">optional</span>
                </h3>
                <button type="button" className="add-metric-btn" onClick={() => addMetric()}>
                  <Plus size={14} /> Add
                </button>
              </div>

              {form.type && unusedSuggestions.length > 0 && (
                <div className="metric-suggestions">
                  <p className="suggestions-label">Quick add for {form.type.replace('_', ' ')}:</p>
                  <div className="suggestions-chips">
                    {unusedSuggestions.map((s) => (
                      <button key={s} type="button" className="suggestion-chip" onClick={() => addMetric(s)}>
                        <Plus size={11} /> {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="metrics-list">
                {form.additionalMetrics.length === 0 ? (
                  <div className="metrics-empty">
                    <p>No metrics added yet.</p>
                    <p>Add custom data like pace, heart rate, distance, etc.</p>
                  </div>
                ) : (
                  form.additionalMetrics.map((m, i) => (
                    <div key={i} className="metric-row">
                      <div className="metric-row__fields">
                        <div className="field-group">
                          <input
                            type="text"
                            className={`field-input field-input--sm ${errors[`metric_key_${i}`] ? 'field-input--error' : ''}`}
                            placeholder="Key (e.g. pace)"
                            value={m.key}
                            onChange={(e) => updateMetric(i, 'key', e.target.value)}
                          />
                          {errors[`metric_key_${i}`] && <p className="field-error">{errors[`metric_key_${i}`]}</p>}
                        </div>
                        <div className="field-group">
                          <input
                            type="text"
                            className={`field-input field-input--sm ${errors[`metric_value_${i}`] ? 'field-input--error' : ''}`}
                            placeholder="Value (e.g. 5:30/km)"
                            value={m.value}
                            onChange={(e) => updateMetric(i, 'value', e.target.value)}
                          />
                          {errors[`metric_value_${i}`] && <p className="field-error">{errors[`metric_value_${i}`]}</p>}
                        </div>
                      </div>
                      <button type="button" className="remove-metric-btn" onClick={() => removeMetric(i)} aria-label="Remove metric">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Preview Card */}
            {(form.type || form.duration || estimatedCalories) && (
              <div className="preview-card">
                <p className="preview-card__title">Preview</p>
                <div className="preview-card__body">
                  {form.type && <div className="preview-row"><span>Type</span><strong>{form.type.replace('_', ' ')}</strong></div>}
                  {form.duration && <div className="preview-row"><span>Duration</span><strong>{form.duration} min</strong></div>}
                  {estimatedCalories && <div className="preview-row"><span>Estimated calories</span><strong>{estimatedCalories} kcal</strong></div>}
                  {form.additionalMetrics.filter((m) => m.key && m.value).map((m, i) => (
                    <div key={i} className="preview-row"><span>{m.key}</span><strong>{m.value}</strong></div>
                  ))}
                </div>
                <div className="preview-ai-note">
                  <Sparkles size={13} />
                  AI will analyze this and generate personalized recommendations
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Submit ── */}
        <div className="form-actions">
          <button type="button" className="btn-outline" onClick={handleReset}>Reset</button>
          <button type="submit" className="btn-primary btn-submit" disabled={loading || profileLoading || !fitnessProfileReady}>
            {loading ? (
              <><span className="spinner" /> Saving...</>
            ) : (
              <><Dumbbell size={16} /> Log Activity</>
            )}
          </button>
        </div>
      </form>

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
