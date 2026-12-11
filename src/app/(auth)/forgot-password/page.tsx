import { Suspense } from 'react';
import AuthForm from '@/components/AuthForm';

export const metadata = { title: 'Reset password', robots: { index: false } };

export default function Page() {
  return (
    <main className="flex min-h-dvh justify-center px-5 pt-[max(env(safe-area-inset-top),40px)] pb-10">
      <Suspense>
        <AuthForm mode="forgot" />
      </Suspense>
    </main>
  );
}
