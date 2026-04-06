import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { setAuthToken } from "../services/api";

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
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
      const data = await register(form);
      setAuthToken(data.token);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-81px)] max-w-4xl items-center px-4 py-10 sm:px-6">
      <section className="glass-panel w-full p-8 shadow-glow">
        <p className="text-sm uppercase tracking-[0.2em] text-sky-200">Create Account</p>
        <h1 className="mt-4 text-4xl font-semibold text-white">Set up your interview workspace</h1>
        <form onSubmit={handleSubmit} className="mt-8 grid gap-4 md:grid-cols-2">
          <input
            name="name"
            type="text"
            placeholder="Full name"
            value={form.name}
            onChange={handleChange}
            className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
          />
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none"
          />
          {error ? <p className="md:col-span-2 text-sm text-red-200">{error}</p> : null}
          <button
            type="submit"
            disabled={isLoading}
            className="md:col-span-2 rounded-2xl bg-orange-500 px-4 py-3 font-semibold text-white transition hover:bg-orange-400"
          >
            {isLoading ? "Creating..." : "Create account"}
          </button>
        </form>
        <p className="mt-5 text-sm text-slate-300">
          Already registered?{" "}
          <Link to="/login" className="text-orange-200 hover:text-orange-100">
            Login
          </Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
