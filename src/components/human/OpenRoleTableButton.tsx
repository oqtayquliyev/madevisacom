'use client';
import { useState } from 'react';
import { InfographicTableModal } from './InfographicTableModal.tsx';
import { HxIcon } from './HxIcon.tsx';

export function OpenRoleTableButton({ roleId, title }: { roleId: number; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        <HxIcon name="layers" size={16} /> Open detailed table
      </button>
      <InfographicTableModal
        open={open}
        focusKind="role"
        focusId={String(roleId)}
        focusTitle={title}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
