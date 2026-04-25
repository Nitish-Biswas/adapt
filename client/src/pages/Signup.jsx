import { ArrowLeft } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await signup(form);
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <main className="auth-page">
      <Link className="ghost-button" to="/">
        <ArrowLeft size={18} />
        Back
      </Link>
      <form className="auth-panel" onSubmit={handleSubmit}>
        <p className="eyebrow">Start the semester calmly</p>
        <h1>Sign Up</h1>
        {error && <div className="form-error">{error}</div>}
        <label>
          Name
          <input
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            minLength="6"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </label>
        <button className="primary-button" type="submit">
          Create Account
        </button>
        <p className="auth-switch">
          Already studying? <Link to="/login">Login</Link>
        </p>
      </form>
    </main>
  );
}
