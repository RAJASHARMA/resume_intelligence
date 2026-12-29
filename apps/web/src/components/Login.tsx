import { Link } from 'react-router-dom';

import SignInForm from './forms/SignInForm';

export default function Login() {
  return (
    <section className="register-card" aria-labelledby="login-title">
      <div className="brand-mark" aria-hidden="true">
        RI
      </div>
      <p className="eyebrow">Resume Intelligence</p>
      <h1 id="login-title">Welcome back</h1>
      <p className="intro">Sign in to continue to your account.</p>
      <SignInForm />
      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
