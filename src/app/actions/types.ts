export interface FormState {
  error?: string;
  ok?: string;
  /** The input (by name) the error is about, so the form can mark it red. */
  field?: string;
  /** Where to go once the person closes the success message. */
  next?: string;
}
