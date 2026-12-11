import {
    accounts, allRequests, availablePriorities, readSeed, saveReview, sendUpdate, statuses, submitRequest,
} from "./store.js";
import { options, renderList, renderTicket } from "./view.js";

const byId = id => document.getElementById(id);
const screen = {
    signin: byId("signin"), signinForm: byId("signin-form"), picker: byId("account-picker"),
    topbarName: byId("topbar-name"), topbarContext: byId("topbar-context"),
    openCount: byId("open-count"), assignedCount: byId("assigned-count"), updatesCount: byId("updates-count"),
    workspace: byId("workspace"), title: byId("page-title"), description: byId("page-description"),
    name: byId("account-name"), role: byId("account-role"), notice: byId("notice"),
    query: byId("query"), status: byId("status-filter"), priority: byId("priority-filter"),
    priorityField: byId("priority-field"), count: byId("request-count"),
    list: byId("request-list"), ticket: byId("ticket"), intake: byId("intake"),
    form: byId("intake-form"), intakeTitle: byId("intake-title"), intakeError: byId("intake-error"),
    reporter: byId("reporter-field"), submit: byId("submit-intake"),
    newButton: byId("new-request"), intakeNav: byId("intake-nav"),
};

const state = { actor: null, selected: null, seed: [], seedError: false };
const sessionKey = "campus-helpdesk-demo-account";
const isStaff = () => state.actor?.role === "Staff";

options(screen.picker, { "": "Choose a demo account", ...Object.fromEntries(accounts.map(account => [account.id, account.label])) });
options(screen.status, statuses, "All statuses");
options(screen.priority, availablePriorities, "All priorities");

function announce(message) {
    screen.notice.textContent = message;
}

function setFieldError(control, errorId, message) {
    const error = byId(errorId);
    if (!control || !error) return;
    control.setAttribute("aria-invalid", "true");
    if (!control.getAttribute("aria-describedby")?.includes(errorId)) {
        control.setAttribute("aria-describedby", errorId);
    }
    error.textContent = message;
}

function clearFieldError(control, errorId) {
    const error = byId(errorId);
    if (!control || !error) return;
    control.removeAttribute("aria-invalid");
    error.textContent = "";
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
    } catch {
        announce("The change could not be saved in this browser.");
        return false;
    }
    render();
    announce(notice);
    return true;
}

function render() {
    if (!state.actor) return;
    const staff = isStaff();
    const owned = allRequests(state.seed).filter(request => staff || request.studentId === state.actor.id);
    const query = screen.query.value.trim().toLowerCase();
    const visible = owned.filter(request => {
        const searchable = [request.id, request.subject, request.text, staff ? request.sender : ""].join(" ").toLowerCase();
        return searchable.includes(query) && (!screen.status.value || request.review.status === screen.status.value)
            && (!staff || !screen.priority.value || request.review.priority === screen.priority.value);
    });
    const selected = visible.find(request => request.id === state.selected) ?? visible[0];
    state.selected = selected?.id ?? null;
    screen.count.textContent = visible.length + " of " + owned.length + " requests";
    screen.openCount.textContent = owned.filter(request => request.review.status !== "resolved").length;
    screen.assignedCount.textContent = owned.filter(request => ["assigned", "active", "waiting"].includes(request.review.status)).length;
    screen.updatesCount.textContent = owned.reduce((total, request) => total + (request.review.updates?.length ?? 0), 0);
    renderList(screen.list, visible, state.selected, staff, select);
    renderTicket(screen.ticket, selected, staff, changes => {
        changes.handoff = changes.handoff.trim();
        if (changes.status === "assigned" && (!changes.team || !changes.handoff)) {
            announce("Choose a team and write a handoff before assigning this request.");
            return false;
        }
        return write(() => saveReview(selected.id, changes, state.actor), "Triage saved.");
    }, text => {
        return write(() => sendUpdate(selected.id, text, state.actor), "Update sent to the student.");
    });
}

function openWorkspace(account) {
    state.actor = account;
    state.selected = null;
    screen.signin.hidden = true;
    screen.workspace.hidden = false;
    document.querySelector(".skip")?.setAttribute("href", "#main");
    screen.name.textContent = account.name;
    screen.role.textContent = account.role;
    screen.topbarName.textContent = account.name;
    screen.topbarContext.textContent = isStaff() ? "Helpdesk Workspace" : "Campus Helpdesk";
    screen.title.textContent = isStaff() ? "Service desk" : "My requests";
    screen.description.textContent = isStaff()
        ? "Read, assign, and respond to campus requests."
        : "Report a campus issue and follow updates from the helpdesk.";
    const action = isStaff() ? "Log a message" : "New request";
    screen.newButton.textContent = action;
    screen.intakeNav.textContent = action;
    screen.priorityField.hidden = !isStaff();
    resetFilters();
    render();
    announce(state.seedError ? "Sample requests could not be loaded." : "");
}

function openIntake() {
    const staff = isStaff();
    screen.form.reset();
    screen.intakeError.textContent = "";
    screen.submit.disabled = false;
    for (const [controlName, errorId] of [["reporter", "reporter-error"], ["subject", "subject-error"], ["location", "location-error"], ["message", "message-error"]]) {
        clearFieldError(screen.form.elements[controlName], errorId);
    }
    screen.reporter.hidden = !staff;
    screen.form.elements.reporter.required = staff;
    screen.intakeTitle.textContent = staff ? "Log a message" : "New request";
    screen.submit.textContent = staff ? "Add to service desk" : "Submit request";
    screen.intake.showModal();
}

screen.signinForm.addEventListener("submit", event => {
    event.preventDefault();
    const submit = byId("signin-submit");
    clearFieldError(screen.picker, "account-error");
    const account = accounts.find(item => item.id === screen.picker.value);
    if (!account) {
        setFieldError(screen.picker, "account-error", "Choose a demo account before signing in.");
        screen.picker.focus();
        return;
    }
    submit.disabled = true;
    try {
        sessionStorage.setItem(sessionKey, account.id);
        openWorkspace(account);
    } catch {
        setFieldError(screen.picker, "account-error", "Sign-in could not be completed in this browser.");
    } finally {
        submit.disabled = false;
    }
});
screen.picker.addEventListener("change", () => clearFieldError(screen.picker, "account-error"));
byId("signout").addEventListener("click", () => {
    sessionStorage.removeItem(sessionKey);
    state.actor = null;
    state.selected = null;
    screen.ticket.replaceChildren();
    screen.list.replaceChildren();
    screen.workspace.hidden = true;
    screen.signin.hidden = false;
    document.querySelector(".skip")?.setAttribute("href", "#signin-form");
    screen.picker.focus();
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

    for (const [controlName, errorId] of [["reporter", "reporter-error"], ["subject", "subject-error"], ["location", "location-error"], ["message", "message-error"]]) {
        clearFieldError(screen.form.elements[controlName], errorId);
    }

    let firstInvalid = null;
    if (isStaff() && !values.reporter) {
        setFieldError(screen.form.elements.reporter, "reporter-error", "Enter the student's name or reported contact name.");
        firstInvalid ??= screen.form.elements.reporter;
    } else if (isStaff() && values.reporter.length > 80) {
        setFieldError(screen.form.elements.reporter, "reporter-error", "Reporter name must be 80 characters or fewer.");
        firstInvalid ??= screen.form.elements.reporter;
    }
    if (!values.subject) {
        setFieldError(screen.form.elements.subject, "subject-error", "Enter a subject.");
        firstInvalid ??= screen.form.elements.subject;
    } else if (values.subject.length < 3) {
        setFieldError(screen.form.elements.subject, "subject-error", "Subject must be at least 3 characters.");
        firstInvalid ??= screen.form.elements.subject;
    } else if (values.subject.length > 100) {
        setFieldError(screen.form.elements.subject, "subject-error", "Subject must be 100 characters or fewer.");
        firstInvalid ??= screen.form.elements.subject;
    }
    if (values.location.length > 120) {
        setFieldError(screen.form.elements.location, "location-error", "Location must be 120 characters or fewer.");
        firstInvalid ??= screen.form.elements.location;
    }
    if (!values.text) {
        setFieldError(screen.form.elements.message, "message-error", "Describe what happened.");
        firstInvalid ??= screen.form.elements.message;
    } else if (values.text.length < 10) {
        setFieldError(screen.form.elements.message, "message-error", "Description must be at least 10 characters.");
        firstInvalid ??= screen.form.elements.message;
    } else if (values.text.length > 2400) {
        setFieldError(screen.form.elements.message, "message-error", "Description must be 2400 characters or fewer.");
        firstInvalid ??= screen.form.elements.message;
    }

    if (firstInvalid) {
        screen.intakeError.textContent = "Review the highlighted fields before submitting.";
        firstInvalid.focus();
        return;
    }

    screen.submit.disabled = true;
    try {
        state.selected = submitRequest(values, state.actor);
    } catch {
        screen.intakeError.textContent = "The request could not be saved in this browser.";
        screen.submit.disabled = false;
        return;
    }
    screen.intake.close();
    screen.submit.disabled = false;
    resetFilters();
    render();
    announce("Request saved as " + state.selected + ".");
});

for (const [controlName, errorId] of [["reporter", "reporter-error"], ["subject", "subject-error"], ["location", "location-error"], ["message", "message-error"]]) {
    screen.form.elements[controlName]?.addEventListener("input", () => clearFieldError(screen.form.elements[controlName], errorId));
}
screen.query.addEventListener("input", render);
screen.status.addEventListener("change", render);
screen.priority.addEventListener("change", render);
window.addEventListener("storage", event => {
    if (event.key === "campus-helpdesk-workspace-v2") render();
});

const signedIn = accounts.find(account => account.id === sessionStorage.getItem(sessionKey));
if (signedIn) openWorkspace(signedIn);
try {
    state.seed = await readSeed();
    render();
} catch {
    state.seedError = true;
    if (state.actor) announce("Sample requests could not be loaded.");
}
