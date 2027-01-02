const root = document.querySelector("#workspace-app");
setTimeout(() => document.querySelector("#splash")?.classList.add("out"), 500);
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};
async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "include",
    headers: { accept: "application/json", ...(options.body ? { "content-type": "application/json" } : {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
function showGate(title, message, signIn = false) {
  root.replaceChildren(node("h1", title), node("p", message));
  if (signIn) {
    const link = node("a", "Sign in to NUDGE"); link.href = "/auth.html"; root.append(link);
  }
}
function inviteForm(workspace) {
  const form = node("form", undefined, "card");
  const title = node("h3", "Invite a teammate");
  const email = node("input"); email.type = "email"; email.required = true; email.maxLength = 320; email.placeholder = "Teammate email"; email.setAttribute("aria-label", "Teammate email");
  const role = node("select"); role.setAttribute("aria-label", "Workspace role");
  for (const value of ["member", "admin", "read_only"]) {
    const option = node("option", value === "read_only" ? "Read only" : value[0].toUpperCase() + value.slice(1)); option.value = value; role.append(option);
  }
  const button = node("button", "Send invitation", "go"); button.type = "submit";
  const status = node("p", "");
  form.append(title, email, role, button, status);
  form.addEventListener("submit", async (event) => {
    event.preventDefault(); button.disabled = true; status.textContent = "Sending invitation…";
    try {
      const data = await request("/api/workspaces/invitations", {
        method: "POST", body: JSON.stringify({ workspaceId: workspace.id, email: email.value.trim(), role: role.value }),
      });
      status.textContent = `Invitation sent to ${data.invitation.email}. Expires ${new Date(data.invitation.expiresAt).toLocaleDateString()}.`;
      email.value = "";
    } catch (error) { status.textContent = error instanceof Error ? error.message : "Invitation failed."; }
    finally { button.disabled = false; }
  });
  return form;
}
function workspaceCard(workspace) {
  const card = node("section", undefined, "card");
  card.append(node("h2", workspace.name), node("p", `@${workspace.slug} · ${workspace.role}`));
  if (["owner", "admin"].includes(workspace.role)) card.append(inviteForm(workspace));
  const members = node("div");
  members.append(node("h3", "Members"));
  card.append(members);
  request(`/api/workspaces/members?workspaceId=${encodeURIComponent(workspace.id)}`)
    .then((data) => {
      if (!data.members.length) { members.append(node("p", "No active members.")); return; }
      for (const member of data.members) {
        members.append(node("p", `${member.name || member.email} · ${member.role}`));
      }
    })
    .catch(() => members.append(node("p", "Member list is temporarily unavailable.")));
  return card;
}
async function load() {
  root.replaceChildren(node("h1", "Workspaces"));
  const create = node("form", undefined, "card");
  const name = node("input"); name.required = true; name.minLength = 2; name.maxLength = 120; name.placeholder = "Workspace name"; name.setAttribute("aria-label", "Workspace name");
  const submit = node("button", "Create workspace", "go"); submit.type = "submit";
  const status = node("p", "");
  create.append(node("h2", "Create a workspace"), name, submit, status);
  create.addEventListener("submit", async (event) => {
    event.preventDefault(); submit.disabled = true; status.textContent = "Creating workspace…";
    try {
      const data = await request("/api/workspaces", { method: "POST", body: JSON.stringify({ name: name.value.trim() }) });
      status.textContent = `Created ${data.workspace.name}.`;
      name.value = "";
      await renderWorkspaces();
    } catch (error) { status.textContent = error instanceof Error ? error.message : "Workspace creation failed."; }
    finally { submit.disabled = false; }
  });
  root.append(create);
  await renderWorkspaces();
}
async function renderWorkspaces() {
  const existing = root.querySelector("#workspace-list"); existing?.remove();
  const list = node("div"); list.id = "workspace-list";
  try {
    const data = await request("/api/workspaces");
    if (!data.workspaces.length) list.append(node("p", "You have not joined a workspace yet."));
    for (const workspace of data.workspaces) list.append(workspaceCard(workspace));
  } catch (error) { list.append(node("p", error instanceof Error ? error.message : "Could not load workspaces.")); }
  root.append(list);
}
async function start() {
  try {
    const session = await request("/api/auth/get-session");
    if (!session?.user) { showGate("Sign in required", "Sign in to manage your NUDGE workspaces.", true); return; }
    if (session.user.emailVerified !== true || session.user.twoFactorEnabled !== true) {
      showGate("Account verification required", "Workspace management is available after email verification and fresh password-plus-OTP sign-in.");
      return;
    }
    await load();
  } catch {
    showGate("Workspace access unavailable", "NUDGE could not verify your account or connect to the workspace service. Please try again later.");
  }
}
start();
