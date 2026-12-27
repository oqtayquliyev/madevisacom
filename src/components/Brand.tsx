// MadeVisa brand mark: preserves MadeVisa's signature multicolored twisted loop emblem and wordmark.
export const BRAND_EMBLEM = '/assets/aistudio/Multicolored_Twisted_Loop_Emblem_1_ce7a51d1.png';

export function MadeVisaMark({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <img
      src={BRAND_EMBLEM}
      width={size}
      height={size}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      className="mv-brand-mark"
      decoding="async"
      referrerPolicy="no-referrer"
      style={{ width: size, height: size, objectFit: 'contain', display: 'block', flexShrink: 0 }}
    />
  );
}

/** Alias kept so inherited MadeVisa components render MadeVisa's emblem everywhere. */
export const MothMark = MadeVisaMark;

export function Wordmark() {
  return <span className="wordmark">madevisa</span>;
}
