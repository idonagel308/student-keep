import { startTransition, type FormEvent } from "react";

/**
 * onSubmit for a useActionState form. React resets a form after its `action`
 * runs, even when the action returned an error, which wiped what the person
 * had typed. Dispatching from onSubmit skips that reset.
 */
export const submitKeepingValues =
  (dispatch: (data: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => dispatch(data));
  };
