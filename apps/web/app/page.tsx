'use client';

import { Button } from '@repo/ui/components/button';
import { ThemeToggle } from '@repo/ui/components/theme-toggle';
import { Loader2 } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const Page = () => {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className='flex h-screen items-center justify-center'>
        <Loader2 className='animate-spin' />
        <p className='ml-3 text-sm font-medium'>Loading...</p>
      </div>
    );
  }
  if (status === 'unauthenticated') {
    return (
      <div className='flex h-screen flex-col items-center justify-center gap-4'>
        <p className='font-medium'>Welcome! Please sign in to continue</p>
        <Link href='/login'>
          <Button>Sign In</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className='p-4'>
      <div className='bg-card mx-auto max-w-2xl rounded-lg p-6 shadow-sm'>
        <div className='mb-6 flex items-center justify-between'>
          <div>
            <h2 className='text-2xl font-bold'>Welcome Back, {session?.user?.name || 'User'}!</h2>
            <p className='text-muted-foreground mt-1 text-sm'>{session?.user?.email}</p>
          </div>
          <div className='flex items-center gap-2'>
            <ThemeToggle />
            <Button onClick={() => signOut()} variant='outline' size='sm'>
              Sign Out
            </Button>
          </div>
        </div>

        <div className='bg-muted/50 space-y-4 rounded-lg p-6'>
          <div>
            <h3 className='mb-2 text-lg font-semibold'>Your Profile</h3>
            <div className='space-y-2'>
              <div className='flex justify-between'>
                <span className='text-muted-foreground text-sm'>Name:</span>
                <span className='text-sm font-medium'>{session?.user?.name || 'N/A'}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground text-sm'>Email:</span>
                <span className='text-sm font-medium'>{session?.user?.email || 'N/A'}</span>
              </div>
              <div className='flex justify-between'>
                <span className='text-muted-foreground text-sm'>User ID:</span>
                <span className='text-muted-foreground text-xs font-mono'>{session?.user?.id || 'N/A'}</span>
              </div>
            </div>
          </div>

          <details className='group'>
            <summary className='text-muted-foreground cursor-pointer text-sm font-medium'>View Session Details</summary>
            <pre className='bg-background mt-2 overflow-x-auto rounded-md p-4 text-xs'>
              {JSON.stringify(session, null, 2)}
            </pre>
          </details>
        </div>
      </div>
    </div>
  );
};

export default Page;
