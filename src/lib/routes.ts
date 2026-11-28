/** Organizer console URLs (on the builder site) are id-based: /organizer/{orgId}/events/{hackathonId}/… */
export function consolePath(orgId: string, hackathonId: string, sub = "") {
  return `/organizer/${orgId}/events/${hackathonId}${sub ? `/${sub}` : ""}`;
}
