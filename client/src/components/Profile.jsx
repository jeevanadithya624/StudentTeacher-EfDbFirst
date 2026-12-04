import { useEffect, useState } from 'react';
import { authService, errorMessage } from '../services/authService';
import { formatDate, initials } from '../utils/records';

const PERMISSIONS = [
  { label: 'View records', teacher: true, student: true },
  { label: 'Add records', teacher: true, student: false },
  { label: 'Edit records', teacher: true, student: false },
  { label: 'Delete records', teacher: true, student: false }
];

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    authService.getProfile()
      .then((p) => { if (active) setProfile(p); })
      .catch((err) => { if (active) setError(errorMessage(err, 'Could not load your profile.')); });
    return () => { active = false; };
  }, []);

  if (error) return <p role="alert" className="banner banner-error">{error}</p>;
  if (!profile) return <div className="card skeleton-card" aria-busy="true" />;

  const isTeacher = profile.role === 'Teacher';
  return (
    <section className="card profile" data-testid="profile">
      <div className="profile-head">
        <span className="avatar avatar-lg" aria-hidden="true">{initials(profile.name)}</span>
        <div>
          <h2 id="profileName">{profile.name}</h2>
          <span id="profileRole" className={`role-badge role-${profile.role.toLowerCase()}`}>{profile.role}</span>
        </div>
      </div>
      <dl className="details">
        <div><dt>Email</dt><dd id="profileEmail">{profile.email}</dd></div>
        <div><dt>Date of birth</dt><dd id="profileDob">{formatDate(profile.dob)}</dd></div>
      </dl>
      <h3>What you can do</h3>
      <ul className="perms">
        {PERMISSIONS.map((p) => {
          const allowed = isTeacher ? p.teacher : p.student;
          return (
            <li key={p.label} className={allowed ? 'perm-yes' : 'perm-no'}>
              <span aria-hidden="true">{allowed ? '✓' : '✕'}</span> {p.label}
              <span className="sr-only">{allowed ? ' (allowed)' : ' (not allowed)'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
