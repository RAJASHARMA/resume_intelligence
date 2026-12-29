import { Link } from 'react-router-dom';

import RegisterForm from './forms/RegisterForm';

export default function Register() {
  return (
    <main className="page-shell">
      <section className="register-card" aria-labelledby="register-title">
        <div className="brand-mark" aria-hidden="true">
          RI
        </div>
        <p className="eyebrow">Resume Intelligence</p>
        <h1 id="register-title">Create your account</h1>
        <p className="intro">
          Start building a clearer picture of your career.
        </p>
        <RegisterForm />
        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
