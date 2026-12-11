import { categories } from "./rules.js";
import { availablePriorities, statuses, teams } from "./store.js";
import { suggestTriage } from "./ai.js";

export const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});
const shortDateFormat = new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});
export const when = value => dateFormat.format(new Date(value));
const shortWhen = value => shortDateFormat.format(new Date(value));

export function options(select, values, emptyLabel) {
    select.replaceChildren();
    if (emptyLabel) {
        const empty = el("option", emptyLabel);
        empty.value = "";
        select.append(empty);
    }
    for (const [key, label] of Object.entries(values)) {
        const option = el("option", label);
        option.value = key;
        select.append(option);
    }
}

function iconMark(type) {
    const marks = { total: "T", open: "O", progress: "P", resolved: "R", priority: "!", team: "TM", activity: "A" };
    return marks[type] || "CH";
}

function statusPill(status) {
    return el("span", statuses[status] || status, "badge " + status);
}

function priorityPill(priority) {
    return el("span", availablePriorities[priority] || "Not set", "badge priority-" + priority);
}

export function pageHead(title, description, action) {
    const head = el("header", undefined, "page-head");
    const copy = el("div");
    copy.append(el("h1", title), el("p", description));
    head.append(copy);
    if (action) {
        const actions = el("div", undefined, "page-actions");
        actions.append(action);
        head.append(actions);
    }
    return head;
}

function metric(label, value, type, footer) {
    const card = el("article", undefined, "metric");
    const top = el("div", undefined, "metric-top");
    top.append(el("span", label), el("span", iconMark(type), "metric-icon"));
    card.append(top, el("strong", String(value)), el("span", footer, "metric-footer"));
    return card;
}

export function renderDashboard(container, requests, actor, staff, navigate, openIntake) {
    const owned = staff ? requests : requests.filter(request => request.studentId === actor.id);
    const resolved = owned.filter(request => request.review.status === "resolved").length;
    const open = owned.filter(request => request.review.status === "new").length;
    const progress = owned.filter(request => ["assigned", "active", "waiting"].includes(request.review.status)).length;
    const updates = owned.reduce((total, request) => total + (request.review.updates?.length || 0), 0);
    container.append(pageHead(
        staff ? "Good morning, Meghna" : "Good morning, " + actor.name.split(" ")[0],
        staff ? "Here is your helpdesk queue for today." : "Track and manage your campus support requests.",
        staff ? null : button("New request", openIntake, "primary"),
    ));

    const metrics = el("section", undefined, "metrics");
    metrics.append(
        metric("Total requests", owned.length, "total", "All available records"),
        metric(staff ? "Pending" : "Open requests", staff ? owned.filter(r => r.review.status === "new").length : open, "open", "Needs attention"),
        metric(staff ? "In progress" : "In progress", progress, "progress", "Currently being handled"),
        metric("Resolved", resolved, "resolved", "Completed requests"),
    );
    container.append(metrics);

    const grid = el("div", undefined, "dashboard-grid");
    const recentPanel = el("section", undefined, "panel");
    const recentHead = el("header", undefined, "panel-head");
    recentHead.append(el("h2", "Recent requests"));
    const viewAll = el("button", "View all", "text-button");
    viewAll.type = "button";
    viewAll.addEventListener("click", () => navigate(staff ? "incoming" : "requests"));
    recentHead.append(viewAll);
    recentPanel.append(recentHead);
    const recent = [...owned].sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt)).slice(0, 6);
    if (!recent.length) {
        recentPanel.append(emptyState("No requests yet", "Create or receive a request to begin."));
    } else {
        for (const request of recent) recentPanel.append(requestMini(request, staff, () => navigate("detail", request.id)));
    }

    const side = el("aside", undefined, "panel");
    const sideHead = el("header", undefined, "panel-head");
    sideHead.append(el("h2", staff ? "Priority overview" : "Quick actions"));
    side.append(sideHead);
    if (staff) {
        const priority = el("div", undefined, "activity-list");
        priority.replaceChildren();
        for (const key of ["high", "medium", "low"]) {
            const count = owned.filter(r => r.review.priority === key).length;
            const item = el("div", undefined, "activity-item");
            item.append(el("span", key[0].toUpperCase(), "activity-icon"));
            const copy = el("div");
            copy.append(el("strong", (availablePriorities[key] || key) + " priority"),
                el("p", count + " active request" + (count === 1 ? "" : "s")));
            item.append(copy);
            priority.append(item);
        }
        side.append(priority);
    } else {
        const actions = el("div", undefined, "quick-actions");
        const items = [
            ["Create request", "Submit a campus issue", openIntake],
            ["My requests", "View and search", () => navigate("requests")],
            ["Notifications", "Check updates", () => navigate("notifications")],
            ["Profile", "Manage account", () => navigate("profile")],
        ];
        for (const [title, text, action] of items) {
            const control = el("button", undefined, "quick-action");
            control.type = "button";
            control.append(el("strong", title), el("span", text));
            control.addEventListener("click", action);
            actions.append(control);
        }
        side.append(actions);
    }
    grid.append(recentPanel, side);
    container.append(grid);
}

export function button(label, handler, className = "secondary") {
    const control = el("button", label, className);
    control.type = "button";
    control.addEventListener("click", handler);
    return control;
}

function requestMini(request, staff, open) {
    const row = el("button", undefined, "request-mini");
    row.type = "button";
    row.addEventListener("click", open);
    const copy = el("span", undefined, "request-mini-copy");
    copy.append(el("strong", request.subject), el("small", request.id + " · " + (staff ? request.sender : shortWhen(request.receivedAt))));
    row.append(copy, statusPill(request.review.status));
    return row;
}

export function emptyState(title, copy) {
    const node = el("div", undefined, "empty-state");
    node.append(el("span", "—", "empty-icon"), el("strong", title), el("p", copy));
    return node;
}

export function renderRequestTable(container, requests, staff, callbacks) {
    const toolbar = el("section", undefined, "toolbar");
    const search = el("label", "Search");
    const searchInput = el("input");
    searchInput.type = "search";
    searchInput.placeholder = "Reference, subject or student";
    search.append(searchInput);
    const statusSelect = el("select");
    options(statusSelect, statuses, "All statuses");
    toolbar.append(search, labeledControl("Status", statusSelect));
    const categorySelect = el("select");
    const categoryValues = Object.fromEntries(Object.entries(categories).map(([key, item]) => [key, item.label]));
    options(categorySelect, categoryValues, "All categories");
    toolbar.append(labeledControl("Category", categorySelect));
    if (staff) {
        const prioritySelect = el("select");
        options(prioritySelect, availablePriorities, "All priorities");
        toolbar.append(labeledControl("Priority", prioritySelect));
    } else {
        toolbar.append(labeledControl("Sort", sortSelect()));
    }
    container.append(toolbar);

    const panel = el("section", undefined, "panel table-panel");
    const tableWrap = el("div", undefined, "table-scroll");
    const table = el("table", undefined, "request-table");
    table.innerHTML = "<thead><tr><th>Request</th><th>Status</th><th>Category</th><th>" +
        (staff ? "Priority" : "Received") + "</th><th>Reference</th></tr></thead>";
    const body = el("tbody");
    table.append(body);
    tableWrap.append(table);
    panel.append(tableWrap);
    container.append(panel);

    let sort = "newest";
    const render = () => {
        const query = searchInput.value.trim().toLowerCase();
        const visible = requests.filter(request => {
            const searchable = [request.id, request.subject, request.text, request.sender].join(" ").toLowerCase();
            const category = request.review.category || request.category || "";
            return searchable.includes(query)
                && (!statusSelect.value || request.review.status === statusSelect.value)
                && (!categorySelect.value || category === categorySelect.value)
                && (!staff || !toolbar.querySelector("select:nth-of-type(3)")?.value || request.review.priority === toolbar.querySelector("select:nth-of-type(3)").value);
        }).sort((a, b) => {
            if (sort === "oldest") return Date.parse(a.receivedAt) - Date.parse(b.receivedAt);
            if (sort === "subject") return a.subject.localeCompare(b.subject);
            return Date.parse(b.receivedAt) - Date.parse(a.receivedAt);
        });
        body.replaceChildren();
        if (!visible.length) {
            const row = el("tr");
            const cell = el("td", "", "");
            cell.colSpan = 5;
            cell.append(emptyState("No matching requests", "Try changing or clearing your filters."));
            row.append(cell);
            body.append(row);
        }
        for (const request of visible) {
            const row = el("tr");
            row.tabIndex = 0;
            row.addEventListener("click", () => callbacks.open(request.id));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") callbacks.open(request.id);
            });
            const title = el("td");
            const titleCopy = el("span", undefined, "request-title");
            titleCopy.append(el("strong", request.subject), el("small", staff ? request.sender : shortWhen(request.receivedAt)));
            title.append(titleCopy);
            const status = el("td");
            status.append(statusPill(request.review.status));
            const category = el("td");
            const categoryKey = request.review.category || request.category || "other";
            category.append(el("span", categories[categoryKey]?.label || "Other", "table-muted"));
            const fourth = el("td");
            fourth.append(staff ? priorityPill(request.review.priority) : el("span", shortWhen(request.receivedAt), "table-muted"));
            const ref = el("td");
            ref.append(el("span", request.id, "table-muted"));
            row.append(title, status, category, fourth, ref);
            body.append(row);
        }
    };
    searchInput.addEventListener("input", render);
    statusSelect.addEventListener("change", render);
    categorySelect.addEventListener("change", render);
    if (staff) {
        const prioritySelect = toolbar.querySelectorAll("select")[2];
        prioritySelect.addEventListener("change", render);
    } else {
        const sortSelectControl = toolbar.querySelectorAll("select")[2];
        sortSelectControl.addEventListener("change", () => { sort = sortSelectControl.value; render(); });
    }
    render();
}

function labeledControl(labelText, control) {
    const label = el("label", labelText);
    label.append(control);
    return label;
}

function sortSelect() {
    const select = el("select");
    options(select, { newest: "Newest first", oldest: "Oldest first", subject: "Subject A-Z" });
    return select;
}

export function renderRequestDetail(container, request, actor, staff, onSave, onSend, navigateBack) {
    if (!request) {
        container.append(emptyState("Request unavailable", "The selected request could not be found."));
        return;
    }
    const headAction = button("Back", navigateBack, "secondary");
    container.append(pageHead("Request details", request.id, headAction));
    const layout = el("div", undefined, "detail-layout");
    const main = el("article", undefined, "detail-panel");
    const header = el("header", undefined, "detail-header");
    header.append(el("div", undefined, "detail-meta").append ? el("div") : el("div"));
    header.replaceChildren();
    const meta = el("div", undefined, "detail-meta");
    meta.append(statusPill(request.review.status), priorityPill(request.review.priority), el("span", request.id));
    header.append(meta, el("h2", request.subject),
        el("p", request.sender + " · " + when(request.receivedAt), "table-muted"));
    main.append(header);
    const report = el("section", undefined, "detail-section");
    report.append(el("h3", "Original report"));
    if (request.location) report.append(el("p", "Location: " + request.location, "location-line"));
    report.append(el("p", request.text, "report-text"));
    main.append(report);

    const timeline = el("section", undefined, "detail-section");
    timeline.append(el("h3", "Request history"));
    const list = el("div", undefined, "timeline");
    list.append(timelineItem("S", "Request submitted", request.sender + " submitted this request.", request.receivedAt));
    for (const update of request.review.updates || []) {
        list.append(timelineItem("R", "Response from " + update.author, update.text, update.at));
    }
    if (!request.review.updates?.length) list.append(timelineItem("H", "Awaiting updates", "No staff responses have been added yet.", request.receivedAt));
    timeline.append(list);
    main.append(timeline);
    layout.append(main);

    const side = el("aside", undefined, "side-panel");
    if (request.review.team) {
        const assignment = el("section", undefined, "detail-section");
        assignment.append(el("h3", "Assignment"));
        const card = el("div", undefined, "assignment-card");
        card.append(el("strong", teams[request.review.team] || "Unassigned"), el("p", request.review.handoff || "No handoff notes."));
        assignment.append(card);
        side.append(assignment);
    }
    if (staff) {
        side.append(renderTriage(request, onSave));
        side.append(renderReply(request, onSend));
    } else {
        const conversation = el("section", undefined, "detail-section");
        conversation.append(el("h3", "Conversation"));
        if (request.review.updates?.length) {
            for (const update of request.review.updates) conversation.append(el("p", update.text, "report-text"));
        } else {
            conversation.append(el("p", "No staff replies yet.", "table-muted"));
        }
        side.append(conversation);
    }
    layout.append(side);
    container.append(layout);
}

function timelineItem(mark, title, copy, at) {
    const item = el("article", undefined, "timeline-item");
    item.append(el("span", mark, "timeline-dot"));
    const text = el("div", undefined, "timeline-copy");
    text.append(el("strong", title), el("p", copy), el("small", when(at)));
    item.append(text);
    return item;
}

function setError(control, errorId, message) {
    control.setAttribute("aria-invalid", "true");
    const error = control.closest("form")?.querySelector(".error");
    if (error) error.textContent = message;
}
function clearError(control, errorId) {
    control.removeAttribute("aria-invalid");
    const error = control.closest("form")?.querySelector(".error");
    if (error) error.textContent = "";
}

function renderTriage(request, onSave) {
    const section = el("section", undefined, "detail-section");
    section.append(el("h3", "Triage and assignment"));
    const form = el("form", undefined, "triage-form");
    form.noValidate = true;
    const grid = el("div", undefined, "triage-grid");
    const category = el("select");
    options(category, Object.fromEntries(Object.entries(categories).map(([key, item]) => [key, item.label])), "Choose category");
    category.value = request.review.category || "";
    const priority = el("select");
    options(priority, availablePriorities, "Choose priority");
    priority.value = request.review.priority || "";
    const team = el("select");
    options(team, teams, "Unassigned");
    team.value = request.review.team || "";
    const status = el("select");
    options(status, statuses);
    status.value = request.review.status || "new";
    grid.append(labeledControl("Category", category), labeledControl("Priority", priority),
        labeledControl("Team", team), labeledControl("Status", status));
    form.append(grid);
    const handoff = el("textarea");
    handoff.rows = 3;
    handoff.maxLength = 600;
    handoff.value = request.review.handoff || "";
    handoff.placeholder = "Write handoff notes...";
    const handoffLabel = labeledControl("Handoff notes", handoff);
    form.append(handoffLabel);
    const triageError = el("p", "", "error");
    triageError.setAttribute("role", "alert");
    form.append(triageError);
    for (const control of [category, priority, team, status]) {
        control.addEventListener("change", () => { control.removeAttribute("aria-invalid"); triageError.textContent = ""; });
    }
    handoff.addEventListener("input", () => { handoff.removeAttribute("aria-invalid"); triageError.textContent = ""; });

    const assistant = el("div", undefined, "assistant-panel");
    const assistantHead = el("div", undefined, "assistant-panel-head");
    assistantHead.append(el("strong", "Triage assistant"), el("span", "Local draft", "table-muted"));
    const draft = el("div", undefined, "assistant-draft");
    const generate = button("Generate draft", async () => {
        generate.disabled = true;
        draft.replaceChildren();
        draft.append(el("p", "Preparing a local rule-based draft..."));
        try {
            const proposed = await suggestTriage({
                id: request.id, subject: request.subject, location: request.location, text: request.text,
                current: { category: category.value, priority: priority.value, team: team.value },
            });
            if (!proposed) {
                draft.replaceChildren(el("p", "No suggestion is available. Continue with manual triage."));
                return;
            }
            draft.replaceChildren();
            const summary = el("dl");
            const rows = [
                ["Category", categories[proposed.category]?.label || "Other"],
                ["Priority", availablePriorities[proposed.priority] || "Not set"],
                ["Team", teams[proposed.team] || "Unassigned"],
                ["Reason", proposed.reason],
            ];
            for (const [label, value] of rows) summary.append(el("dt", label), el("dd", value));
            const apply = button("Use draft", () => {
                if (proposed.category) category.value = proposed.category;
                if (proposed.priority) priority.value = proposed.priority;
                if (proposed.team) team.value = proposed.team;
                if (proposed.handoff) handoff.value = proposed.handoff.slice(0, 600);
                triageError.textContent = "Draft applied. Review the values before saving.";
            }, "secondary");
            draft.append(summary, apply);
        } catch {
            draft.replaceChildren(el("p", "The draft could not be prepared. Continue with manual triage."));
        } finally {
            generate.disabled = false;
        }
    }, "secondary");
    assistant.append(assistantHead, el("p", "Suggestions use local rules and require staff review."), generate, draft);
    section.append(assistant);
    const submit = button("Save triage", () => {}, "primary");
    submit.type = "submit";
    form.append(submit);
    form.addEventListener("submit", async event => {
        event.preventDefault();
        let first = null;
        if (!category.value) { setError(category, "", "Choose a category."); first ??= category; }
        if (!priority.value) { setError(priority, "", "Choose a priority."); first ??= priority; }
        if (!team.value) { setError(team, "", "Choose a team."); first ??= team; }
        if (status.value === "assigned" && !handoff.value.trim()) { setError(handoff, "", "Write handoff notes."); first ??= handoff; }
        if (first) { first.focus(); return; }
        submit.disabled = true;
        try { await onSave({ category: category.value, priority: priority.value, team: team.value, status: status.value, handoff: handoff.value.trim() }); }
        finally { submit.disabled = false; }
    });
    section.append(form);
    return section;
}

function renderReply(request, onSend) {
    const section = el("section", undefined, "detail-section");
    section.append(el("h3", "Reply to student"));
    const form = el("form", undefined, "reply-form");
    form.noValidate = true;
    const reply = el("textarea");
    reply.rows = 4;
    reply.maxLength = 1200;
    reply.placeholder = "Tell the student what happens next.";
    form.append(labeledControl("Update", reply));
    const send = button("Send update", () => {}, "primary");
    send.type = "submit";
    form.append(send);
    const replyError = el("p", "", "error");
    replyError.setAttribute("role", "alert");
    form.append(replyError);
    reply.addEventListener("input", () => { reply.removeAttribute("aria-invalid"); replyError.textContent = ""; });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const text = reply.value.trim();
        if (!text) { setError(reply, "", "Enter an update."); reply.focus(); return; }
        send.disabled = true;
        try {
            await onSend(text);
            reply.value = "";
        } finally { send.disabled = false; }
    });
    section.append(form);
    return section;
}
