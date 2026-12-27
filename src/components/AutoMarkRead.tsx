'use client';
// Marks the inbox as read once it has been on screen for a moment, so nobody has to click "Mark all read".
import { useEffect } from 'react';
import { markReadAction } from '@/app/actions/account.ts';

export function AutoMarkRead({ when }: { when: boolean }) {
  useEffect(() => {
    if (!when) return;
    const t = setTimeout(() => {
      if (document.visibilityState === 'visible') void markReadAction();
    }, 1200);
    return () => clearTimeout(t);
  }, [when]);
  return null;
}
