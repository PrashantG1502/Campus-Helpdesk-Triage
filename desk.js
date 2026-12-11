import {
    accounts, allRequests, availablePriorities, readSeed, saveReview, sendUpdate, statuses, submitRequest,
} from "./store.js";
import { getProfile, hasSupabaseConfig, signIn, signOut, signUpStudent, requestPasswordReset } from "./auth.js";
import { listComplaints, saveComplaintReview, sendComplaintUpdate, submitComplaint } from "./backend.js";
import { options, renderList, renderTicket } from "./view.js";

const byId = id => document.getElementById(id);
const screen = {
    signin: byId("signin"), signinForm: byId("signin-form"),
    authTitle: byId("auth-title"), authSubmit: byId("auth-submit"), authError: byId("auth-error"),
    nameField: byId("name-field"), enrollmentField: byId("enrollment-field"),
    emailField: byId("email-field"), passwordField: byId("password-field"),
    workspace: byId("workspace"), title: byId("page-title"), description: byId("page-description"),
    name: byId("account-name"), role: byId("account-role"), notice: byId("notice"),
    query: byId("query"), status: byId("status-filter"), priority: byId("priority-filter"),
    priorityField: byId("priority-field"), count: byId("request-count"),
    list: byId("request-list"), ticket: byId("ticket"), intake: byId("intake"),
    form: byId("intake-form"), intakeTitle: byId("intake-title"), intakeError: byId("intake-error"),
    reporter: byId("reporter-field"), submit: byId("submit-intake"),
    newButton: byId("new-request"), intakeNav: byId("intake-nav"),
};

const state = { actor: null, selected: null, seed: [], requests: [], seedError: false, backend: hasSupabaseConfig() };
const sessionKey = "campus-helpdesk-demo-account";
const isStaff = () => ["Staff", "staff", "admin"].includes(state.actor?.role);

options(screen.status, statuses, "All statuses");
options(screen.priority, availablePriorities, "All priorities");

function announce(message) {
    screen.notice.textContent = message;
}

function select(id) {
    state.selected = id;
    render();
    screen.list.querySelector('[data-id="' + CSS.escape(id) + '"]')?.focus();
}

function resetFilters() {
    screen.query.value = "";
    screen.status.value = "";
    screen.priority.value = "";
}

async function write(change, notice) {
    try {
        await change();
        if (state.backend) state.requests = await listComplaints();
    } catch (error) {
        announce(error?.message || "The change could not be saved.");
        return false;
    }
    render();
    announce(notice);
    return true;
}

function render() {
    if (!state.actor) return;
    const staff = isStaff();
    const owned = state.backend
        ? state.requests
        : allRequests(state.seed).filter(request => staff || request.studentId === state.actor.id);
    const query = screen.query.value.trim().toLowerCase();
    const visible = owned.filter(request => {
        const searchable = [request.id, request.subject, request.text, staff ? request.sender : ""].join(" ").toLowerCase();
        return searchable.includes(query) && (!screen.status.value || request.review.status === screen.status.value)
            && (!staff || !screen.priority.value || request.review.priority === screen.priority.value);
    });
    const selected = visible.find(request => request.id === state.selected) ?? visible[0];
    state.selected = selected?.id ?? null;
    screen.count.textContent = visible.length + " of " + owned.length + " requests";
    renderList(screen.list, visible, state.selected, staff, select);
    renderTicket(screen.ticket, selected, staff, changes => {
        changes.handoff = changes.handoff.trim();
        if (changes.status === "assigned" && (!changes.team || !changes.handoff)) {
            announce("Choose a team and write a handoff before assigning this request.");
            return;
        }
        if (state.backend) {
            write(async () => saveComplaintReview(selected.id, changes, state.actor), "Triage saved.");
        } else {
            write(() => saveReview(selected.id, changes, state.actor), "Triage saved.");
        }
    }, text => {
        if (state.backend) {
            write(async () => sendComplaintUpdate(selected.id, text, state.actor), "Update sent to the student.");
        } else {
            write(() => sendUpdate(selected.id, text, state.actor), "Update sent to the student.");
        }
    });
}

async function openWorkspace(account) {
    state.actor = account;
    state.selected = null;
    screen.signin.hidden = true;
    screen.workspace.hidden = false;
    screen.name.textContent = account.display_name || account.name;
    screen.role.textContent = account.role;
    screen.title.textContent = isStaff() ? "Service desk" : "My requests";
    screen.description.textContent = isStaff()
        ? "Read, assign, and respond to campus requests."
        : "Report a campus issue and follow updates from the helpdesk.";
    const action = isStaff() ? "Log a message" : "New request";
    screen.newButton.textContent = action;
    screen.intakeNav.textContent = action;
    screen.priorityField.hidden = !isStaff();
    resetFilters();
    if (state.backend) {
        try {
            state.requests = await listComplaints();
        } catch (error) {
            announce(error?.message || "Requests could not be loaded.");
        }
    }
    render();
    announce(state.seedError ? "Sample requests could not be loaded." : "");
}

function openIntake() {
    const staff = isStaff();
    screen.form.reset();
    screen.intakeError.textContent = "";
    screen.reporter.hidden = !staff;
    screen.form.elements.reporter.required = staff;
    screen.intakeTitle.textContent = staff ? "Log a message" : "New request";
    screen.submit.textContent = staff ? "Add to service desk" : "Submit request";
    screen.intake.showModal();
}

let authMode = "signin";

function setAuthMode(mode) {
    authMode = mode;
    screen.authError.textContent = "";
    const register = mode === "register";
    const reset = mode === "reset";
    screen.nameField.hidden = !register;
    screen.enrollmentField.hidden = register ? false : false;
    screen.emailField.hidden = reset ? false : false;
    screen.passwordField.hidden = reset;
    screen.authTitle.textContent = register ? "Student registration" : reset ? "Reset password" : "Sign in";
    screen.authSubmit.textContent = register ? "Register" : reset ? "Send reset email" : "Sign in";
}

screen.signinForm.addEventListener("submit", async event => {
    event.preventDefault();
    screen.authError.textContent = "";
    const fields = new FormData(screen.signinForm);
    const value = key => String(fields.get(key) || "").trim();
    try {
        if (!state.backend) throw new Error("Supabase configuration is required. Copy supabase-config.example.js to supabase-config.js.");
        if (authMode === "register") {
            await signUpStudent({ displayName: value("name"), enrollmentNumber: value("enrollment"), email: value("email"), password: value("password") });
            screen.authError.textContent = "Check your college email and confirm the registration link before signing in.";
            return;
        }
        if (authMode === "reset") {
            await requestPasswordReset(value("email"));
            screen.authError.textContent = "If an eligible account exists, a password-reset email has been sent.";
            return;
        }
        await signIn({ enrollmentNumber: value("enrollment"), email: value("email"), password: value("password") });
        const profile = await getProfile();
        if (!profile) throw new Error("Unable to verify the signed-in account.");
        await openWorkspace(profile);
    } catch (error) {
        screen.authError.textContent = error?.message || "Authentication failed.";
    }
});
byId("auth-register").addEventListener("click", () => setAuthMode(authMode === "register" ? "signin" : "register"));
byId("auth-reset").addEventListener("click", () => setAuthMode(authMode === "reset" ? "signin" : "reset"));
byId("signout").addEventListener("click", async () => {
    if (state.backend) {
        try { await signOut(); } catch (error) { announce(error?.message || "Sign-out could not be completed."); }
    }
    sessionStorage.removeItem(sessionKey);
    state.actor = null;
    state.selected = null;
    screen.ticket.replaceChildren();
    screen.list.replaceChildren();
    screen.workspace.hidden = true;
    screen.signin.hidden = false;
    setAuthMode("signin");
    screen.signinForm.elements.enrollment?.focus();
});
byId("requests-nav").addEventListener("click", () => { resetFilters(); render(); });
byId("close-intake").addEventListener("click", () => screen.intake.close());
screen.intakeNav.addEventListener("click", openIntake);
screen.newButton.addEventListener("click", openIntake);
screen.form.addEventListener("submit", async event => {
    event.preventDefault();
    const fields = new FormData(screen.form);
    const value = key => String(fields.get(key) || "").trim();
    const values = { reporter: value("reporter"), subject: value("subject"), location: value("location"), text: value("message") };
    if (!values.subject || !values.text || (isStaff() && !values.reporter)) {
        screen.intakeError.textContent = "Enter the required details before submitting.";
        return;
    }
    try {
        if (state.backend) {
            state.selected = await submitComplaint(values, state.actor);
            state.requests = await listComplaints();
        } else {
            state.selected = submitRequest(values, state.actor);
        }
    } catch (error) {
        screen.intakeError.textContent = error?.message || "The request could not be saved.";
        return;
    }
    screen.intake.close();
    resetFilters();
    render();
    announce("Request saved as " + state.selected + ".");
});
screen.query.addEventListener("input", render);
screen.status.addEventListener("change", render);
screen.priority.addEventListener("change", render);
window.addEventListener("storage", event => {
    if (event.key === "campus-helpdesk-workspace-v2") render();
});

if (state.backend) {
    try {
        const profile = await getProfile();
        if (profile) await openWorkspace(profile);
    } catch (error) {
        screen.authError.textContent = error?.message || "Your session could not be restored.";
    }
}
try {
    state.seed = await readSeed();
    render();
} catch {
    state.seedError = true;
    if (state.actor) announce("Sample requests could not be loaded.");
}
