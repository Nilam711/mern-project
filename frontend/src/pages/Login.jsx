import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../api";

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const { data } = await API.post("/auth/login", form);
      localStorage.setItem("token", data.token);
      navigate("/todos");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Make sure backend is running on port 5000.");
    }
  };

  return (
    <div className="container">
      <h1 className="app-title">LineUP</h1>
      <h2>Login</h2>
      <p className="subtitle">Welcome back! Sign in to manage your todos.</p>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit} className="card">
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} />
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
        />
        <button type="submit">Login</button>
      </form>
      <p className="auth-link">
        New user? <Link to="/register">Register</Link>
      </p>
    </div>
  );
};

export default Login;
