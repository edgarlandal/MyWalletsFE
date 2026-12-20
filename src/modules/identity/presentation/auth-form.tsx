"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { identityModule } from "@/modules/identity/module";
import { AppError } from "@/shared/domain/errors";

export const passwordSchema = z
  .string()
  .min(12, "Usa al menos 12 caracteres.")
  .max(128, "Usa como máximo 128 caracteres.");

const loginSchema = z.object({
  email: z.email("Escribe un correo válido."),
  password: passwordSchema,
});
const registerSchema = z
  .object({
    email: z.email("Escribe un correo válido."),
    password: passwordSchema,
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, {
    path: ["confirmation"],
    message: "Las contraseñas no coinciden.",
  });

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("");
  const isRegister = mode === "register";
  const schema = isRegister ? registerSchema : loginSchema;
  const form = useForm<LoginValues | RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      ...(isRegister ? { confirmation: "" } : {}),
    },
  });

  async function submit(values: LoginValues | RegisterValues) {
    setMessage("");
    try {
      const credentials = { email: values.email, password: values.password };
      if (isRegister) await identityModule.registerAndLogin(credentials);
      else await identityModule.login(credentials);
      const destination = searchParams.get("next");
      router.replace(
        destination?.startsWith("/") && !destination.startsWith("//")
          ? destination
          : "/dashboard",
      );
      router.refresh();
    } catch (error) {
      if (error instanceof AppError) {
        for (const { field, message: fieldMessage } of error.fields) {
          if (field === "email" || field === "password") form.setError(field, { type: "server", message: fieldMessage });
        }
      }
      setMessage(
        error instanceof Error ? error.message : "No se pudo iniciar sesión.",
      );
    }
  }

  return (
    <main className="auth-screen">
      <form
        className="form-card"
        onSubmit={form.handleSubmit(submit)}
        noValidate
      >
        <Link className="brand" href="/">
          <span className="brand-mark">m</span>
          <span>MyWallets</span>
        </Link>
        <h1>{isRegister ? "Empieza con claridad" : "Qué bueno verte"}</h1>
        <p>
          {isRegister
            ? "Crea tu espacio personal para llevar tus finanzas al día."
            : "Entra a tu libro personal de finanzas."}
        </p>
        <div className="field">
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...form.register("email")}
            aria-describedby={
              form.formState.errors.email ? "email-error" : undefined
            }
          />
          {form.formState.errors.email && (
            <small id="email-error" className="form-error">
              {form.formState.errors.email.message}
            </small>
          )}
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            {...form.register("password")}
            aria-describedby={
              form.formState.errors.password ? "password-error" : undefined
            }
          />
          {form.formState.errors.password && (
            <small id="password-error" className="form-error">
              {form.formState.errors.password.message}
            </small>
          )}
        </div>
        {isRegister && (
          <div className="field">
            <label htmlFor="confirmation">Confirma tu contraseña</label>
            <input
              id="confirmation"
              type="password"
              autoComplete="new-password"
              {...form.register("confirmation")}
            />
            {"confirmation" in form.formState.errors &&
              form.formState.errors.confirmation && (
                <small className="form-error">
                  {form.formState.errors.confirmation.message}
                </small>
              )}
          </div>
        )}
        {message && (
          <p role="alert" className="form-error">
            {message}
          </p>
        )}
        <button
          className="button full-width"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? "Guardando…"
            : isRegister
              ? "Crear cuenta"
              : "Iniciar sesión"}
        </button>
        <div className="form-foot">
          {isRegister ? (
            <>
              ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
            </>
          ) : (
            <>
              ¿Primera vez aquí? <Link href="/register">Crea tu cuenta</Link>
            </>
          )}
        </div>
      </form>
    </main>
  );
}
