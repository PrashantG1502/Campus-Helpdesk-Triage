import {
    accounts, allRequests, readSeed, saveReview, sendUpdate, submitRequest,
} from "./store.js";
import {
    el, options, pageHead, button, renderDashboard, renderRequestTable,
    renderRequestDetail, emptyState,
} from "./view.js";
import { teams } from "./store.js";
import {
    getProfile, hasSupabaseConfig, signIn, signOut, signUpStudent, requestPasswordReset,
} from "./auth.js";
import {
    listComplaints, saveComplaintReview, sendComplaintUpdate, submitComplaint,
} from "./backend.js";
import { categories } from "./rules.js";

const byId = id => document.getElementById(id);
const screen = {
    signin: byId("signin"), signinForm: byId("signin-form"), picker: byId("account-picker"),
    workspace: byId("workspace"), nav: byId("workspace-nav"), content: byId("app-content"),
    name: byId("account-name"), role: byId("account-role"), avatar: byId("account-avatar"),
    topbarName: byId("topbar-name"), topbarAvatar: byId("topbar-avatar"),
    context: byId("topbar-context"), notice: byId("notification-dot"),
    intake: byId("intake"), intakeForm: byId("intake-form"), intakeTitle: byId("intake-title"),
    submitIntake: byId("submit-intake"), toast: byId("toast"), rail: document.querySelector(".rail"),
    authTitle: byId("auth-title"), authSubmit: byId("auth-submit"), authError: byId("auth-error"),
    nameField: byId("name-field"), enrollmentField: byId("enrollment-field"),
    emailField: byId("email-field"), passwordField: byId("password-field"),
};

const state = {
    actor: null, seed: [], requests: [], seedError: false, route: "dashboard", selected: null,
    backend: hasSupabaseConfig(),
};
const sessionKey = "campus-helpdesk-demo-account";
const notificationKey = "campus-helpdesk-read-notifications";
const profileKey = "campus-helpdesk-profile-settings";

options(screen.picker, Object.fromEntries(accounts.map(account => [account.id, account.label])), "Choose a demo account");
options(byId("category-input"), Object.fromEntries(Object.entries(categories).map(([key, category]) => [key, category.label])), "Choose a category");
if (!state.backend) {
    byId("auth-fields").hidden = true;
    byId("demo-account-field").hidden = false;
    byId("auth-actions").hidden = true;
} else {
    byId("demo-account-field").hidden = true;
}

const isStaff = () => ["Staff", "staff", "admin"].includes(state.actor?.role);

function initials(name) {
    return name.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
}

function toast(message) {
    screen.toast.textContent = message;
    screen.toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { screen.toast.hidden = true; }, 3500);
}

function setFieldError(control, errorId, message) {
    const error = byId(errorId);
    control.setAttribute("aria-invalid", "true");
    if (error) error.textContent = message;
}

function clearFieldError(control, errorId) {
    const error = byId(errorId);
    control.removeAttribute("aria-invalid");
    if (error) error.textContent = "";
}

function currentRequests() {
    const all = state.backend ? state.requests : allRequests(state.seed);
    return isStaff() ? all : all.filter(request => request.studentId === state.actor.id);
}

function navigate(route, id) {
    state.route = route;
    if (id) state.selected = id;
    else if (route !== "detail") state.selected = null;
    screen.rail.classList.remove("open");
    byId("mobile-menu").setAttribute("aria-expanded", "false");
    render();
}

function navIcon(name) {
    const paths = {
        dashboard: '<path d="M3 13h8V3H3v10zm10 8h8V11h-8v10zM3 21h8v-4H3v4zm10-14h8V3h-8v4z"/>',
        requests: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
        create: '<path d="M12 5v14M5 12h14"/>',
        notifications: '<path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
        profile: '<path d="M20 21a8 8 0 00-16 0M12 13a5 5 0 100-10 5 5 0 000 10z"/>',
        incoming: '<path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5"/>',
        team: '<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm7-4h6m-3-3v6"/>',
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths[name] || paths.dashboard;
    return svg;
}

function navItem(label, route, iconName) {
    const button = el("button", undefined, "nav-item");
    button.type = "button";
    button.append(navIcon(iconName), el("span", label));
    if (state.route === route) button.setAttribute("aria-current", "page");
    button.addEventListener("click", () => navigate(route));
    return button;
}

function renderNav() {
    screen.nav.replaceChildren();
    if (isStaff()) {
        screen.nav.append(
            el("p", "Workspace", "nav-section-label"),
            navItem("Dashboard", "dashboard", "dashboard"),
            navItem("Incoming requests", "incoming", "incoming"),
            navItem("Team overview", "teams", "team"),
            el("p", "Account", "nav-section-label"),
            navItem("My profile", "profile", "profile"),
        );
    } else {
        screen.nav.append(
            el("p", "Student portal", "nav-section-label"),
            navItem("Dashboard", "dashboard", "dashboard"),
            navItem("My requests", "requests", "requests"),
            navItem("New request", "create", "create"),
            navItem("Notifications", "notifications", "notifications"),
            el("p", "Account", "nav-section-label"),
            navItem("My profile", "profile", "profile"),
        );
    }
}

function announce(message) {
    if (message) toast(message);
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

function renderNotifications(container) {
    container.append(pageHead("Notifications", "Updates and activity for your requests."));
    const requests = currentRequests();
    const items = [];
    for (const request of requests) {
        for (const update of request.review.updates || []) {
            items.push({
                id: request.id + ":" + update.at,
                requestId: request.id,
                title: "Update on " + request.id,
                text: update.text,
                time: update.at,
            });
        }
    }
    items.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
    const read = readNotificationIds();
    const panel = el("section", undefined, "panel");
    if (!items.length) {
        panel.append(emptyState("You're all caught up", "Request updates will appear here."));
    } else {
        const list = el("div", undefined, "notification-list");
        for (const item of items) {
            const control = el("button", undefined, "notification-item " + (read.includes(item.id) ? "" : "unread"));
            control.type = "button";
            control.addEventListener("click", () => {
                const ids = readNotificationIds();
                if (!ids.includes(item.id)) {
                    ids.push(item.id);
                    localStorage.setItem(notificationKey, JSON.stringify(ids));
                }
                navigate("detail", item.requestId);
                updateNotificationDot();
            });
            control.append(el("span", "R", "activity-icon"), el("span", undefined, "notification-copy"));
            const copy = control.querySelector(".notification-copy");
            copy.append(el("strong", item.title), el("p", item.text));
            const time = el("small", new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(item.time)), "notification-time");
            control.append(time, el("span", "", "notification-mark"));
            list.append(control);
        }
        panel.append(list);
        const markAll = el("div", undefined, "panel-head");
        markAll.append(el("h2", items.length + " notification" + (items.length === 1 ? "" : "s")));
        const mark = el("button", "Mark all as read", "text-button");
        mark.type = "button";
        mark.addEventListener("click", () => {
            localStorage.setItem(notificationKey, JSON.stringify(items.map(item => item.id)));
            render();
            updateNotificationDot();
            toast("Notifications marked as read.");
        });
        markAll.append(mark);
        panel.prepend(markAll);
    }
    container.append(panel);
}

function readNotificationIds() {
    try {
        const value = JSON.parse(localStorage.getItem(notificationKey) || "[]");
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

function updateNotificationDot() {
    const requests = currentRequests();
    const all = [];
    for (const request of requests) {
        for (const update of request.review.updates || []) all.push(request.id + ":" + update.at);
    }
    const read = readNotificationIds();
    screen.notice.hidden = all.every(id => read.includes(id));
}

function renderProfile(container) {
    container.append(pageHead("My profile", isStaff() ? "Account and role information." : "Personal and notification preferences."));
    const layout = el("div", undefined, "profile-layout");
    const card = el("section", undefined, "panel profile-card");
    card.append(el("div", initials(state.actor.name), "avatar blue"), el("h2", state.actor.name),
        el("p", state.actor.role), el("p", isStaff() ? "Helpdesk operations" : "Student account"));
    layout.append(card);

    const panel = el("section", undefined, "panel");
    const form = el("form", undefined, "profile-form");
    form.noValidate = true;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(profileKey) || "{}"); } catch {}
    const name = el("input");
    name.value = saved.name || state.actor.name;
    name.disabled = true;
    const email = el("input");
    email.type = "email";
    email.value = saved.email || (isStaff() ? "meghna.rao@campus.edu" : state.actor.name.toLowerCase().replace(/\s+/g, ".") + "@campus.edu");
    const phone = el("input");
    phone.value = saved.phone || "";
    phone.placeholder = "Optional";
    const notifications = el("input");
    notifications.type = "checkbox";
    notifications.checked = saved.notifications !== false;
    const emailSetting = el("label", "Notification preference");
    emailSetting.append(notifications, el("span", "Show request updates in the notification centre"));
    form.append(labeled("Display name", name), labeled("Campus email", email),
        labeled("Phone number", phone), emailSetting);
    const actions = el("div", undefined, "profile-actions");
    const signOut = el("button", "Sign out", "danger");
    signOut.type = "button";
    signOut.addEventListener("click", signOutHandler);
    const save = el("button", "Save preferences", "primary");
    save.type = "submit";
    actions.append(signOut, save);
    form.append(actions);
    form.addEventListener("submit", event => {
        event.preventDefault();
        email.setAttribute("aria-invalid", String(!email.checkValidity()));
        if (!email.checkValidity()) {
            email.focus();
            toast("Enter a valid campus email.");
            return;
        }
        localStorage.setItem(profileKey, JSON.stringify({
            name: state.actor.name, email: email.value.trim(), phone: phone.value.trim(),
            notifications: notifications.checked,
        }));
        toast("Profile preferences saved locally.");
    });
    panel.append(form);
    layout.append(panel);
    container.append(layout);
}

function labeled(labelText, control) {
    const label = el("label", labelText);
    label.append(control);
    return label;
}

function renderTeams(container) {
    container.append(pageHead("Team overview", "Team workload and assigned request coverage."));
    const requests = currentRequests();
    const grid = el("section", undefined, "team-grid");
    for (const [key, label] of Object.entries(teams)) {
        const teamRequests = requests.filter(request => request.review.team === key);
        const card = el("article", undefined, "team-card");
        card.append(el("h3", label), el("p", "Campus support team"));
        const stats = el("div", undefined, "team-stats");
        const pending = teamRequests.filter(r => r.review.status === "new").length;
        const active = teamRequests.filter(r => ["assigned", "active", "waiting"].includes(r.review.status)).length;
        const resolved = teamRequests.filter(r => r.review.status === "resolved").length;
        for (const [value, text] of [[pending, "Pending"], [active, "Assigned"], [resolved, "Resolved"]]) {
            const stat = el("div", undefined, "team-stat");
            stat.append(el("strong", String(value)), el("span", text));
            stats.append(stat);
        }
        card.append(stats);
        grid.append(card);
    }
    container.append(grid);
}

function renderCreatePage(container) {
    container.append(pageHead("Create new request", "Submit a clear report for campus support."));
    const panel = el("section", undefined, "panel");
    const form = el("form", undefined, "profile-form");
    form.append(el("p", "Use the New request action to open the validated submission form.", "full"));
    const action = el("div", undefined, "profile-actions");
    action.append(button("Open request form", openIntake, "primary"));
    form.append(action);
    panel.append(form);
    container.append(panel);
}

function render() {
    if (!state.actor) return;
    renderNav();
    screen.content.replaceChildren();
    screen.context.textContent = isStaff() ? "Helpdesk workspace" : "Student portal";
    const requests = currentRequests();
    if (state.route === "dashboard") {
        renderDashboard(screen.content, state.backend ? state.requests : allRequests(state.seed), state.actor, isStaff(), navigate, openIntake);
    } else if (state.route === "requests" || state.route === "incoming") {
        const staff = isStaff();
        screen.content.append(pageHead(staff ? "Incoming requests" : "My requests",
            staff ? "Search, filter, and manage the full service desk queue." : "Search and track all of your submitted requests.",
            staff ? null : button("New request", openIntake, "primary")));
        renderRequestTable(screen.content, requests, staff, { open: id => navigate("detail", id) });
    } else if (state.route === "detail") {
        const request = requests.find(item => item.id === state.selected);
        renderRequestDetail(screen.content, request, state.actor, isStaff(), async changes => {
            try {
                if (state.backend) await saveComplaintReview(request.id, changes, state.actor);
                else saveReview(request.id, changes, state.actor);
                if (state.backend) state.requests = await listComplaints();
                toast("Triage saved.");
                render();
            } catch {
                toast("The triage could not be saved.");
            }
        }, async text => {
            try {
                if (state.backend) await sendComplaintUpdate(request.id, text, state.actor);
                else sendUpdate(request.id, text, state.actor);
                if (state.backend) state.requests = await listComplaints();
                toast("Update sent to the student.");
                render();
            } catch {
                toast("The update could not be saved.");
            }
        }, () => navigate(isStaff() ? "incoming" : "requests"));
    } else if (state.route === "notifications") {
        renderNotifications(screen.content);
    } else if (state.route === "profile") {
        renderProfile(screen.content);
    } else if (state.route === "teams") {
        renderTeams(screen.content);
    } else if (state.route === "create") {
        renderCreatePage(screen.content);
    }
    updateNotificationDot();
}

async function openWorkspace(account) {
    state.actor = account;
    state.route = "dashboard";
    state.selected = null;
    screen.signin.hidden = true;
    screen.workspace.hidden = false;
    document.querySelector(".skip").setAttribute("href", "#main");
    const name = account.display_name || account.name;
    screen.name.textContent = name;
    screen.role.textContent = account.role;
    screen.topbarName.textContent = name;
    screen.avatar.textContent = initials(name);
    screen.topbarAvatar.textContent = initials(name);
    screen.avatar.classList.add("blue");
    screen.topbarAvatar.classList.add("blue");
    if (state.backend) {
        try {
            state.requests = await listComplaints();
        } catch (error) {
            announce(error?.message || "Requests could not be loaded.");
        }
    }
    render();
    if (state.seedError) toast("Sample requests could not be loaded.");
}

function openIntake() {
    screen.intakeForm.reset();
    byId("intake-error").textContent = "";
    for (const [name, errorId] of [
        ["reporter", "reporter-error"], ["subject", "subject-error"], ["category", "category-error"],
        ["location", "location-error"], ["message", "message-error"],
    ]) clearFieldError(screen.intakeForm.elements[name], errorId);
    const staff = isStaff();
    byId("reporter-field").hidden = !staff;
    screen.intakeForm.elements.reporter.required = staff;
    screen.intakeTitle.textContent = staff ? "Log a student request" : "New request";
    screen.submitIntake.textContent = staff ? "Add request" : "Submit request";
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
    if (!state.backend) {
        clearFieldError(screen.picker, "account-error");
        const account = accounts.find(item => item.id === screen.picker.value);
        if (!account) {
            setFieldError(screen.picker, "account-error", "Choose a demo account before signing in.");
            screen.picker.focus();
            return;
        }
        try {
            sessionStorage.setItem(sessionKey, account.id);
            await openWorkspace(account);
        } catch {
            setFieldError(screen.picker, "account-error", "Sign-in could not be completed in this browser.");
        }
        return;
    }

    const fields = new FormData(screen.signinForm);
    const value = key => String(fields.get(key) || "").trim();
    try {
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

if (state.backend) {
    byId("auth-register").addEventListener("click", () => setAuthMode(authMode === "register" ? "signin" : "register"));
    byId("auth-reset").addEventListener("click", () => setAuthMode(authMode === "reset" ? "signin" : "reset"));
}

byId("signout").addEventListener("click", async () => {
    if (state.backend) {
        try {
            await signOut();
        } catch (error) {
            announce(error?.message || "Sign-out could not be completed.");
        }
    } else {
        sessionStorage.removeItem(sessionKey);
    }
    state.actor = null;
    state.selected = null;
    state.requests = [];
    screen.content.replaceChildren();
    screen.workspace.hidden = true;
    screen.signin.hidden = false;
    document.querySelector(".skip").setAttribute("href", "#signin-form");
    setAuthMode("signin");
    if (state.backend) screen.signinForm.elements.email.focus();
    else {
        screen.picker.value = "";
        screen.picker.focus();
    }
});

byId("topbar-profile").addEventListener("click", () => navigate("profile"));
byId("notification-button").addEventListener("click", () => navigate("notifications"));
byId("close-intake").addEventListener("click", () => screen.intake.close());
byId("cancel-intake").addEventListener("click", () => screen.intake.close());
byId("mobile-menu").addEventListener("click", event => {
    const open = screen.rail.classList.toggle("open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
});

screen.intakeForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(screen.intakeForm);
    const value = key => String(data.get(key) || "").trim();
    const values = {
        reporter: value("reporter"), subject: value("subject"), category: value("category"),
        location: value("location"), text: value("message"),
    };
    for (const [name, errorId] of [
        ["reporter", "reporter-error"], ["subject", "subject-error"], ["category", "category-error"],
        ["location", "location-error"], ["message", "message-error"],
    ]) clearFieldError(screen.intakeForm.elements[name], errorId);
    let first = null;
    if (isStaff() && !values.reporter) {
        setFieldError(screen.intakeForm.elements.reporter, "reporter-error", "Enter the student or reporter name.");
        first ??= screen.intakeForm.elements.reporter;
    }
    if (!values.subject || values.subject.length < 3) {
        setFieldError(screen.intakeForm.elements.subject, "subject-error", "Enter a subject with at least 3 characters.");
        first ??= screen.intakeForm.elements.subject;
    }
    if (!values.category) {
        setFieldError(screen.intakeForm.elements.category, "category-error", "Choose a category.");
        first ??= screen.intakeForm.elements.category;
    }
    if (!values.text || values.text.length < 10) {
        setFieldError(screen.intakeForm.elements.message, "message-error", "Describe the issue in at least 10 characters.");
        first ??= screen.intakeForm.elements.message;
    }
    if (first) {
        byId("intake-error").textContent = "Review the highlighted fields.";
        first.focus();
        return;
    }

    screen.submitIntake.disabled = true;
    try {
        if (state.backend) {
            state.selected = await submitComplaint(values, state.actor);
            state.requests = await listComplaints();
        } else {
            state.selected = submitRequest(values, state.actor);
        }
        screen.intake.close();
        navigate(isStaff() ? "incoming" : "requests", state.selected);
        toast("Request submitted: " + state.selected);
    } catch (error) {
        byId("intake-error").textContent = error?.message || "The request could not be saved.";
    } finally {
        screen.submitIntake.disabled = false;
    }
});

for (const [name, errorId] of [
    ["reporter", "reporter-error"], ["subject", "subject-error"], ["category", "category-error"],
    ["location", "location-error"], ["message", "message-error"],
]) {
    screen.intakeForm.elements[name]?.addEventListener("input", () => clearFieldError(screen.intakeForm.elements[name], errorId));
    screen.intakeForm.elements[name]?.addEventListener("change", () => clearFieldError(screen.intakeForm.elements[name], errorId));
}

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
} else {
    const account = accounts.find(item => item.id === sessionStorage.getItem(sessionKey));
    if (account) await openWorkspace(account);
}

try {
    state.seed = await readSeed();
    render();
} catch {
    state.seedError = true;
    if (state.actor) toast("Sample requests could not be loaded.");
}
