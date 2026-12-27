// Limits for applications (seat proposals). Pure, safe for client components.
export const PROPOSAL_MIN = 20;
export const PROPOSAL_MAX = 1500;
/** One attachment per application: an image or a PDF, 5 MB at most (the same cap as every upload). */
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'] as const;
export const ATTACHMENT_LABEL = 'PNG, JPG, WebP, GIF or PDF · up to 5 MB';
