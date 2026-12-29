import { useState, type FormEvent } from 'react';

import { registerAccount } from '../../services/authApi';

export default function RegisterForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const result = await registerAccount({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
      });

      setFeedback({ type: 'success', message: result.message });
      form.reset();
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Could not reach the API. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="register-form" onSubmit={handleSubmit}>
      <label htmlFor="name">Full name</label>
      <input
        autoComplete="name"
        id="name"
        maxLength={100}
        name="name"
        placeholder="Your name"
        required
      />

      <label htmlFor="email">Email address</label>
      <input
        autoComplete="email"
        id="email"
        name="email"
        placeholder="you@example.com"
        required
        type="email"
      />

      <label htmlFor="password">Password</label>
      <input
        autoComplete="new-password"
        id="password"
        minLength={8}
        name="password"
        pattern="(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}"
        required
        title="Use at least 8 characters, including an uppercase letter, a number, and a special character."
        type="password"
      />
      <p className="field-hint">
        At least 8 characters, with an uppercase letter, a number, and a special
        character.
      </p>

      {feedback && (
        <p className={`feedback ${feedback.type}`} role="status">
          {feedback.message}
        </p>
      )}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  );
}
