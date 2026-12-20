import type { BeneficiaryGroup, Entry, NgoType } from "../../types/models";

export const NGO_TYPES: Record<NgoType, string> = {
  Orphanage: "Orphanage",
  OldAgeHome: "Old-age home",
  SpeciallyAbled: "Home for specially-abled people",
  Shelter: "Homeless shelter",
  General: "General NGO",
};

export const BENEFICIARY_GROUP_LABEL: Record<BeneficiaryGroup, string> = {
  Children: "Children",
  Elderly: "Elderly people",
  SpeciallyAbled: "Specially-abled people",
  Homeless: "Homeless people",
  Other: "Others in need",
};

export const AGE_GROUPS = ["0 to 4", "5 to 8", "9 to 12", "13 to 17", "18 to 59", "60 and over"];

export const taskDue = (entry: Entry) => (entry.status === "Funded" ? entry.orderBy : entry.proofDue);
