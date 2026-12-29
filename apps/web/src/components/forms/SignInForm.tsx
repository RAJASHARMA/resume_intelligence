import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { signIn } from '../../services/authApi';

export default function SignInForm() {
  const navigate = useNavigate();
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
      await signIn({
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
      });
      form.reset();
      navigate('/');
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
      <label htmlFor="login-email">Email address</label>
      <input
        autoComplete="email"
        id="login-email"
        name="email"
        placeholder="you@example.com"
        required
        type="email"
      />

      <label htmlFor="login-password">Password</label>
      <input
        autoComplete="current-password"
        id="login-password"
        name="password"
        required
        type="password"
      />

      {feedback && (
        <p className={`feedback ${feedback.type}`} role="status">
          {feedback.message}
        </p>
      )}

      <button disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
