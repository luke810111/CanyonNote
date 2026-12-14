export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      canyon_waypoints: {
        Row: {
          canyon_id: string
          created_at: string
          created_by: string | null
          description: string | null
          elevation: number | null
          id: string
          lat: number
          lng: number
          name: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          canyon_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          elevation?: number | null
          id?: string
          lat: number
          lng: number
          name?: string | null
          type: string
        }
        Update: {
          canyon_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          elevation?: number | null
          id?: string
          lat?: number
          lng?: number
          name?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "canyon_waypoints_canyon_id_fkey"
            columns: ["canyon_id"]
            isOneToOne: false
            referencedRelation: "canyons"
            referencedColumns: ["id"]
          },
        ]
      }
      canyons: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          entry_lat: number | null
          entry_lng: number | null
          exit_lat: number | null
          exit_lng: number | null
          id: string
          name: string
          parking_lat: number | null
          parking_lng: number | null
          region: string
          review_status: string
          river_system: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          id?: string
          name: string
          parking_lat?: number | null
          parking_lng?: number | null
          region: string
          review_status?: string
          river_system?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          id?: string
          name?: string
          parking_lat?: number | null
          parking_lng?: number | null
          region?: string
          review_status?: string
          river_system?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      media: {
        Row: {
          caption: string | null
          created_at: string
          external_url: string | null
          file_path: string | null
          file_type: string | null
          id: string
          lat: number | null
          lng: number | null
          media_type: string
          published: boolean
          taken_at: string | null
          trip_report_id: string
          waypoint_id: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          external_url?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          media_type?: string
          published?: boolean
          taken_at?: string | null
          trip_report_id: string
          waypoint_id?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          external_url?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          media_type?: string
          published?: boolean
          taken_at?: string | null
          trip_report_id?: string
          waypoint_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_trip_report_id_fkey"
            columns: ["trip_report_id"]
            isOneToOne: false
            referencedRelation: "trip_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_waypoint_id_fkey"
            columns: ["waypoint_id"]
            isOneToOne: false
            referencedRelation: "canyon_waypoints"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      route_administrators: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      trip_annotations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          lat: number
          lng: number
          trip_report_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          lat: number
          lng: number
          trip_report_id: string
          type: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          lat?: number
          lng?: number
          trip_report_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_annotations_trip_report_id_fkey"
            columns: ["trip_report_id"]
            isOneToOne: false
            referencedRelation: "trip_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_reports: {
        Row: {
          a_rating: number | null
          activity_type: string | null
          approach_time_min: number | null
          canyon_id: string
          created_at: string
          created_by: string | null
          distance_km: number | null
          duration_min: number | null
          elevation_gain: number | null
          elevation_loss: number | null
          entry_lat: number | null
          entry_lng: number | null
          exit_lat: number | null
          exit_lng: number | null
          gpx_data: string | null
          id: string
          like_count: number
          longest_rappel_m: number | null
          max_elevation: number | null
          min_elevation: number | null
          notes: string | null
          parking_lat: number | null
          parking_lng: number | null
          raps_count: number | null
          rating: number | null
          return_time_min: number | null
          shuttle_info: string | null
          simplified_track: Json | null
          t_rating: string | null
          total_drop_m: number | null
          tour_time_min: number | null
          trip_date: string
          v_rating: number | null
          water_level: string | null
        }
        ComputedFields: never
        Insert: {
          a_rating?: number | null
          activity_type?: string | null
          approach_time_min?: number | null
          canyon_id: string
          created_at?: string
          created_by?: string | null
          distance_km?: number | null
          duration_min?: number | null
          elevation_gain?: number | null
          elevation_loss?: number | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          gpx_data?: string | null
          id?: string
          like_count?: number
          longest_rappel_m?: number | null
          max_elevation?: number | null
          min_elevation?: number | null
          notes?: string | null
          parking_lat?: number | null
          parking_lng?: number | null
          raps_count?: number | null
          rating?: number | null
          return_time_min?: number | null
          shuttle_info?: string | null
          simplified_track?: Json | null
          t_rating?: string | null
          total_drop_m?: number | null
          tour_time_min?: number | null
          trip_date: string
          v_rating?: number | null
          water_level?: string | null
        }
        Update: {
          a_rating?: number | null
          activity_type?: string | null
          approach_time_min?: number | null
          canyon_id?: string
          created_at?: string
          created_by?: string | null
          distance_km?: number | null
          duration_min?: number | null
          elevation_gain?: number | null
          elevation_loss?: number | null
          entry_lat?: number | null
          entry_lng?: number | null
          exit_lat?: number | null
          exit_lng?: number | null
          gpx_data?: string | null
          id?: string
          like_count?: number
          longest_rappel_m?: number | null
          max_elevation?: number | null
          min_elevation?: number | null
          notes?: string | null
          parking_lat?: number | null
          parking_lng?: number | null
          raps_count?: number | null
          rating?: number | null
          return_time_min?: number | null
          shuttle_info?: string | null
          simplified_track?: Json | null
          t_rating?: string | null
          total_drop_m?: number | null
          tour_time_min?: number | null
          trip_date?: string
          v_rating?: number | null
          water_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_reports_canyon_id_fkey"
            columns: ["canyon_id"]
            isOneToOne: false
            referencedRelation: "canyons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_read_canyon: { Args: { route_id: string }; Returns: boolean }
      can_read_trip: { Args: { report_id: string }; Returns: boolean }
      is_route_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      merge_pending_route: {
        Args: { source_id: string; target_id: string }
        Returns: undefined
      }
      review_route: {
        Args: { official_name: string; route_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
