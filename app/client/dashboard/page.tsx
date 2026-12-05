import React, {Suspense} from 'react';
import type {Metadata} from 'next';
import {ClientPortal} from '@/components/client/ClientPortal';

export const metadata: Metadata = {
  title: 'Client Dashboard | ADGO Digital',
  description: 'Manage your ADGO Digital packages, project milestones, invoices, reports, contracts, and credentials.',
  robots: 'noindex,nofollow',
};

export default function ClientDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading Client Portal...
        </div>
      }
    >
      <ClientPortal />
    </Suspense>
  );
}
