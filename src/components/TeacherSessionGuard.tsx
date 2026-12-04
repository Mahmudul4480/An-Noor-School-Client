import React from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isDemoLoginEnabled, logout } from '../lib/auth';
import { getCurrentActor } from '../lib/actor';
import { TEACHER_DISABLED_MESSAGE } from '../lib/roles';
import { showToast } from '../lib/toast';

/** Signs a teacher out as soon as their access is turned off. */
export function TeacherSessionGuard({ role }: { role: string }) {
  const navigate = useNavigate();
  React.useEffect(() => {
    if (role !== 'teacher' || isDemoLoginEnabled) return;
    const email = getCurrentActor().email.trim().toLowerCase();
    if (!email) return;
    return onSnapshot(doc(db, 'staffAccess', email), (snap) => {
      const status = snap.data()?.status;
      if (status === 'disabled' || status === 'revoked') {
        showToast('error', 'অ্যাক্সেস বন্ধ', TEACHER_DISABLED_MESSAGE);
        void logout().then(() => navigate('/login'));
      }
    }, () => {
      showToast('error', 'অ্যাক্সেস বন্ধ', TEACHER_DISABLED_MESSAGE);
      void logout().then(() => navigate('/login'));
    });
  }, [role, navigate]);
  return null;
}
