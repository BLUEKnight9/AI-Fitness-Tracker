import './ActivityBadge.css';

const typeConfig = {
  RUNNING:        { emoji: '🏃', color: 'orange' },
  WALKING:        { emoji: '🚶', color: 'green' },
  CYCLING:        { emoji: '🚴', color: 'blue' },
  SWIMMING:       { emoji: '🏊', color: 'cyan' },
  YOGA:           { emoji: '🧘', color: 'purple' },
  CARDIO:         { emoji: '❤️', color: 'red' },
  WEIGHT_TRAINING:{ emoji: '🏋️', color: 'yellow' },
};

export default function ActivityBadge({ type, size = 'md' }) {
  const config = typeConfig[type] || { emoji: '💪', color: 'primary' };
  return (
    <span className={`activity-badge activity-badge--${config.color} activity-badge--${size}`}>
      <span>{config.emoji}</span>
      <span>{type?.replace('_', ' ')}</span>
    </span>
  );
}
