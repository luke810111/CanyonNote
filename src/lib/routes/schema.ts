import type { Database } from "@/types/database.types";

// Migration overlay; keep the generated baseline untouched until schema generation.
type CanyonTable = Database["public"]["Tables"]["canyons"];
type TripTable = Database["public"]["Tables"]["trip_reports"];
export type ReviewDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Omit<Database["public"]["Tables"], "canyons" | "trip_reports"> & {
      trip_reports: Omit<TripTable, "Row" | "Insert" | "Update"> & {
        Row: TripTable["Row"] & { activity_type: string | null };
        Insert: TripTable["Insert"] & { activity_type?: string | null };
        Update: TripTable["Update"] & { activity_type?: string | null };
      };
      canyons: Omit<CanyonTable, "Row" | "Insert" | "Update"> & {
        Row: CanyonTable["Row"] & { review_status: "pending" | "approved" };
        Insert: CanyonTable["Insert"] & { review_status?: "pending" | "approved" };
        Update: CanyonTable["Update"] & { review_status?: "pending" | "approved" };
      };
    };
    Functions: Database["public"]["Functions"] & {
      is_route_admin: { Args: Record<string, never>; Returns: boolean };
      review_route: { Args: { route_id: string; official_name: string }; Returns: undefined };
      merge_pending_route: { Args: { source_id: string; target_id: string }; Returns: undefined };
    };
  };
};
