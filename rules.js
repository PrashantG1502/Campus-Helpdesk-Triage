export const categories = {
    network: { label: "Network", words: ["wifi", "wi-fi", "internet", "ethernet", "router"] },
    residence: { label: "Hostel & Mess", words: ["hostel", "mess", "warden", "laundry", "lift"] },
    accounts: { label: "Accounts", words: ["fee", "fees", "accounts", "scholarship", "instalment"] },
    student: { label: "Student Office", words: ["id card", "student office", "bus pass", "bonafide"] },
    lab: { label: "Labs", words: ["lab", "practical", "workstation"] },
    exams: { label: "Exams", words: ["exam", "hall ticket", "timetable", "roll number"] },
    other: { label: "Other", words: [] },
};

export const priorities = {
    high: "High",
    medium: "Medium",
    low: "Low",
};

function firstLine(text) {
    return text.split(/\r?\n/, 1)[0];
}

function keywordHits(line, words) {
    return words.reduce((count, word) => {
        const token = new RegExp(`\\b${word}\\b`);
        return count + Number(token.test(line));
    }, 0);
}

export function categoryFor(text) {
    if (typeof text !== "string") return "other";
    const line = firstLine(text.trim().toLowerCase());
    if (!line) return "other";
    let best = "other";
    let points = 0;
    for (const [key, category] of Object.entries(categories)) {
        const score = keywordHits(line, category.words);
        if (score > points) {
            best = key;
            points = score;
        }
    }
    return best;
}

export function priorityFor(text) {
    if (typeof text !== "string") return "low";
    const note = text.trim().toLowerCase();
    if (!note) return "low";

    if (/\b(?:don't think\b[^.!?]*\burgent\b|not\s+(?:really\s+)?urgent\b|no\s+(?:really\s+)?urgent\b)/.test(note)) return "low";

    const urgentMatches = note.matchAll(/\burgent\b/g);
    for (const match of urgentMatches) {
        const preceding = note.slice(Math.max(0, match.index - 20), match.index).trim();
        if (!/\b(?:not|no|neither|non)\b\s*$/.test(preceding)) return "high";
    }
    if (/\b(?:stopped|can't open|doesn't open|wrong room)\b/.test(note)) return "medium";

    return "low";
}
