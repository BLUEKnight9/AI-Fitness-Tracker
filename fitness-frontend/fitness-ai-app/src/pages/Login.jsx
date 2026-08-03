import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, LogIn, Activity, Sparkles, Dumbbell } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import './Login.css';

const features = [
  { icon: Dumbbell,  title: 'Track Workouts',    desc: 'Log every session with detailed metrics' },
  { icon: Sparkles,  title: 'AI Insights',        desc: 'AI-powered recommendations after each activity' },
  { icon: Activity,  title: 'Progress Charts',    desc: 'Visualize your weekly calories and duration trends' },
];

export default function Login() {
  const { authenticated, initialized, login } = useAuth();
  const navigate = useNavigate();

  // If already logged in, skip the login page
  useEffect(() => {
    if (initialized && authenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [initialized, authenticated, navigate]);

  return (
    <div className="login-page">
      {/* Left panel — branding */}
      <div className="login-left">
        <div className="login-brand">
          <div className="login-logo__icon">
            <Zap size={28} />
          </div>
          <span className="login-logo__text">FitAI</span>
        </div>

        <div className="login-hero">
          <h1 className="login-hero__title">
            Train smarter,<br />
            <span className="login-hero__accent">not just harder.</span>
          </h1>
          <p className="login-hero__sub">
            Your AI-powered fitness companion. Log workouts, get personalized
            recommendations, and track your progress — all in one place.
          </p>
        </div>

        <div className="login-features">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="login-feature">
              <div className="login-feature__icon">
                <Icon size={16} />
              </div>
              <div>
                <p className="login-feature__title">{title}</p>
                <p className="login-feature__desc">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — sign in card */}
      <div className="login-right">
        <div className="login-card">
          <div className="login-card__logo">
            <div className="login-logo__icon login-logo__icon--sm">
              <Zap size={20} />
            </div>
            <span className="login-logo__text">FitAI</span>
          </div>

          <h2 className="login-card__title">Welcome back</h2>
          <p className="login-card__sub">
            Sign in with your Keycloak account to continue
          </p>

          <button className="login-btn" onClick={login}>
            <LogIn size={18} />
            Sign in with Keycloak
          </button>

          <div className="login-divider">
            <span>Secured by</span>
          </div>

          <div className="login-keycloak-badge">
            <div className="keycloak-dot" />
            <span>Keycloak · fitness-realm</span>
          </div>

          <p className="login-note">
            First time? Your profile is created automatically on first sign-in.
          </p>
        </div>
      </div>
    </div>
  );
}
