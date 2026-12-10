import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, GraduationCap, ShieldCheck } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import "./Login.css";

function Login() {
  const [email, setEmail] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { isAuthenticated, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  function toggleAuthMode() {
    setIsSignup((current) => !current);
    setCollegeName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    if (isSignup && !collegeName.trim()) {
      setError("Enter your college name.");
      return;
    }
    if (isSignup && password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      if (isSignup) await signup(collegeName.trim(), normalizedEmail, password, rememberMe);
      else await login(normalizedEmail, password, rememberMe);
      const from = location.state?.from;
      navigate(from ? `${from.pathname}${from.search || ""}${from.hash || ""}` : "/", { replace: true });
    } catch (loginError) {
      setError(loginError.message || "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel">
        <Link to="/login" className="login-brand" aria-label="SmartCampus360 home">
          <span className="login-brand-icon"><GraduationCap size={27} /></span>
          <span><strong>SmartCampus<span>360</span></strong><small>Campus management platform</small></span>
        </Link>

        <div className="login-brand-copy">
          <div className="login-eyebrow"><span></span> SMARTER CAMPUS OPERATIONS</div>
          <h1>Everything on campus,<br /><span>in one place.</span></h1>
          <p>Stay connected to the spaces, services, and people that keep your campus moving.</p>
        </div>

        <div className="login-preview" aria-hidden="true">
          <div className="preview-topline"><span>Campus overview</span><span className="preview-live"><i></i> Live</span></div>
          <div className="preview-metrics"><div><span>Classrooms</span><strong>48</strong></div><div><span>Resources</span><strong>76%</strong></div><div><span>Available</span><strong>32%</strong></div></div>
          <div className="preview-chart"><div className="preview-chart-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div className="preview-chart-line"></div></div>
        </div>

        <div className="login-brand-footer"><ShieldCheck size={16} /> Secure access for campus administrators</div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-card">
          <div className="login-mobile-brand"><span className="login-brand-icon"><GraduationCap size={24} /></span><strong>SmartCampus<span>360</span></strong></div>
          <div className="login-heading">
            <span className="login-welcome">{isSignup ? "GET STARTED" : "WELCOME BACK"}</span>
            <h2>{isSignup ? "Create your account" : "Sign in to your account"}</h2>
            <p>{isSignup ? "Create an administrator account for SmartCampus360." : "Enter your administrator credentials to continue."}</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {isSignup && <><label htmlFor="college-name">College name</label><input id="college-name" type="text" autoComplete="organization" required value={collegeName} onChange={(event) => setCollegeName(event.target.value)} placeholder="Your college or campus" /></>}
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" autoComplete="username" autoFocus required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@campus.edu" />

            <div className="login-password-label"><label htmlFor="login-password">Password</label></div>
            <div className="login-password-field">
              <input id="login-password" type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} minLength={isSignup ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
              <button type="button" className="password-visibility" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {isSignup && <><div className="login-password-label"><label htmlFor="confirm-password">Confirm password</label></div><div className="login-password-field"><input id="confirm-password" type={showPassword ? "text" : "password"} autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" /></div></>}

            <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>Remember me</span><small>{rememberMe ? "Stay signed in on this device" : "Sign out when this tab closes"}</small></label>

            {error && <div className="login-error" role="alert">{error}</div>}

            <button className="login-submit" type="submit" disabled={submitting}>
              {submitting ? <><span className="login-spinner"></span> {isSignup ? "Creating account..." : "Signing in..."}</> : isSignup ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="login-account-switch">
            {isSignup ? "Already have an account?" : "New to SmartCampus360?"}
            <button type="button" onClick={toggleAuthMode}> {isSignup ? "Sign in" : "Create an account"}</button>
          </p>

          <p className="login-security-note"><ShieldCheck size={15} /> Your connection and account are protected.</p>
        </div>
        <footer className="login-copyright">© {new Date().getFullYear()} SmartCampus360 <span>·</span> Campus operations, simplified</footer>
      </section>
    </main>
  );
}

export default Login;
