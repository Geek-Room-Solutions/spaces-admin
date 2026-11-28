import type { Program, ProgramCategory, ProgramStatus } from "@/types/program";

import { toDate, toEndDate } from "./dates";

export const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  hackathon: "Hackathon",
  "global-hackathon": "Global Hackathon",
  "vibe-a-thon": "Vibe-a-thon",
  ideathon: "Ideathon",
  reimaginathon: "Reimaginathon",
  meetup: "Meetup",
  workshop: "Workshop",
  session: "Session",
  hiring: "Hiring Hackathon",
};

export function getProgramStatus(program: Program, now = new Date()): ProgramStatus {
  if (now < toDate(program.startDate)) return "upcoming";
  if (now <= toEndDate(program.endDate)) return "live";
  return "ended";
}
