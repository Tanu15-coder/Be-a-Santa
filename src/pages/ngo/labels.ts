import type { Entry, NgoType } from "../../types/models";

export const NGO_TYPES: Record<NgoType, string> = {
  Orphanage: "Orphanage",
  OldAgeHome: "Old-age home",
  Shelter: "Homeless shelter",
  General: "General NGO",
};

export const AGE_GROUPS = ["0 to 4", "5 to 8", "9 to 12", "13 to 17", "18 to 59", "60 and over"];

export const taskDue = (entry: Entry) => (entry.status === "Funded" ? entry.orderBy : entry.proofDue);
