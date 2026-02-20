'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card';
import { motion } from 'framer-motion';
import * as React from 'react';
import { AuthWithPassword, AuthWithGoogle } from '@/components/auth';

export default function LoginPage() {
  return (
    <div className='from-background/50 to-muted/30 flex min-h-screen w-full items-center justify-center bg-linear-to-br p-4'>
      <motion.div
        className='mx-auto w-full max-w-md'
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <Card className='w-full shadow-none'>
          <CardHeader className='space-y-2 pb-6'>
            <CardTitle className='text-center text-2xl font-semibold'>Welcome back</CardTitle>
            <CardDescription className='text-center text-sm'>Sign in to your account</CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <AuthWithPassword />

            <div className='relative'>
              <div className='absolute inset-0 flex items-center'>
                <span className='w-full border-t' />
              </div>
              <div className='relative flex justify-center text-xs uppercase'>
                <span className='bg-background px-2 text-muted-foreground'>Or continue with</span>
              </div>
            </div>

            <AuthWithGoogle />
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
