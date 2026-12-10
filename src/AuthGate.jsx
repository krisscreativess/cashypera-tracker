import { createContext, useContext, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "./lib/supabase.js";
import { Cloud, LogOut, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

const AuthContext = createContext({ user: null, configured: false, signOut: async () => {} });
export const useAuth = () => useContext(AuthContext);

function AuthScreen() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setErrorMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setMessage(data.session
          ? "Your account is ready. You are now signed in."
          : "Account created. Please check your email and confirm your address before signing in.");
        if (!data.session) setMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setErrorMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand-mark"><Cloud size={24}/></div>
        <span className="eyebrow">KRIS CREATIVES</span>
        <h1>CashyPera Tracker</h1>
        <p className="auth-subtitle">Your money, organized wherever you go.</p>
        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setMessage(""); setErrorMessage(""); }}>Sign in</button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setMessage(""); setErrorMessage(""); }}>Create account</button>
        </div>
        <form onSubmit={handleSubmit}>
          <label>Email address
            <span className="auth-input-wrap"><Mail size={16}/><input type="email" autoComplete="email" required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)}/></span>
          </label>
          <label>Password
            <span className="auth-input-wrap"><LockKeyhole size={16}/><input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)}/></span>
          </label>
          {errorMessage && <p className="auth-message error" role="alert">{errorMessage}</p>}
          {message && <p className="auth-message success" role="status">{message}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}</button>
        </form>
        <p className="auth-security"><ShieldCheck size={15}/> Your financial records are private to your account.</p>
        <p className="auth-footnote">By continuing, you agree to use CashyPera responsibly. Never share your password with anyone.</p>
      </section>
    </main>
  );
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error("Unable to restore Supabase session:", error.message);
      setUser(data?.session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  if (!isSupabaseConfigured) {
    return (
      <AuthContext.Provider value={{ user: null, configured: false, signOut }}>
        <div className="cloud-setup-notice"><Cloud size={16}/><span>Cloud sync setup is pending. The app is currently using this browser's local data only.</span></div>
        {children}
      </AuthContext.Provider>
    );
  }

  if (loading) return <main className="auth-screen"><div className="auth-loading">Connecting securely to CashyPera...</div></main>;
  if (!user) return <AuthScreen/>;

  return (
    <AuthContext.Provider value={{ user, configured: true, signOut }}>
      <div className="cloud-account-bar">
        <span><Cloud size={15}/> Signed in as <strong>{user.email}</strong></span>
        <button type="button" onClick={signOut}><LogOut size={14}/> Sign out</button>
      </div>
      {children}
    </AuthContext.Provider>
  );
}
