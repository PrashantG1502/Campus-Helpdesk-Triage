const storageKey = "campus-helpdesk-workspace-v2";

export const accounts = [
    { id: "staff", name: "Meghna Rao", role: "Staff", label: "Meghna Rao · Helpdesk staff" },
    { id: "aman", name: "Aman Verma", role: "Student", label: "Aman Verma · Student" },
    { id: "sara", name: "Sara Khan", role: "Student", label: "Sara Khan · Student" },
];

export const statuses = {
    new: "New", assigned: "Assigned", active: "In progress", waiting: "Waiting on student", resolved: "Resolved",
};

export const teams = {
    network: "Network Services", facilities: "Facilities & Hostel", accounts: "Accounts Office",
    student: "Student Services", labs: "Lab Support", exams: "Exam Cell",
};

export const availablePriorities = { high: "High", medium: "Medium", low: "Low" };

function readLocal() {
    try {
        const value = JSON.parse(localStorage.getItem(storageKey) || "{}");
        return {
            submissions: Array.isArray(value?.submissions) ? value.submissions : [],
            reviews: value?.reviews && typeof value.reviews === "object" ? value.reviews : {},
        };
    } catch {
        return { submissions: [], reviews: {} };
    }
}

function validMessage(entry) {
    return entry && typeof entry.id === "string" && typeof entry.sender === "string" &&
        typeof entry.text === "string" && !Number.isNaN(Date.parse(entry.receivedAt));
}

export async function readSeed() {
    const response = await fetch("./data/messages.json");
    if (!response.ok) throw new Error("Sample data could not be loaded.");
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.some(entry => !validMessage(entry))) {
        throw new Error("Sample data should contain complete messages.");
    }
    return rows.map(entry => ({
        ...entry,
        studentId: accounts.find(account => account.role === "Student" && account.name === entry.sender)?.id ?? "",
        subject: entry.text.split(/\r?\n/, 1)[0].slice(0, 78),
        location: "",
        channel: "Imported message",
    }));
}

function persist(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
}

export function allRequests(seed) {
    const saved = readLocal();
    return [...saved.submissions, ...seed].map(entry => ({
        ...entry,
        review: { category: "", priority: "", team: "", handoff: "", status: "new", updates: [], ...saved.reviews[entry.id] },
    }));
}

export function submitRequest({ reporter, subject, location, text }, actor) {
    const saved = readLocal();
    const id = "REQ-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const staff = actor.role === "Staff";
    const request = {
        id, subject, location, text, category, sender: staff ? reporter : actor.name,
        studentId: staff ? (accounts.find(account => account.role === "Student" &&
            account.name.toLowerCase() === reporter.toLowerCase())?.id ?? "") : actor.id,
        channel: staff ? "Desk intake" : "Student portal",
        receivedAt: new Date().toISOString(),
    };
    persist({ ...saved, submissions: [request, ...saved.submissions] });
    return id;
}

export function saveReview(id, changes, actor) {
    if (actor.role !== "Staff") throw new Error("Only desk staff can update a request.");
    const saved = readLocal();
    const previous = saved.reviews[id] ?? {};
    saved.reviews[id] = { ...previous, ...changes };
    persist(saved);
}

export function sendUpdate(id, text, actor) {
    if (actor.role !== "Staff") throw new Error("Only desk staff can send updates.");
    const saved = readLocal();
    const previous = saved.reviews[id] ?? {};
    const update = { text, author: actor.name, at: new Date().toISOString() };
    saved.reviews[id] = { ...previous, updates: [...(previous.updates ?? []), update] };
    persist(saved);
}
