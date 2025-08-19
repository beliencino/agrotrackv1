'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import './register.css';

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      if (res.ok) {
        router.push("/login");
      } else {
        setError("Error al registrar el usuario");
      }
    } catch {
      setError("Error al registrar el usuario");
    }
  };

  return (
    <div className="register-container">
      <form onSubmit={handleSubmit} className="register-card">
        <div className="register-header">
          <h2>Registrarse</h2>
        </div>
        <div className="register-form">
          <div className="input-group">
            <label className="label">Nombre</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              required
            />
          </div>
          <div className="input-group">
            <label className="label">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              required
            />
          </div>
          <div className="input-group">
            <label className="label">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              required
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="submit-button">
            Registrarse
          </button>
        </div>
        <p className="login-link">
          ¿Ya tienes cuenta?{' '}
          <a href="/login">Inicia sesión</a>
        </p>
      </form>
    </div>
  );
}