/**
 * The parts of the API's `Program` shape (docs/api/programs.md) that the admin console reads.
 * The API sends more fields; they are simply not typed here.
 */

export type ProgramCategory =
  | "hackathon"
  | "global-hackathon"
  | "vibe-a-thon"
  | "ideathon"
  | "reimaginathon"
  | "meetup"
  | "workshop"
  | "session"
  | "hiring";

export type ProgramMode = "online" | "offline" | "hybrid";

export type ProgramStatus = "upcoming" | "live" | "ended";

export interface Program {
  /** Database id (absent only in seed content). */
  id?: string;
  slug: string;
  title: string;
  tagline: string;
  categories: ProgramCategory[];
  mode: ProgramMode;
  /** ISO dates (YYYY-MM-DD or full timestamp). */
  startDate: string;
  endDate: string;
  banner: string;
  featured?: boolean;
  /** Participant count; for live platform programs, the baseline carried over from before launch. */
  participants?: number;
  /** Active registrations on this platform. */
  registered?: number;
  prizePool?: string;
}
