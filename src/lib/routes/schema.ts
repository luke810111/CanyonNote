import type { Database } from "@/types/database.types";

// Narrow the checked text column, which the schema generator exposes as string.
type CanyonTable = Database["public"]["Tables"]["canyons"];
export type ReviewDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Omit<Database["public"]["Tables"], "canyons"> & {
      canyons: Omit<CanyonTable, "Row" | "Insert" | "Update"> & {
        Row: CanyonTable["Row"] & { review_status: "pending" | "approved" };
        Insert: CanyonTable["Insert"] & { review_status?: "pending" | "approved" };
        Update: CanyonTable["Update"] & { review_status?: "pending" | "approved" };
      };
    };
  };
};
