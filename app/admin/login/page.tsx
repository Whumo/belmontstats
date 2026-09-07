"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";

export default function AdminLoginPage() {
  const [error, formAction, isPending] = useActionState(loginAction, null);

  return (
    <main>
      <h1>Admin Login</h1>
      <form action={formAction}>
        <label htmlFor="secret">Password</label>
        <input id="secret" name="secret" type="password" required autoFocus />
        <button type="submit" disabled={isPending}>
          {isPending ? "Signing in..." : "Sign in"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
