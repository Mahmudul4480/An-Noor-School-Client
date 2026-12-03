import React from 'react';
import { showToast } from '../../lib/toast';
import { isDirectorRole, readStoredRole } from '../../lib/roles';

const ACTION = /^(approve|reject|delete|save|create|grant|new\b|revoke|remove|update|মুছ|অনুমোদন|বাতিল|সংরক্ষণ|জমা|তৈরি)/i;

function isAllowed(el: Element): boolean {
  return !!el.closest('[data-readonly-allow]');
}

/** Director can open every screen. Create, edit, approve and delete controls stop here and in Firestore. */
export function ReadOnlyShield({ children }: { children: React.ReactNode }) {
  const readOnly = isDirectorRole(readStoredRole());

  React.useEffect(() => {
    if (!readOnly) return;
    const stop = (event: Event) => {
      const target = event.target as Element | null;
      if (!target || isAllowed(target)) return;
      if (event.type === 'submit') {
        event.preventDefault();
        event.stopPropagation();
        showToast('error', 'ডিরেক্টর শুধু দেখতে পারবেন', 'তৈরি, সম্পাদনা, অনুমোদন বা মুছে ফেলা যাবে না।');
        return;
      }
      const button = target.closest('button');
      if (!button || isAllowed(button)) return;
      const label = (button.textContent || '').replace(/\s+/g, ' ').trim();
      if ((button as HTMLButtonElement).type === 'submit' || ACTION.test(label)) {
        event.preventDefault();
        event.stopPropagation();
        showToast('error', 'ডিরেক্টর শুধু দেখতে পারবেন', 'তৈরি, সম্পাদনা, অনুমোদন বা মুছে ফেলা যাবে না।');
      }
    };
    document.addEventListener('click', stop, true);
    document.addEventListener('submit', stop, true);
    return () => {
      document.removeEventListener('click', stop, true);
      document.removeEventListener('submit', stop, true);
    };
  }, [readOnly]);

  if (!readOnly) return <>{children}</>;
  return (
    <>
      <div className="mx-6 mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
        আপনি শুধু দেখতে পারবেন। তৈরি, সম্পাদনা, অনুমোদন বা মুছে ফেলা বন্ধ।
      </div>
      {children}
    </>
  );
}
