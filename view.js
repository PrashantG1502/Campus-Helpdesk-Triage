import { categories } from "./rules.js";
import { availablePriorities, statuses, teams } from "./store.js";
import { suggestTriage } from "./ai.js";

export function el(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
}

export function options(select, values, emptyLabel) {
    select.replaceChildren();
    for (const [key, label] of Object.entries(emptyLabel ? { "": emptyLabel, ...values } : values)) {
        const option = el("option", label);
        option.value = key;
        select.append(option);
    }
}

const categoryNames = Object.fromEntries(Object.entries(categories).map(([key, item]) => [key, item.label]));
const dateFormat = new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});
const when = value => dateFormat.format(new Date(value));

function action(label, click, className) {
    const button = el("button", label, className);
    button.type = "button";
    button.addEventListener("click", click);
    return button;
}

function statusPill(status) {
    return el("span", statuses[status], "pill pill-" + status);
}

export function renderList(container, requests, selected, staff, choose) {
    container.replaceChildren();
    if (!requests.length) {
        container.append(el("p", "No requests match this view.", "empty"));
        return;
    }
    for (const request of requests) {
        const row = action(undefined, () => choose(request.id), "request-row");
        row.dataset.id = request.id;
        row.setAttribute("aria-current", String(request.id === selected));
        const meta = el("span", request.id + " · " + (staff ? request.sender : when(request.receivedAt)), "row-meta");
        const title = el("strong", request.subject);
        const badges = el("span", undefined, "badges");
        badges.append(statusPill(request.review.status));
        if (staff && request.review.priority) {
            badges.append(el("span", availablePriorities[request.review.priority], "priority priority-" + request.review.priority));
        }
        row.append(meta, title, badges);
        container.append(row);
    }
}

function labeled(labelText, control) {
    const label = el("label", labelText);
    label.append(control);
    return label;
}

function setControlError(control, errorId, message) {
    const error = control.form?.querySelector("#" + CSS.escape(errorId));
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", errorId);
    if (error) error.textContent = message;
}

function clearControlError(control, errorId) {
    const error = control.form?.querySelector("#" + CSS.escape(errorId));
    control.removeAttribute("aria-invalid");
    if (error) error.textContent = "";
}

function fieldError(errorId) {
    const error = el("p", "", "field-error");
    error.id = errorId;
    error.setAttribute("role", "alert");
    return error;
}

function labeledField(labelText, control, errorId) {
    const label = labeled(labelText, control);
    label.append(fieldError(errorId));
    return label;
}

function selector(name, values, current, emptyLabel) {
    const select = el("select");
    select.name = name;
    select.id = "triage-" + name;
    options(select, values, emptyLabel);
    select.value = current;
    return select;
}

function submitButton(label) {
    const button = el("button", label, "primary");
    button.type = "submit";
    return button;
}

function assistant(request, reviewForm, replyBox) {
    const panel = el("section", undefined, "assistant");
    const header = el("div", undefined, "assistant-head");
    header.append(el("h3", "Triage assistant"), el("span", "Trial build", "assistant-label"));
    const hint = el("p", "Preview a suggested category, priority, and handoff. Staff still decide what goes to the assigned team.");
    const result = el("p", "", "assistant-result");
    result.setAttribute("role", "status");
    const draftArea = el("div", undefined, "draft-area");
    const generate = action("Generate AI draft", async () => {
        generate.disabled = true;
        result.textContent = "Preparing a draft…";
        draftArea.replaceChildren();
        try {
            const { id, subject, location, text, review } = request;
            const proposed = await suggestTriage({
                id, subject, location, text,
                current: { category: review.category, priority: review.priority, team: review.team },
            });
            if (!proposed) {
                result.textContent = "The assistant isn’t connected yet. Continue with manual triage.";
                return;
            }
            result.textContent = "Review the recommendation before using it.";
            const summary = el("dl", undefined, "recommendation");
            for (const [label, item] of [
                ["Category", categoryNames[proposed.category]],
                ["Priority", availablePriorities[proposed.priority]],
                ["Team", teams[proposed.team]],
                ["Reason", proposed.reason],
                ["Handoff", proposed.handoff],
                ["Proposed reply", proposed.reply],
            ]) {
                if (typeof item === "string" && item) summary.append(el("dt", label), el("dd", item));
            }
            const apply = action("Use draft in review", () => {
                const fields = reviewForm.elements;
                if (Object.hasOwn(categoryNames, proposed.category)) fields.category.value = proposed.category;
                if (Object.hasOwn(availablePriorities, proposed.priority)) fields.priority.value = proposed.priority;
                if (Object.hasOwn(teams, proposed.team)) fields.team.value = proposed.team;
                if (typeof proposed.handoff === "string") fields.handoff.value = proposed.handoff.slice(0, fields.handoff.maxLength);
                if (typeof proposed.reply === "string") replyBox.value = proposed.reply.slice(0, replyBox.maxLength);
                result.textContent = "Copied to editable fields. Review and save the triage or send the reply when ready.";
                fields.category.focus();
            });
            draftArea.append(summary, apply);
        } catch {
            result.textContent = "The assistant couldn’t prepare a draft. Continue with manual triage.";
        } finally {
            generate.disabled = false;
        }
    }, "assistant-button");
    panel.append(header, hint, generate, result, draftArea);
    return panel;
}

function manualReview(request, onSave) {
    const { review } = request;
    const form = el("form", undefined, "review-form");
    form.setAttribute("aria-label", "Manual triage");
    form.noValidate = true;

    const category = selector("category", categoryNames, review.category, "Choose category");
    const priority = selector("priority", availablePriorities, review.priority, "Choose priority");
    const team = selector("team", teams, review.team, "Unassigned");
    const status = selector("status", statuses, review.status);
    for (const control of [category, priority, team, status]) control.required = true;

    const grid = el("div", undefined, "review-fields");
    grid.append(
        labeledField("Category", category, "triage-category-error"),
        labeledField("Priority", priority, "triage-priority-error"),
        labeledField("Assign to team", team, "triage-team-error"),
        labeledField("Status", status, "triage-status-error"),
    );

    const handoff = el("textarea");
    handoff.id = "triage-handoff";
    handoff.name = "handoff";
    handoff.value = review.handoff;
    handoff.maxLength = 600;
    handoff.rows = 2;
    handoff.placeholder = "Tell the receiving team what to check or do.";
    handoff.setAttribute("aria-describedby", "triage-handoff-error");

    const handoffLabel = labeled("Team handoff", handoff);
    handoffLabel.append(fieldError("triage-handoff-error"));
    form.append(el("h3", "Manual triage"), grid, handoffLabel, submitButton("Save triage"));

    const clearOnChange = [
        [category, "triage-category-error"],
        [priority, "triage-priority-error"],
        [team, "triage-team-error"],
        [status, "triage-status-error"],
        [handoff, "triage-handoff-error"],
    ];
    for (const [control, errorId] of clearOnChange) {
        control.addEventListener(control.tagName === "SELECT" ? "change" : "input", () => clearControlError(control, errorId));
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form));
        let firstInvalid = null;

        clearControlError(category, "triage-category-error");
        clearControlError(priority, "triage-priority-error");
        clearControlError(team, "triage-team-error");
        clearControlError(status, "triage-status-error");
        clearControlError(handoff, "triage-handoff-error");

        if (!Object.hasOwn(categoryNames, values.category)) {
            setControlError(category, "triage-category-error", "Choose a category.");
            firstInvalid ??= category;
        }
        if (!Object.hasOwn(availablePriorities, values.priority)) {
            setControlError(priority, "triage-priority-error", "Choose a priority.");
            firstInvalid ??= priority;
        }
        if (!Object.hasOwn(teams, values.team)) {
            setControlError(team, "triage-team-error", "Choose an assigned team.");
            firstInvalid ??= team;
        }
        if (!Object.hasOwn(statuses, values.status)) {
            setControlError(status, "triage-status-error", "Choose a status.");
            firstInvalid ??= status;
        }

        const handoffText = String(values.handoff || "").trim();
        if (values.status === "assigned" && !handoffText) {
            setControlError(handoff, "triage-handoff-error", "Write a handoff before assigning this request.");
            firstInvalid ??= handoff;
        } else if (handoffText.length > 600) {
            setControlError(handoff, "triage-handoff-error", "Handoff must be 600 characters or fewer.");
            firstInvalid ??= handoff;
        }

        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }

        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            await onSave(values);
        } finally {
            button.disabled = false;
        }
    });
    return form;
}

function updateComposer(onSend) {
    const form = el("form", undefined, "reply-form");
    form.noValidate = true;
    const reply = el("textarea");
    reply.id = "reply-text";
    reply.name = "reply";
    reply.minLength = 1;
    reply.maxLength = 1200;
    reply.rows = 3;
    reply.required = true;
    reply.placeholder = "Tell the student what happens next.";
    reply.setAttribute("aria-describedby", "reply-error");
    form.append(labeled("Reply to student", reply), fieldError("reply-error"), submitButton("Send update"));

    reply.addEventListener("input", () => clearControlError(reply, "reply-error"));
    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearControlError(reply, "reply-error");
        const text = reply.value.trim();
        if (!text) {
            setControlError(reply, "reply-error", "Enter an update before sending.");
            reply.focus();
            return;
        }
        if (text.length > 1200) {
            setControlError(reply, "reply-error", "Update must be 1200 characters or fewer.");
            reply.focus();
            return;
        }

        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        try {
            await onSend(text);
            reply.value = "";
        } finally {
            button.disabled = false;
        }
    });
    return { form, reply };
}

function history(updates) {
    const section = el("section", undefined, "thread");
    section.append(el("h3", "Updates"));
    if (!updates.length) {
        section.append(el("p", "No updates have been sent.", "muted"));
    }
    for (const update of updates) {
        const article = el("article", undefined, "update");
        article.append(el("p", update.author + " · " + when(update.at), "row-meta"), el("p", update.text, "original"));
        section.append(article);
    }
    return section;
}

export function renderTicket(container, request, staff, onSave, onSend) {
    container.replaceChildren();
    if (!request) {
        container.append(el("p", "Select a request to see its details.", "empty"));
        return;
    }
    const cap = el("header", undefined, "ticket-head");
    const metadata = el("div", undefined, "ticket-meta");
    metadata.append(el("span", request.id), statusPill(request.review.status));
    cap.append(metadata, el("h2", request.subject),
        el("p", request.sender + " · " + request.channel + " · " + when(request.receivedAt), "muted"));
    const original = el("section", undefined, "request-body");
    original.append(el("h3", "Original report"));
    if (request.location) original.append(el("p", request.location, "location"));
    original.append(el("p", request.text, "original"));
    container.append(cap, original);
    if (staff && request.review.team && request.review.handoff) {
        const assignment = el("section", undefined, "request-body");
        assignment.append(el("h3", "Assigned work"), el("p", teams[request.review.team], "location"),
            el("p", request.review.handoff, "original"));
        container.append(assignment);
    }
    if (staff) {
        const review = manualReview(request, onSave);
        const composer = updateComposer(onSend);
        container.append(assistant(request, review, composer.reply), review, composer.form);
    } else if (request.review.team) {
        container.append(el("p", "Assigned to " + teams[request.review.team], "owner"));
    }
    container.append(history(request.review.updates));
}
