"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type DemoAccount = {
  email: string;
  password: string;
  name: string;
  role: string;
};

type AdminLoginFormProps = {
  demos: Array<DemoAccount>;
};

export function AdminLoginForm({ demos }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(demos[0]?.email ?? "");
  const [password, setPassword] = useState(demos[0]?.password ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const payload = (await response.json().catch(() => null)) as
        | { success: true }
        | { success: false; error?: string }
        | null;

      if (!response.ok || !payload || payload.success !== true) {
        throw new Error(payload && "error" in payload ? payload.error ?? "No se pudo iniciar sesión" : "No se pudo iniciar sesión");
      }

      router.replace("/admin");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit} autoComplete="off">
      <label className="field">
        <span>Email</span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@botana.local"
          autoComplete="off"
          data-bwignore="true"
          data-1p-ignore="true"
          data-lpignore="true"
        />
      </label>
      <label className="field">
        <span>Contraseña</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="BotanaAdmin123!"
          autoComplete="new-password"
          data-bwignore="true"
          data-1p-ignore="true"
          data-lpignore="true"
        />
      </label>
      {error ? <p className="notice notice-error login-notice-error">{error}</p> : null}
      <div className="login-form-actions">
        <button className="primary" type="submit" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </div>
      <div className="login-demo-actions">
        {demos.map((demo) => (
          <button
            key={demo.email}
            className="login-demo-button"
            type="button"
            onClick={() => {
              setEmail(demo.email);
              setPassword(demo.password);
            }}
          >
            Usar {demo.name}
          </button>
        ))}
      </div>
    </form>
  );
}
