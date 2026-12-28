"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { identityModule } from "@/modules/identity/module";
import { AppError } from "@/shared/domain/errors";
import { passwordSchema } from "./auth-form";

const schema = z
  .object({ current_password: z.string().min(1, "Escribe tu contraseña actual."), new_password: passwordSchema, confirmation: z.string() })
  .refine((value) => value.new_password === value.confirmation, {
    path: ["confirmation"],
    message: "Las contraseñas no coinciden.",
  });

type Values = z.infer<typeof schema>;

export function ChangePasswordForm() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { current_password: "", new_password: "", confirmation: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function submit(values: Values) {
    setMessage("");
    setSuccess(false);
    try {
      await identityModule.changePassword(values.current_password, values.new_password);
      form.reset();
      setSuccess(true);
    } catch (error) {
      if (error instanceof AppError) {
        for (const { field, message: fieldMessage } of error.fields) {
          if (field === "current_password" || field === "new_password") form.setError(field, { type: "server", message: fieldMessage });
        }
      }
      setMessage(error instanceof Error ? error.message : "No se pudo cambiar la contraseña.");
    }
  }

  return (
    <form className="form-card" onSubmit={form.handleSubmit(submit)} noValidate>
      <h1>Cambiar contraseña</h1>
      <p>Tu sesión actual seguirá activa; las demás se cerrarán.</p>
      <div className="field">
        <label htmlFor="current_password">Contraseña actual</label>
        <input
          id="current_password"
          type="password"
          autoComplete="current-password"
          {...form.register("current_password")}
          aria-describedby={errors.current_password ? "current-password-error" : undefined}
        />
        {errors.current_password && (
          <small id="current-password-error" className="form-error">{errors.current_password.message}</small>
        )}
      </div>
      <div className="field">
        <label htmlFor="new_password">Nueva contraseña</label>
        <input
          id="new_password"
          type="password"
          autoComplete="new-password"
          {...form.register("new_password")}
          aria-describedby={errors.new_password ? "new-password-error" : undefined}
        />
        {errors.new_password && (
          <small id="new-password-error" className="form-error">{errors.new_password.message}</small>
        )}
      </div>
      <div className="field">
        <label htmlFor="confirmation">Confirma la nueva contraseña</label>
        <input
          id="confirmation"
          type="password"
          autoComplete="new-password"
          {...form.register("confirmation")}
          aria-describedby={errors.confirmation ? "confirmation-error" : undefined}
        />
        {errors.confirmation && (
          <small id="confirmation-error" className="form-error">{errors.confirmation.message}</small>
        )}
      </div>
      {message && <p role="alert" className="form-error">{message}</p>}
      {success && <p role="status">Contraseña actualizada.</p>}
      <button className="button full-width" disabled={isSubmitting}>
        {isSubmitting ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
