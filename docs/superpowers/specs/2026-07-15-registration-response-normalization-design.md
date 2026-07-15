# Registration Response Normalization Design

## Goal

Prevent account enumeration through registration responses by making duplicate
registration behave exactly like a successful registration that requires email
confirmation.

## Root Cause

`AuthProvider.signUp` translates any Supabase error into an `AuthResult` with a
non-null `error`. A normal registration with email confirmation enabled instead
returns `{ error: null, needsEmailConfirmation: true }` when `data.session` is
`null`. The UI therefore exposes duplicate registration through both the
result shape and the error styling/message.

## Design

Duplicate registration is normalized only at the `signUp` boundary. Messages
containing `duplicate`, `already registered`, or `already been registered` are
treated as a pending email-confirmation success whether Supabase returns the
error in its response or throws it. The exact normalized result is:

```ts
{ error: null, needsEmailConfirmation: true }
```

The generic auth error translator no longer maps duplicate-registration
messages, preventing sign-in or sign-out from accidentally receiving the
registration-specific success behavior. Weak-password, network, and unknown
errors continue to return translated non-null errors.

`AuthForm` already renders the confirmation status and skips
`onAuthenticated` for `needsEmailConfirmation`; no UI implementation change is
needed. Tests will verify that duplicate and normal `session:null` registration
produce equal provider results, equal confirmation UI text, and no navigation.

## Testing

- Provider tests compare normal `session:null`, `User already registered`, and
  `duplicate user record` results against the exact normalized `AuthResult`.
- Auth form integration tests exercise provider-backed registration flows and
  compare the confirmation text and navigation callback behavior.
- Registration weak-password and network failures remain visible errors and do
  not navigate.
- Run the focused auth test, then the full `test`, `lint`, and `build` scripts.
