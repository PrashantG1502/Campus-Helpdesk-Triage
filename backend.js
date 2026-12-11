import { getSupabaseClient } from "./auth.js";

const allowedCategories = new Set(["network", "residence", "accounts", "student", "lab", "exams", "other"]);
const allowedPriorities = new Set(["high", "medium", "low"]);
const allowedStatuses = new Set(["new", "assigned", "active", "waiting", "resolved"]);

function clean(value, max) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.slice(0, max);
}

export async function listComplaints() {
  const supabase = await getSupabaseClient();
  const { data, error } = await supabase
    .from("complaints")
    .select("id, reference, student_id, subject, location, description, category, priority, status, department_id, assigned_staff_id, handoff, ai_suggestion, ai_review_required, created_at, complaint_updates(id, body, created_at, author_id, profiles(display_name))")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(row => ({
    id: row.reference,
    sender: "Student",
    receivedAt: row.created_at,
    subject: row.subject,
    location: row.location || "",
    text: row.description,
    studentId: row.student_id,
    channel: "Student portal",
    review: {
      category: row.category,
      priority: row.priority,
      team: "",
      handoff: row.handoff || "",
      status: row.status,
      updates: (row.complaint_updates || []).map(update => ({
        text: update.body,
        author: update.profiles?.display_name || "Campus Helpdesk",
        at: update.created_at,
      })),
    },
  }));
}

export async function submitComplaint({ subject, location, text, category }, profile) {
  const cleanSubject = clean(subject, 100);
  const cleanLocation = clean(location, 120);
  const cleanText = clean(text, 2400);
  const cleanCategory = clean(category, 20);
  if (cleanSubject.length < 3 || cleanText.length < 3) throw new Error("Enter a subject and complete report.");
  if (profile.role !== "student") throw new Error("Only students can submit student complaints.");
  if (!allowedCategories.has(cleanCategory)) throw new Error("Choose a valid request category.");

  const supabase = await getSupabaseClient();
  const { data, error } = await supabase
    .from("complaints")
    .insert({
      student_id: profile.id,
      subject: cleanSubject,
      location: cleanLocation,
      description: cleanText,
      category: cleanCategory,
    })
    .select("reference")
    .single();
  if (error) throw error;
  return data.reference;
}

export async function saveComplaintReview(reference, changes, profile) {
  if (!["staff", "admin"].includes(profile.role)) throw new Error("Only staff or admins can update complaints.");
  const category = clean(changes.category, 20);
  const priority = clean(changes.priority, 10);
  const status = clean(changes.status, 20);
  const handoff = clean(changes.handoff, 600);
  if (!allowedCategories.has(category) || !allowedPriorities.has(priority) || !allowedStatuses.has(status)) {
    throw new Error("Invalid triage values.");
  }
  if (status === "assigned" && !handoff) throw new Error("Assigned complaints require a handoff.");

  const teamNames = {
    network: "Network Services",
    facilities: "Facilities & Hostel",
    residence: "Facilities & Hostel",
    accounts: "Accounts Office",
    student: "Student Services",
    lab: "Lab Support",
    labs: "Lab Support",
    exams: "Exam Cell",
  };
  const supabase = await getSupabaseClient();
  let departmentId = null;
  if (teamNames[changes.team]) {
    const { data: department } = await supabase
      .from("departments")
      .select("id")
      .eq("name", teamNames[changes.team])
      .maybeSingle();
    departmentId = department?.id || null;
  }

  const { data: complaint, error: findError } = await supabase
    .from("complaints")
    .select("id")
    .eq("reference", reference)
    .single();
  if (findError) throw findError;

  const { error } = await supabase
    .from("complaints")
    .update({ category, priority, status, handoff, department_id: departmentId, ai_review_required: false })
    .eq("id", complaint.id);
  if (error) throw error;
}

export async function sendComplaintUpdate(reference, text, profile) {
  if (!["staff", "admin"].includes(profile.role)) throw new Error("Only staff or admins can send updates.");
  const body = clean(text, 1200);
  if (!body) throw new Error("Enter an update.");

  const supabase = await getSupabaseClient();
  const { data: complaint, error: findError } = await supabase
    .from("complaints")
    .select("id")
    .eq("reference", reference)
    .single();
  if (findError) throw findError;

  const { error } = await supabase
    .from("complaint_updates")
    .insert({ complaint_id: complaint.id, author_id: profile.id, body });
  if (error) throw error;
}
