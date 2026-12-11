import {
    accounts,
    allRequests,
    readSeed,
    saveReview,
    sendUpdate,
    submitRequest,
} from "./store.js";

export class FrontendServiceError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "FrontendServiceError";
        this.code = code;
    }
}

const DEMO_SESSION_KEY = "campus-helpdesk-demo-account";

function normalizeActor(account) {
    if (!account) return null;
    return {
        id: account.id,
        name: account.name,
        role: account.role,
        label: account.label,
    };
}

function toServiceError(error, fallbackCode = "UNKNOWN") {
    if (error instanceof FrontendServiceError) return error;
    const message = error instanceof Error ? error.message : "The operation could not be completed.";
    return new FrontendServiceError(fallbackCode, message);
}

async function getSeedRequests() {
    return readSeed();
}

function findAccount(accountId) {
    return accounts.find(account => account.id === accountId) ?? null;
}

export const demoService = {
    async signIn({ accountId }) {
        const account = findAccount(accountId);
        if (!account) throw new FrontendServiceError("AUTH_INVALID_ACCOUNT", "Choose a valid demo account.");

        try {
            sessionStorage.setItem(DEMO_SESSION_KEY, account.id);
        } catch (error) {
            throw toServiceError(error, "AUTH_SESSION_ERROR");
        }
        return normalizeActor(account);
    },

    async signOut() {
        try {
            sessionStorage.removeItem(DEMO_SESSION_KEY);
        } catch (error) {
            throw toServiceError(error, "AUTH_SESSION_ERROR");
        }
        return null;
    },

    async getCurrentUser() {
        let accountId = null;
        try {
            accountId = sessionStorage.getItem(DEMO_SESSION_KEY);
        } catch (error) {
            throw toServiceError(error, "AUTH_SESSION_ERROR");
        }
        return normalizeActor(findAccount(accountId));
    },

    async restoreSession() {
        return this.getCurrentUser();
    },

    async createRequest({ subject, location, text, reporter }, actor) {
        if (!actor) throw new FrontendServiceError("AUTH_REQUIRED", "Sign in before creating a request.");
        try {
            const id = submitRequest({ reporter, subject, location, text }, actor);
            return { id };
        } catch (error) {
            throw toServiceError(error, "REQUEST_CREATE_FAILED");
        }
    },

    async getRequests(actor) {
        if (!actor) throw new FrontendServiceError("AUTH_REQUIRED", "Sign in to retrieve requests.");

        try {
            const seed = await getSeedRequests();
            const requests = allRequests(seed);
            if (actor.role === "Staff") return requests;
            return requests.filter(request => request.studentId === actor.id);
        } catch (error) {
            throw toServiceError(error, "REQUEST_LOAD_FAILED");
        }
    },

    async getRequestById(requestId, actor) {
        if (!actor) throw new FrontendServiceError("AUTH_REQUIRED", "Sign in to retrieve a request.");
        const requests = await this.getRequests(actor);
        const request = requests.find(item => item.id === requestId);
        if (!request) throw new FrontendServiceError("REQUEST_NOT_FOUND", "The request is unavailable.");
        return request;
    },

    async getIncomingRequests(actor) {
        if (!actor || actor.role !== "Staff") {
            throw new FrontendServiceError("FORBIDDEN", "Only staff can retrieve the incoming request queue.");
        }
        return this.getRequests(actor);
    },

    async updateRequest(requestId, changes, actor) {
        if (!actor) throw new FrontendServiceError("AUTH_REQUIRED", "Sign in before updating a request.");
        try {
            saveReview(requestId, changes, actor);
            return this.getRequestById(requestId, actor);
        } catch (error) {
            throw toServiceError(error, "REQUEST_UPDATE_FAILED");
        }
    },

    async assignRequest(requestId, assignment, actor) {
        if (!assignment?.team || !String(assignment.handoff || "").trim()) {
            throw new FrontendServiceError("ASSIGNMENT_INVALID", "Choose a team and write a handoff.");
        }
        return this.updateRequest(requestId, {
            team: assignment.team,
            handoff: assignment.handoff.trim(),
            status: "assigned",
        }, actor);
    },

    async updateTriage(requestId, changes, actor) {
        return this.updateRequest(requestId, changes, actor);
    },

    async addReply(requestId, text, actor) {
        const reply = typeof text === "string" ? text.trim() : "";
        if (!reply) throw new FrontendServiceError("REPLY_INVALID", "Enter an update before sending.");
        try {
            sendUpdate(requestId, reply, actor);
            return this.getRequestById(requestId, actor);
        } catch (error) {
            throw toServiceError(error, "REPLY_FAILED");
        }
    },

    async getDashboardCounts(actor) {
        const requests = await this.getRequests(actor);
        return {
            open: requests.filter(request => request.review.status !== "resolved").length,
            assigned: requests.filter(request => ["assigned", "active", "waiting"].includes(request.review.status)).length,
            updates: requests.reduce((total, request) => total + (request.review.updates?.length ?? 0), 0),
        };
    },
};

export function normalizeFrontendError(error) {
    const normalized = toServiceError(error);
    return {
        code: normalized.code,
        message: normalized.message,
    };
}
