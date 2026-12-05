import React, {Suspense} from 'react';
import type {Metadata} from 'next';
import {AdminPortal} from '@/components/admin/AdminPortal';

export const metadata: Metadata = {
  title: 'Super Admin Console | ADGO Digital',
  description: 'ADGO Digital agency operations, client billing verification, team RBAC, and CMS panel.',
  robots: 'noindex,nofollow',
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading ADGO Admin Console...
        </div>
      }
    >
      <AdminPortal />
    </Suspense>
  );
}
