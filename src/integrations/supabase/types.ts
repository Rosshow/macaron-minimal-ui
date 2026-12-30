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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      project_node_changes: {
        Row: {
          changed_by: string
          created_at: string
          id: string
          new_text: string
          node_id: string
          node_title: string
          old_text: string
          project_code: string
          root_title: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string
          created_at?: string
          id?: string
          new_text?: string
          node_id: string
          node_title?: string
          old_text?: string
          project_code: string
          root_title?: string
        }
        Update: {
          changed_by?: string
          created_at?: string
          id?: string
          new_text?: string
          node_id?: string
          node_title?: string
          old_text?: string
          project_code?: string
          root_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_node_changes_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "project_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      project_node_marks: {
        Row: {
          created_at: string
          created_by: string
          id: string
          node_id: string
          project_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          node_id: string
          project_code: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          node_id?: string
          project_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_node_marks_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: true
            referencedRelation: "project_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      project_nodes: {
        Row: {
          content_type: string
          created_at: string
          id: string
          parent_id: string | null
          project_code: string
          sort_order: number
          title: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          content_type?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_code: string
          sort_order?: number
          title: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          content_type?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          project_code?: string
          sort_order?: number
          title?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "project_nodes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "project_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          email: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          role?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      usp_version_branches: {
        Row: {
          created_at: string
          id: string
          name: string
          project_code: string
          project_name: string
          ticket_ids: string[]
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          project_code: string
          project_name: string
          ticket_ids?: string[]
          version: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          project_code?: string
          project_name?: string
          ticket_ids?: string[]
          version?: string
        }
        Relationships: []
      }
      usp_version_members: {
        Row: {
          created_at: string
          id: string
          module: string
          name: string
          role: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          module?: string
          name: string
          role: string
          version: string
        }
        Update: {
          created_at?: string
          id?: string
          module?: string
          name?: string
          role?: string
          version?: string
        }
        Relationships: []
      }
      usp_version_notes: {
        Row: {
          author: string
          author_id: string | null
          content: string
          created_at: string
          id: string
          module: string
          version: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          module?: string
          version: string
        }
        Update: {
          author?: string
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          module?: string
          version?: string
        }
        Relationships: []
      }
      usp_version_release: {
        Row: {
          content: string
          id: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          id?: string
          updated_at?: string
          version: string
        }
        Update: {
          content?: string
          id?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_verified_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_team_admin: { Args: { _user_id: string }; Returns: boolean }
      is_team_member: { Args: { _user_id: string }; Returns: boolean }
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
  public: {
    Enums: {},
  },
} as const
