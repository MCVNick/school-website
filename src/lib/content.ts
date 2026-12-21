export const SCHOOL_NAME = "Juniper Basin Elementary";
export const SCHOOL_URL = "https://juniperbasin.alpineschools.org/";
export const SCHOOL_EVENTS_URL = "https://juniperbasin.alpineschools.org/events/";
export const DISTRICT_CALENDARS_URL =
  "https://www.alpineschools.org/page/district-calendars/";
export const WORK_EMAIL = "nickmcqueen@alpinedistrict.org";
export const GOOGLE_VOICE_DISPLAY = "+1 (385) 501-7370";
export const GOOGLE_VOICE_TEL = "+13855017370";
export const GITHUB_URL = "https://github.com/MCVNick";
export const LINKEDIN_URL = "https://www.linkedin.com/in/n-mcqueen/";
export const YOUTUBE_CHANNEL_URL =
  "https://www.youtube.com/channel/UCValB9rrklzk4Hgv9MKjiPA";
export const YOUTUBE_VIDEO_EMBED = "https://www.youtube.com/embed/ZBnvl7jlXXc";
export const PDF_HOST = "https://pdf.nicholasmcqueen.com";
export const STATIC_SITES_ORIGIN = "https://static.nicholasmcqueen.com";
export const DEFAULT_CALENDAR_EMBED_URL =
  "https://calendar.google.com/calendar/embed?src=c_8ce54241721f6b2336d336ec874c61f6ffe3c9c57f87c71c48fc94a4dbcb1f73%40group.calendar.google.com&ctz=America%2FDenver";
export const DEFAULT_STATIC_SITES_FEED_URL =
  "https://static.nicholasmcqueen.com/sites.json";

export const RESOURCE_CATEGORIES = [
  { value: "all", label: "All" },
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "parent", label: "Parent" },
  { value: "student-work", label: "Student Work" },
  { value: "student-projects", label: "Student Projects" },
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number]["value"];
