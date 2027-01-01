import { createAuthClient } from "better-auth/client";
import { twoFactorClient } from "better-auth/client/plugins";
const client = createAuthClient({ baseURL: window.location.origin, plugins: [twoFactorClient()] });
const root = document.querySelector("#auth"); const logo = document.querySelector("#logo").innerHTML;
const splash = document.querySelector("#splash"); setTimeout(() => splash?.classList.add("out"), 900);
let mode = "in"; let busy = false; let pendingOtp = false;
const field = (id, type, autocomplete, placeholder) => `<input id="${id}" name="${id}" type="${type}" autocomplete="${autocomplete}" placeholder="${placeholder}" aria-label="${placeholder}" required>`;
function render(message = "") {
  const title = mode === "up" ? "Create account" : pendingOtp ? "Enter your sign-in code" : "Welcome back";
  const fields = pendingOtp ? '<input id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code" aria-label="6-digit code" required>' : `${mode === "up" ? field("name", "text", "name", "Full name") : ""}${field("email", "email", "email", "Email")}${field("password", "password", mode === "up" ? "new-password" : "current-password", "Password")}`;
  root.innerHTML = `<form class="card box" id="nudge-auth-form" novalidate>${logo}<h1>${title}</h1>${fields}<small id="msg" role="alert">${message}</small><button type="submit" class="go" ${busy ? "disabled" : ""}>${busy ? "Please wait…" : pendingOtp ? "Verify code" : mode === "up" ? "Create account" : "Sign in"}</button>${pendingOtp ? '<button type="button" id="back">Back</button>' : mode === "in" ? '<button type="button" id="signup">Create account</button><button type="button" id="reset">Forgot password?</button>' : '<button type="button" id="back">Back to sign in</button>'}<small>Secure sign-in · password + email code</small></form>`;
  root.querySelector("#back")?.addEventListener("click", () => { pendingOtp = false; mode = "in"; render(); });
  root.querySelector("#signup")?.addEventListener("click", () => { mode = "up"; render(); });
  root.querySelector("#reset")?.addEventListener("click", () => render("Password reset is not enabled yet. Contact support for assistance."));
  root.querySelector("form").addEventListener("submit", submit);
}
async function submit(event) {
  event.preventDefault(); if (busy) return; busy = true;
  const form = new FormData(event.currentTarget); const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || ""); const name = String(form.get("name") || "").trim();
  const code = String(form.get("otp") || "").replace(/\D/g, ""); render();
  try {
    if (pendingOtp) {
      if (code.length !== 6) throw new Error("Enter the complete 6-digit code.");
      const result = await client.twoFactor.verifyOtp({ code }); if (result.error) throw new Error(result.error.message || "Code verification failed.");
      window.location.assign("/index.html#in"); return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email address.");
    if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
    if (mode === "up") {
      if (name.length < 2) throw new Error("Enter your name.");
      const result = await client.signUp.email({ name, email, password, callbackURL: "/" });
      if (result.error) throw new Error(result.error.message || "Account creation failed.");
      mode = "in"; render("Account created. Sign in with your password to receive your one-time code."); return;
    }
    const result = await client.signIn.email({ email, password }); if (result.error) throw new Error(result.error.message || "Sign-in failed.");
    if (!result.data?.twoFactorRedirect) throw new Error("Your account is not protected by the required second factor. Sign-in has been stopped.");
    const sent = await client.twoFactor.sendOtp(); if (sent.error) throw new Error(sent.error.message || "Could not send your sign-in code.");
    pendingOtp = true; render("A fresh code was sent to your account email.");
  } catch (error) { render(error instanceof Error ? error.message : "Something went wrong. Please try again."); }
  finally { busy = false; const button = root.querySelector('button[type="submit"]'); if (button) button.disabled = false; }
}
render();
