import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Lock, Mail, UserPlus, UserRound } from "lucide-react";

import IconInput from "../components/IconInput";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organization_name: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/propriedades");
    } catch (err) {
      if (!err?.response) {
        setError(
          "Não foi possível conectar ao servidor. Se você acabou de iniciar o Docker, aguarde alguns instantes e tente novamente."
        );
      } else {
        const data = err.response.data;
        if (data && typeof data === "object") {
          const firstError = Object.values(data).flat()[0];
          setError(firstError || "Não foi possível concluir o cadastro.");
        } else {
          setError("Não foi possível concluir o cadastro.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surfaceDark px-4 py-12">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-safra/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-atmosfera/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo className="h-12 w-12" labelClassName="text-2xl" />
        </div>

        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-slate-50">Criar conta</h1>
          <p className="mt-1 text-sm text-slate-400">
            Cadastre sua fazenda e comece a acompanhar o clima por talhão.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label-field" htmlFor="organization_name">
                Nome da fazenda / organização
              </label>
              <IconInput
                icon={Building2}
                id="organization_name"
                required
                value={form.organization_name}
                onChange={handleChange("organization_name")}
                placeholder="Fazenda Boa Vista"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-field" htmlFor="first_name">
                  Nome
                </label>
                <IconInput
                  icon={UserRound}
                  id="first_name"
                  required
                  value={form.first_name}
                  onChange={handleChange("first_name")}
                  placeholder="Ana"
                />
              </div>
              <div>
                <label className="label-field" htmlFor="last_name">
                  Sobrenome
                </label>
                <IconInput
                  icon={UserRound}
                  id="last_name"
                  required
                  value={form.last_name}
                  onChange={handleChange("last_name")}
                  placeholder="Silva"
                />
              </div>
            </div>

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
                value={form.email}
                onChange={handleChange("email")}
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
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange("password")}
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? (
                "Criando conta..."
              ) : (
                <>
                  <UserPlus size={18} />
                  Criar conta
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Já tem conta?{" "}
            <Link to="/login" className="font-semibold text-atmosfera hover:text-sky-400">
              Entrar
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
