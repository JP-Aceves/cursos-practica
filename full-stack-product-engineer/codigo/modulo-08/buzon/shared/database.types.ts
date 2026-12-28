export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      adjuntos: {
        Row: {
          bytes: number;
          created_at: string;
          id: string;
          nombre: string;
          subido_por: string | null;
          sugerencia_id: string;
          team_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          bytes: number;
          created_at?: string;
          id?: string;
          nombre: string;
          subido_por?: string | null;
          sugerencia_id: string;
          team_id: string;
          tipo: string;
        };
        Update: {
          bytes?: number;
          created_at?: string;
          id?: string;
          nombre?: string;
          subido_por?: string | null;
          sugerencia_id?: string;
          team_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "adjuntos_sugerencia_id_team_id_fkey";
            columns: ["sugerencia_id", "team_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias";
            referencedColumns: ["id", "team_id"];
          },
          {
            foreignKeyName: "adjuntos_sugerencia_id_team_id_fkey";
            columns: ["sugerencia_id", "team_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias_con_votos";
            referencedColumns: ["id", "team_id"];
          },
          {
            foreignKeyName: "adjuntos_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      api_keys: {
        Row: {
          creada_por: string | null;
          created_at: string;
          hash: string;
          id: string;
          nombre: string;
          prefijo: string;
          revocada_at: string | null;
          team_id: string;
          usada_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          creada_por?: string | null;
          created_at?: string;
          hash: string;
          id?: string;
          nombre: string;
          prefijo: string;
          revocada_at?: string | null;
          team_id: string;
          usada_at?: string | null;
        };
        Update: {
          creada_por?: string | null;
          created_at?: string;
          hash?: string;
          id?: string;
          nombre?: string;
          prefijo?: string;
          revocada_at?: string | null;
          team_id?: string;
          usada_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "api_keys_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      memberships: {
        Row: {
          created_at: string;
          rol: string;
          team_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          rol: string;
          team_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          rol?: string;
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "memberships_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
          nombre: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          nombre: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          nombre?: string;
        };
        Relationships: [];
      };
      stripe_customers: {
        Row: {
          created_at: string;
          customer_id: string;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          customer_id: string;
          team_id: string;
        };
        Update: {
          created_at?: string;
          customer_id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stripe_customers_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: true;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          estado: string;
          impago_desde: string | null;
          renueva_el: string | null;
          sincronizada_at: string | null;
          stripe_subscription_id: string | null;
          team_id: string;
          termina_el: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          estado?: string;
          impago_desde?: string | null;
          renueva_el?: string | null;
          sincronizada_at?: string | null;
          stripe_subscription_id?: string | null;
          team_id: string;
          termina_el?: string | null;
          updated_at?: string;
        };
        Update: {
          estado?: string;
          impago_desde?: string | null;
          renueva_el?: string | null;
          sincronizada_at?: string | null;
          stripe_subscription_id?: string | null;
          team_id?: string;
          termina_el?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: true;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      sugerencias: {
        Row: {
          archivada: boolean;
          autor_borrado: boolean;
          autor_id: string | null;
          categoria: string | null;
          clasificada_at: string | null;
          created_at: string;
          estado: string;
          etiquetas: string[];
          id: string;
          origen: string;
          resumen_ia: string | null;
          team_id: string;
          titulo: string;
          urgencia: number | null;
        };
        ComputedFields: never;
        Insert: {
          archivada?: boolean;
          autor_borrado?: boolean;
          autor_id?: string | null;
          categoria?: string | null;
          clasificada_at?: string | null;
          created_at?: string;
          estado?: string;
          etiquetas?: string[];
          id?: string;
          origen?: string;
          resumen_ia?: string | null;
          team_id: string;
          titulo: string;
          urgencia?: number | null;
        };
        Update: {
          archivada?: boolean;
          autor_borrado?: boolean;
          autor_id?: string | null;
          categoria?: string | null;
          clasificada_at?: string | null;
          created_at?: string;
          estado?: string;
          etiquetas?: string[];
          id?: string;
          origen?: string;
          resumen_ia?: string | null;
          team_id?: string;
          titulo?: string;
          urgencia?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "sugerencias_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      suscripcion_cambios: {
        Row: {
          cambiado_at: string;
          estado: string;
          estado_anterior: string | null;
          id: string;
          team_id: string;
        };
        ComputedFields: never;
        Insert: {
          cambiado_at?: string;
          estado: string;
          estado_anterior?: string | null;
          id?: string;
          team_id: string;
        };
        Update: {
          cambiado_at?: string;
          estado?: string;
          estado_anterior?: string | null;
          id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "suscripcion_cambios_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          created_at: string;
          id: string;
          nombre: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          nombre: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          nombre?: string;
        };
        Relationships: [];
      };
      usos_ia: {
        Row: {
          created_at: string;
          ejecucion: string;
          id: string;
          sugerencia_id: string;
          team_id: string;
          tokens_entrada: number;
          tokens_salida: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ejecucion: string;
          id?: string;
          sugerencia_id: string;
          team_id: string;
          tokens_entrada: number;
          tokens_salida: number;
        };
        Update: {
          created_at?: string;
          ejecucion?: string;
          id?: string;
          sugerencia_id?: string;
          team_id?: string;
          tokens_entrada?: number;
          tokens_salida?: number;
        };
        Relationships: [
          {
            foreignKeyName: "usos_ia_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "usos_ia_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias_con_votos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "usos_ia_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      votos: {
        Row: {
          created_at: string;
          sugerencia_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          sugerencia_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          sugerencia_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "votos_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "votos_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias_con_votos";
            referencedColumns: ["id"];
          },
        ];
      };
      webhook_events: {
        Row: {
          evento_id: string;
          proveedor: string;
          recibido_at: string;
          sugerencia_id: string | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          evento_id: string;
          proveedor: string;
          recibido_at?: string;
          sugerencia_id?: string | null;
          tipo: string;
        };
        Update: {
          evento_id?: string;
          proveedor?: string;
          recibido_at?: string;
          sugerencia_id?: string | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "webhook_events_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "webhook_events_sugerencia_id_fkey";
            columns: ["sugerencia_id"];
            isOneToOne: false;
            referencedRelation: "sugerencias_con_votos";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      sugerencias_con_votos: {
        Row: {
          archivada: boolean;
          autor_id: string | null;
          categoria: string | null;
          clasificada_at: string | null;
          created_at: string;
          estado: string;
          etiquetas: string[];
          id: string;
          origen: string;
          resumen_ia: string | null;
          team_id: string;
          titulo: string;
          urgencia: number | null;
          votos: number | null;
        };
        ComputedFields: never;
        Insert: {
          archivada?: boolean | null;
          autor_id?: string | null;
          categoria?: string | null;
          clasificada_at?: string | null;
          created_at?: string | null;
          estado?: string | null;
          etiquetas?: string[] | null;
          id?: string | null;
          origen?: string | null;
          resumen_ia?: string | null;
          team_id?: string | null;
          titulo?: string | null;
          urgencia?: number | null;
          votos?: never;
        };
        Update: {
          archivada?: boolean | null;
          autor_id?: string | null;
          categoria?: string | null;
          clasificada_at?: string | null;
          created_at?: string | null;
          estado?: string | null;
          etiquetas?: string[] | null;
          id?: string | null;
          origen?: string | null;
          resumen_ia?: string | null;
          team_id?: string | null;
          titulo?: string | null;
          urgencia?: number | null;
          votos?: never;
        };
        Relationships: [
          {
            foreignKeyName: "sugerencias_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      aplicar_suscripcion_de_stripe: {
        Args: {
          p_customer_id: string;
          p_estado: string;
          p_evento_id?: string;
          p_impago_desde?: string;
          p_renueva_el?: string;
          p_subscription_id?: string;
          p_termina_el?: string;
          p_tipo?: string;
          p_visto_at: string;
        };
        Returns: {
          estado_anterior: string;
          resultado: string;
        }[];
      };
      crear_equipo: { Args: { nombre_equipo: string }; Returns: string };
      registrar_sugerencia_externa: {
        Args: {
          p_etiquetas: string[];
          p_evento_id: string;
          p_origen: string;
          p_proveedor: string;
          p_team_id: string;
          p_tipo: string;
          p_titulo: string;
        };
        Returns: {
          resultado: string;
          sugerencia_id: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
