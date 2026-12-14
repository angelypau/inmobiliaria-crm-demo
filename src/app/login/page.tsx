"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, UserCheck, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AgencyMark } from "@/components/shared/AgencyMark";

const loginSchema = z.object({
  password: z.string().min(1, "Introduce la contraseña"),
});
type LoginForm = z.infer<typeof loginSchema>;

const HIGHLIGHTS = [
  { icon: Building2, label: "Cartera de propiedades y propietarios centralizada" },
  { icon: UserCheck, label: "Pipeline de leads con seguimiento en tiempo real" },
  { icon: Handshake, label: "Comisiones calculadas al cerrar cada operación" },
];

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(data: LoginForm) {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Error inesperado" }));
        setServerError(body.error || "No se pudo iniciar sesión");
        return;
      }
      router.replace("/");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-primary-900 text-primary-50 flex-col justify-between p-12">
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.08]"
          viewBox="0 0 400 400"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden
        >
          <path d="M 40 220 L 200 90 L 360 220" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 60 210 V 360 H 340 V 210" stroke="white" strokeWidth="80" fill="none" />
          <circle cx="60" cy="90" r="3" fill="white" />
          <circle cx="340" cy="330" r="3" fill="white" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <AgencyMark className="h-9 w-9 bg-white/15" />
          <p className="font-heading text-2xl font-semibold tracking-tight">
            Inmobiliaria Horizonte
          </p>
        </div>

        <div className="relative z-10 space-y-8 max-w-sm">
          <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight">
            Toda tu inmobiliaria, en un solo sitio.
          </h1>
          <ul className="space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-primary-50/90">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 shrink-0">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-sm">{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-primary-50/50">
          Demo — datos ficticios
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center bg-background px-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden flex flex-col items-center gap-2 text-center">
            <AgencyMark className="h-10 w-10" />
            <p className="font-heading text-xl font-semibold tracking-tight">
              Inmobiliaria Horizonte
            </p>
          </div>

          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">Bienvenido de nuevo</h2>
            <p className="text-sm text-muted-foreground">Acceso del equipo de la inmobiliaria</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                autoFocus
                className="h-11"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            {serverError && <p className="text-sm text-destructive">{serverError}</p>}

            <Button type="submit" className="w-full h-11 cursor-pointer" disabled={submitting}>
              {submitting ? "Entrando…" : "Entrar"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
