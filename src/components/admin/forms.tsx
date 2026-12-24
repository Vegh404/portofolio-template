"use client";

import { useActionState } from "react";
import { createTokenAction, loginAction, passwordAction, revokeTokenAction, type FormState } from "@/app/admin/actions";

const start: FormState = {};

function Message({ state }: { state: FormState }) {
  return (
    <p className="form-message" role="status" data-error={Boolean(state.error)}>
      {state.error ?? state.done}
    </p>
  );
}

export function LoginForm() {
  const [state, action, busy] = useActionState(loginAction, start);
  return (
    <form action={action} className="form">
      <label>
        Username
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <Message state={state} />
      <button className="btn btn-red" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function PasswordForm({ username, minLength }: { username: string; minLength: number }) {
  const [state, action, busy] = useActionState(passwordAction, start);
  return (
    <form action={action} className="form">
      <input name="username" autoComplete="username" defaultValue={username} hidden readOnly />
      <label>
        Current password
        <input name="current" type="password" autoComplete="current-password" required />
      </label>
      <label>
        New password
        <input name="next" type="password" autoComplete="new-password" minLength={minLength} maxLength={200} required />
        <small>At least {minLength} characters.</small>
      </label>
      <Message state={state} />
      <button className="btn" disabled={busy}>
        {busy ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}

export function TokenForm({ active }: { active: boolean }) {
  const [state, create, busy] = useActionState(createTokenAction, start);
  return (
    <div className="form">
      {active && state.token && (
        <div className="token" role="status">
          <p>Copy this token now. It is not shown again.</p>
          <code>{state.token}</code>
        </div>
      )}
      <div className="actions">
        <form
          action={create}
          onSubmit={(event) => {
            if (active && !confirm("The current token stops working right away. Make a new one?")) event.preventDefault();
          }}
        >
          <button className="btn" disabled={busy}>
            {active ? "Replace token" : "Create token"}
          </button>
        </form>
        {active && (
          <form
            action={revokeTokenAction}
            onSubmit={(event) => {
              if (!confirm("The server can no longer send measurements. Revoke the token?")) event.preventDefault();
            }}
          >
            <button className="btn">Revoke token</button>
          </form>
        )}
      </div>
    </div>
  );
}
