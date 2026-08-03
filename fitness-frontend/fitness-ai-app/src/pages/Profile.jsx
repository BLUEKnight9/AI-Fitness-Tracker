import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Flame,
  Mail,
  Ruler,
  Save,
  Scale,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getUserProfile, updateUserProfile } from '../api/users';
import Toast from '../components/ui/Toast';
import {
  calculateBmi,
  calculateBmr,
  hasFitnessProfile,
} from '../utils/fitnessCalculations';
import './Profile.css';

const initialForm = {
  heightCm: '',
  weightKg: '',
};

function formatDate(value) {
  if (!value) return 'Not available';
  return new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const res = await getUserProfile();
        setProfile(res.data);
        setForm({
          heightCm: res.data?.heightCm || '',
          weightKg: res.data?.weightKg || '',
        });
      } catch (err) {
        const status = err?.response?.status;
        // 404 / 500 = user synced but no body stats set yet — that's okay
        if (status !== 404 && status !== 500) {
          setToast({
            message: 'Failed to load profile. Make sure the user service is running.',
            type: 'error',
          });
        }
        // Leave profile as null so the form shows with empty fields
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  const previewBmr = useMemo(
    () => calculateBmr(form.heightCm, form.weightKg),
    [form.heightCm, form.weightKg]
  );

  const bmi = useMemo(
    () => calculateBmi(form.heightCm, form.weightKg),
    [form.heightCm, form.weightKg]
  );

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Profile';

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  function validate() {
    const nextErrors = {};
    const height = Number(form.heightCm);
    const weight = Number(form.weightKg);

    if (!height || height < 80 || height > 250) {
      nextErrors.heightCm = 'Enter a height between 80 and 250 cm';
    }

    if (!weight || weight < 25 || weight > 300) {
      nextErrors.weightKg = 'Enter a weight between 25 and 300 kg';
    }

    return nextErrors;
  }

  function handleChange(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const res = await updateUserProfile({
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
      });
      setProfile(res.data);
      setToast({ message: `Profile updated! BMR: ${Math.round(res.data.bmr)} kcal/day`, type: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.message
        || (err?.response?.status === 404 ? 'User not found. Try logging out and back in.' : null)
        || 'Failed to update profile. Make sure the user service is running.';
      setToast({ message: msg, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-identity">
          <div className="profile-avatar">{initials || '?'}</div>
          <div>
            <h1 className="profile-title">{displayName}</h1>
            <p className="profile-subtitle">
              Fitness profile and calorie estimation settings
            </p>
          </div>
        </div>
        <div className={`profile-status ${hasFitnessProfile(profile) ? 'profile-status--ready' : ''}`}>
          <Activity size={14} />
          {hasFitnessProfile(profile) ? 'Ready for estimates' : 'Body stats needed'}
        </div>
      </div>

      <div className="profile-grid">
        <section className="profile-panel profile-panel--overview">
          <div className="profile-panel__header">
            <h2><User size={16} /> Account</h2>
          </div>

          <div className="account-list">
            <div className="account-row">
              <span><Mail size={13} /> Email</span>
              <strong>{user?.email || profile?.email || 'Not available'}</strong>
            </div>
            <div className="account-row">
              <span><Shield size={13} /> Role</span>
              <strong>{profile?.role || 'USER'}</strong>
            </div>
            <div className="account-row">
              <span>Member since</span>
              <strong>{formatDate(profile?.createdAt)}</strong>
            </div>
          </div>
        </section>

        <section className="profile-panel profile-panel--form">
          <div className="profile-panel__header">
            <h2><Scale size={16} /> Body Stats</h2>
          </div>

          <form className="profile-form" onSubmit={handleSubmit} noValidate>
            <div className="profile-fields">
              <div className="field-group">
                <label className="field-label" htmlFor="heightCm">
                  <Ruler size={13} /> Height (cm)
                </label>
                <input
                  id="heightCm"
                  type="number"
                  min="80"
                  max="250"
                  className={`field-input ${errors.heightCm ? 'field-input--error' : ''}`}
                  placeholder="e.g. 175"
                  value={form.heightCm}
                  onChange={(event) => handleChange('heightCm', event.target.value)}
                  disabled={loading}
                />
                {errors.heightCm && <p className="field-error">{errors.heightCm}</p>}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="weightKg">
                  <Scale size={13} /> Weight (kg)
                </label>
                <input
                  id="weightKg"
                  type="number"
                  min="25"
                  max="300"
                  step="0.1"
                  className={`field-input ${errors.weightKg ? 'field-input--error' : ''}`}
                  placeholder="e.g. 72"
                  value={form.weightKg}
                  onChange={(event) => handleChange('weightKg', event.target.value)}
                  disabled={loading}
                />
                {errors.weightKg && <p className="field-error">{errors.weightKg}</p>}
              </div>
            </div>

            <div className="profile-estimate">
              <div>
                <span>Estimated BMR</span>
                <strong>{previewBmr ? `${previewBmr.toLocaleString()} kcal/day` : '--'}</strong>
              </div>
              <div>
                <span>BMI</span>
                <strong>{bmi || '--'}</strong>
              </div>
            </div>

            <button className="btn-primary profile-save" type="submit" disabled={loading || saving}>
              {saving ? <><span className="spinner" /> Saving...</> : <><Save size={15} /> Save Profile</>}
            </button>
          </form>
        </section>
      </div>

      <div className="profile-stats">
        <div className="profile-stat">
          <div className="profile-stat__icon profile-stat__icon--height"><Ruler size={18} /></div>
          <span>Height</span>
          <strong>{profile?.heightCm ? `${profile.heightCm} cm` : '--'}</strong>
        </div>
        <div className="profile-stat">
          <div className="profile-stat__icon profile-stat__icon--weight"><Scale size={18} /></div>
          <span>Weight</span>
          <strong>{profile?.weightKg ? `${profile.weightKg} kg` : '--'}</strong>
        </div>
        <div className="profile-stat">
          <div className="profile-stat__icon profile-stat__icon--bmr"><Flame size={18} /></div>
          <span>BMR</span>
          <strong>{profile?.bmr ? `${Math.round(profile.bmr).toLocaleString()} kcal/day` : '--'}</strong>
        </div>
      </div>

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
