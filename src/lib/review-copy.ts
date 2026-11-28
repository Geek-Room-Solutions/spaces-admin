/** Audience options a host picks when submitting an event (pure: safe to import anywhere). */
export type Audience = "students" | "professionals" | "founders" | "everyone";

export const AUDIENCE_LABEL: Record<Audience, string> = {
  students: "Students",
  professionals: "Professionals",
  founders: "Founders",
  everyone: "Everyone",
};
