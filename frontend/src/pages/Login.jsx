import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, LogIn, Mail } from "lucide-react";

import IconInput from "../components/IconInput";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/propriedades");
    } catch (err) {
      if (!err?.response) {
        setError(
          "Não foi possível conectar ao servidor. Se você acabou de iniciar o Docker, aguarde alguns instantes e tente novamente."
        );
      } else if (err.response.status === 401) {
        setError("Não foi possível entrar. Verifique seu e-mail e senha.");
      } else {
        setError("Ocorreu um erro ao entrar. Tente novamente em alguns instantes.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surfaceDark px-4 py-12">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-atmosfera/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-safra/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo className="h-12 w-12" labelClassName="text-2xl" />
        </div>

        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-slate-50">Entrar</h1>
          <p className="mt-1 text-sm text-slate-400">
            Acesse o painel de clima e manejo das suas propriedades.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-field" htmlFor="email">
                E-mail
              </label>
              <IconInput
                icon={Mail}
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@suafazenda.com.br"
              />
            </div>

            <div>
              <label className="label-field" htmlFor="password">
                Senha
              </label>
              <IconInput
                icon={Lock}
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? (
                "Entrando..."
              ) : (
                <>
                  <LogIn size={18} />
                  Entrar
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Ainda não tem conta?{" "}
            <Link to="/registro" className="font-semibold text-atmosfera hover:text-sky-400">
              Cadastre sua fazenda
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
