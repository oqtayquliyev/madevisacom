'use client';
import { useActionState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import type { FormState } from '@/app/actions/types.ts';

export function SubmitButton({ children, className = 'btn btn-ember', pendingText, name, value, disabled }: { children: ReactNode; className?: string; pendingText?: string; name?: string; value?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled} name={name} value={value} aria-busy={pending}>
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/** A form bound to a server action that returns FormState; shows the error or success line under the fields. */
export function ActionForm({ action, children, className, id }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; className?: string; id?: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className} id={id} noValidate>
      {children}
      {state.error ? (
        <p className="notice notice-bad" role="alert" style={{ marginTop: 14 }}>
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="notice notice-ok" role="status" style={{ marginTop: 14 }}>
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}
