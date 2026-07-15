"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createGuestSession } from "../lib/api";

type WelcomeScreenProps = {
  code: string;
  venueName: string;
  tableName: string;
  hasActiveSession: boolean;
};

export function WelcomeScreen({ code, venueName, tableName, hasActiveSession }: WelcomeScreenProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Por favor, introduce tu nombre.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await createGuestSession(code, trimmedName);
      router.push(`/session/${response.sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <div className="welcome-container">
      <main className="welcome-card">
        <header className="welcome-header">
          <span className="welcome-venue-badge">{venueName}</span>
          <h1 className="welcome-title">{tableName}</h1>
          <p className="welcome-subtitle">
            {hasActiveSession
              ? "Hay una sesión activa en esta mesa. Introduce tu nombre para unirte al grupo y ver el menú."
              : "Escanea y pide al instante. Escribe tu nombre para empezar tu experiencia."}
          </p>
        </header>

        <form onSubmit={handleSubmit} className="welcome-form">
          <div className="welcome-input-group">
            <label htmlFor="diner-name" className="welcome-label">
              ¿Cómo te llamas?
            </label>
            <input
              id="diner-name"
              type="text"
              className="welcome-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Jensy, María, Carlos"
              maxLength={25}
              autoComplete="off"
              disabled={loading}
              autoFocus
            />
            {error && <p className="welcome-error">{error}</p>}
          </div>

          <button
            type="submit"
            className="welcome-submit-btn"
            disabled={loading || !name.trim()}
          >
            {loading ? "Entrando..." : hasActiveSession ? "Unirse a la mesa" : "Ver el menú"}
          </button>
        </form>

        <footer className="welcome-footer">
          <p>Menus Platform · Sin descargas, sin registros</p>
        </footer>
      </main>

      <style jsx>{`
        .welcome-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle at top, #1e293b 0%, #0f172a 100%);
          padding: 20px;
          font-family: 'Outfit', 'Inter', sans-serif;
        }

        .welcome-card {
          width: 100%;
          max-width: 440px;
          background: rgba(30, 41, 59, 0.7);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 24px;
          padding: 40px 32px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .welcome-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 12px;
        }

        .welcome-venue-badge {
          background: rgba(37, 99, 235, 0.15);
          color: #3b82f6;
          padding: 6px 14px;
          border-radius: 100px;
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          border: 1px solid rgba(37, 99, 235, 0.25);
        }

        .welcome-title {
          font-size: 2.2rem;
          color: #ffffff;
          font-weight: 800;
          margin: 0;
          letter-spacing: -0.02em;
        }

        .welcome-subtitle {
          font-size: 0.95rem;
          color: #94a3b8;
          line-height: 1.5;
          margin: 0;
        }

        .welcome-form {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .welcome-input-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .welcome-label {
          color: #e2e8f0;
          font-size: 0.9rem;
          font-weight: 600;
        }

        .welcome-input {
          background: rgba(15, 23, 42, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 14px 16px;
          color: #ffffff;
          font-size: 1rem;
          outline: none;
          transition: all 0.2s ease;
        }

        .welcome-input:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.2);
          background: rgba(15, 23, 42, 0.8);
        }

        .welcome-error {
          color: #ef4444;
          font-size: 0.8rem;
          margin: 4px 0 0 0;
          font-weight: 500;
        }

        .welcome-submit-btn {
          background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
          border: none;
          color: #ffffff;
          font-size: 1rem;
          font-weight: 600;
          padding: 14px;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
        }

        .welcome-submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 6px 16px rgba(37, 99, 235, 0.3);
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        }

        .welcome-submit-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .welcome-submit-btn:disabled {
          background: #334155;
          color: #64748b;
          cursor: not-allowed;
          box-shadow: none;
        }

        .welcome-footer {
          text-align: center;
          font-size: 0.75rem;
          color: #64748b;
        }
      `}</style>
    </div>
  );
}
