const root = document.querySelector("#invite");
const params = new URLSearchParams(location.search);
const token = params.get("token") || "";
setTimeout(() => document.querySelector("#splash")?.classList.add("out"), 500);

function show(title, message, actionLabel, action) {
  root.replaceChildren();
  const h = document.createElement("h1"); h.textContent = title;
  const p = document.createElement("p"); p.textContent = message;
  root.append(h, p);
  if (actionLabel && action) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "go"; button.textContent = actionLabel;
    button.addEventListener("click", action); root.append(button);
  }
}
async function start() {
  if (!token || token.length < 32 || token.length > 128) {
    show("Invalid invitation", "This invitation link is missing or malformed.");
    return;
  }
  let session;
  try {
    const response = await fetch("/api/auth/get-session", { credentials: "include", headers: { accept: "application/json" } });
    if (response.ok) session = await response.json();
  } catch {}
  if (!session?.user) {
    show("Sign in to continue", "Sign in with the email address this invitation was sent to, then reopen this invitation link.", "Open sign in", () => location.assign("/auth.html"));
    return;
  }
  show("Accept workspace invitation", "You are signed in. Confirm that you want to join this workspace.", "Accept invitation", async () => {
    const button = root.querySelector("button"); if (button) button.disabled = true;
    try {
      const response = await fetch("/api/workspaces/invitations/accept", {
        method: "POST", credentials: "include",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error === "invited_email_must_match_signed_in_account"
        ? "Sign in with the email address the invitation was sent to."
        : result.error === "verified_two_factor_account_required"
          ? "Your account must complete email verification and two-factor sign-in before accepting."
          : "This invitation could not be accepted. It may have expired or already been used.");
      history.replaceState(null, "", "/invite.html");
      show("Invitation accepted", "You have joined the workspace. NUDGE will open your workspace when its workspace interface is enabled.", "Open NUDGE", () => location.assign("/index.html"));
    } catch (error) {
      show("Unable to accept invitation", error instanceof Error ? error.message : "Please try again.");
    }
  });
}
start();
