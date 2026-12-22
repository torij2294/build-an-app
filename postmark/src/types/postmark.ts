export interface TravelPhoto {
  id: string;
  issueId: string;
  checkInId?: string;
  url: string;
  title: string;
  caption: string;
  isFeaturedStamp: boolean;
  takenAt: string; // ISO or formatted display timestamp
  lat?: number;
  lon?: number;
  sortOrder: number;
}

export interface TravelCheckIn {
  id: string;
  issueId: string;
  headline: string;
  spotName?: string;
  lat?: number;
  lon?: number;
  story: string;
  visitedAtLabel: string; // e.g. "OCT 14 · 9:14 PM"
  visitedAtIso: string;
  sortOrder: number;
}

export interface CityIssue {
  audio?: string;
  id: string;
  issueNumber: number;
  cityName: string;
  countryName: string;
  title: string; // e.g. "Kyoto, Japan"
  dateRangeLabel: string; // e.g. "Oct 12 – 16, 2026"
  postmarkDateLabel: string; // e.g. "OCT 26"
  lat: number;
  lon: number;
  featuredPhotoUrl: string;
  checkIns: TravelCheckIn[];
  photos: TravelPhoto[];
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  byline: string;
  provider: "email";
  centerReactiveStamps: boolean;
  labelDensity: "rich" | "minimal";
  cloudSynced: boolean;
}
