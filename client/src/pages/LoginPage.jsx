import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { setAuthToken } from "../services/api";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setIsLoading(true);
      setError("");
      const data = await login(form);
      setAuthToken(data.token);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-81px)] max-w-6xl items-center px-4 py-10 sm:px-6">
      <div className="grid w-full gap-8 lg:grid-cols-[1.15fr,0.85fr]">
        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
          <p className="text-sm uppercase tracking-[0.2em] text-orange-200">AI Interview Practice</p>
          <h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight text-white">
            Train like the interview is real.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            Upload your resume, step into a voice-ready interview loop, and get candid feedback on DSA,
            backend fundamentals, and system design communication.
          </p>
        </section>

        <section className="glass-panel p-8 shadow-glow">
          <h2 className="text-2xl font-semibold text-white">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-300">Sign in to continue your interview prep.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
            />
            <input
              name="password"
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
            />
            {error ? <p className="text-sm text-red-200">{error}</p> : null}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-2xl bg-orange-500 px-4 py-3 font-semibold text-white transition hover:bg-orange-400"
            >
              {isLoading ? "Signing in..." : "Login"}
            </button>
          </form>
          <p className="mt-5 text-sm text-slate-300">
            New here?{" "}
            <Link to="/register" className="text-orange-200 hover:text-orange-100">
              Create an account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
