
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": number,"restaurant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"restaurant_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: never,"restaurant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"branch_dish_overrides": {
                  Row: {
                    "available": boolean | null,"branch_id": string,"dish_id": string,"hidden": boolean,"price_fcfa": number | null,"restaurant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: boolean | null,"branch_id": string,"dish_id": string,"hidden"?: boolean,"price_fcfa"?: number | null,"restaurant_id": string
                  }
                  Update: {
                    "available"?: boolean | null,"branch_id"?: string,"dish_id"?: string,"hidden"?: boolean,"price_fcfa"?: number | null,"restaurant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "branch_dish_overrides_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "branch_dish_overrides_dish_id_restaurant_id_fkey"
      columns: ["dish_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "branch_dish_overrides_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"branches": {
                  Row: {
                    "address": string | null,"created_at": string,"id": string,"is_main": boolean,"name": string,"phone": string | null,"position": number,"restaurant_id": string,"slug": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_main"?: boolean,"name": string,"phone"?: string | null,"position"?: number,"restaurant_id": string,"slug": string,"whatsapp"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_main"?: boolean,"name"?: string,"phone"?: string | null,"position"?: number,"restaurant_id"?: string,"slug"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "branches_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"description_ar": string | null,"description_en": string | null,"description_fr": string | null,"id": string,"name_ar": string | null,"name_en": string | null,"name_fr": string,"position": number,"restaurant_id": string,"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr": string,"position"?: number,"restaurant_id": string,"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr"?: string,"position"?: number,"restaurant_id"?: string,"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_counters": {
                  Row: {
                    "count": number,"day": string,"dish_id": string,"metric": Database["public"]['Enums']["counter_metric"],"restaurant_id": string,"table_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day": string,"dish_id"?: string,"metric": Database["public"]['Enums']["counter_metric"],"restaurant_id": string,"table_label"?: string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"dish_id"?: string,"metric"?: Database["public"]['Enums']["counter_metric"],"restaurant_id"?: string,"table_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_counters_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_specials": {
                  Row: {
                    "created_at": string,"description_ar": string | null,"description_en": string | null,"description_fr": string | null,"dish_id": string | null,"id": string,"position": number,"price_fcfa": number | null,"restaurant_id": string,"title_ar": string | null,"title_en": string | null,"title_fr": string,"valid_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"dish_id"?: string | null,"id"?: string,"position"?: number,"price_fcfa"?: number | null,"restaurant_id": string,"title_ar"?: string | null,"title_en"?: string | null,"title_fr": string,"valid_on": string
                  }
                  Update: {
                    "created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"dish_id"?: string | null,"id"?: string,"position"?: number,"price_fcfa"?: number | null,"restaurant_id"?: string,"title_ar"?: string | null,"title_en"?: string | null,"title_fr"?: string,"valid_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_specials_dish_id_restaurant_id_fkey"
      columns: ["dish_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "daily_specials_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"dish_variants": {
                  Row: {
                    "created_at": string,"dish_id": string,"id": string,"name_ar": string | null,"name_en": string | null,"name_fr": string,"position": number,"price_fcfa": number,"restaurant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dish_id": string,"id"?: string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr": string,"position"?: number,"price_fcfa": number,"restaurant_id": string
                  }
                  Update: {
                    "created_at"?: string,"dish_id"?: string,"id"?: string,"name_ar"?: string | null,"name_en"?: string | null,"name_fr"?: string,"position"?: number,"price_fcfa"?: number,"restaurant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dish_variants_dish_id_restaurant_id_fkey"
      columns: ["dish_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "dishes"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "dish_variants_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"dishes": {
                  Row: {
                    "available": boolean,"category_id": string,"created_at": string,"description_ar": string | null,"description_en": string | null,"description_fr": string | null,"id": string,"image_path": string | null,"name_ar": string | null,"name_en": string | null,"name_fr": string,"position": number,"price_fcfa": number | null,"restaurant_id": string,"tags": (string)[],"updated_at": string,"visible": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: boolean,"category_id": string,"created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"image_path"?: string | null,"name_ar"?: string | null,"name_en"?: string | null,"name_fr": string,"position"?: number,"price_fcfa"?: number | null,"restaurant_id": string,"tags"?: (string)[],"updated_at"?: string,"visible"?: boolean
                  }
                  Update: {
                    "available"?: boolean,"category_id"?: string,"created_at"?: string,"description_ar"?: string | null,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"image_path"?: string | null,"name_ar"?: string | null,"name_en"?: string | null,"name_fr"?: string,"position"?: number,"price_fcfa"?: number | null,"restaurant_id"?: string,"tags"?: (string)[],"updated_at"?: string,"visible"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "dishes_category_id_restaurant_id_fkey"
      columns: ["category_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "dishes_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"email": string | null,"expires_at": string,"id": string,"invited_by": string | null,"phone": string | null,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email"?: string | null,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"phone"?: string | null,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"token"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email"?: string | null,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"phone"?: string | null,"restaurant_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"restaurant_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"menu_imports": {
                  Row: {
                    "created_at": string,"created_by": string | null,"extracted": Json | null,"file_path": string,"id": string,"notes": string | null,"restaurant_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"extracted"?: Json | null,"file_path": string,"id"?: string,"notes"?: string | null,"restaurant_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"extracted"?: Json | null,"file_path"?: string,"id"?: string,"notes"?: string | null,"restaurant_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_imports_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"opening_hours": {
                  Row: {
                    "branch_id": string | null,"closes_at": string,"id": string,"opens_at": string,"restaurant_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"closes_at": string,"id"?: string,"opens_at": string,"restaurant_id": string,"weekday": number
                  }
                  Update: {
                    "branch_id"?: string | null,"closes_at"?: string,"id"?: string,"opens_at"?: string,"restaurant_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_hours_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "opening_hours_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "active": boolean,"created_at": string,"features": NonNullable<Json>,"id": string,"is_default": boolean,"limits": NonNullable<Json>,"name": string,"price_fcfa_monthly": number,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"features"?: NonNullable<Json>,"id": string,"is_default"?: boolean,"limits"?: NonNullable<Json>,"name": string,"price_fcfa_monthly"?: number,"sort"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"features"?: NonNullable<Json>,"id"?: string,"is_default"?: boolean,"limits"?: NonNullable<Json>,"name"?: string,"price_fcfa_monthly"?: number,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string | null,"id": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string | null,"id": string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"restaurants": {
                  Row: {
                    "accent_color": string,"address": string | null,"city": string,"cover_path": string | null,"created_at": string,"created_by": string | null,"cuisine": string | null,"default_locale": string,"id": string,"latitude": number | null,"logo_path": string | null,"longitude": number | null,"maps_url": string | null,"menu_theme": string,"menu_updated_at": string,"name": string,"phone": string | null,"plan_id": string,"published": boolean,"slug": string,"status": Database["public"]['Enums']["restaurant_status"],"tagline_ar": string | null,"tagline_en": string | null,"tagline_fr": string | null,"timezone": string,"updated_at": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_color"?: string,"address"?: string | null,"city"?: string,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"cuisine"?: string | null,"default_locale"?: string,"id"?: string,"latitude"?: number | null,"logo_path"?: string | null,"longitude"?: number | null,"maps_url"?: string | null,"menu_theme"?: string,"menu_updated_at"?: string,"name": string,"phone"?: string | null,"plan_id"?: string,"published"?: boolean,"slug": string,"status"?: Database["public"]['Enums']["restaurant_status"],"tagline_ar"?: string | null,"tagline_en"?: string | null,"tagline_fr"?: string | null,"timezone"?: string,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Update: {
                    "accent_color"?: string,"address"?: string | null,"city"?: string,"cover_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"cuisine"?: string | null,"default_locale"?: string,"id"?: string,"latitude"?: number | null,"logo_path"?: string | null,"longitude"?: number | null,"maps_url"?: string | null,"menu_theme"?: string,"menu_updated_at"?: string,"name"?: string,"phone"?: string | null,"plan_id"?: string,"published"?: boolean,"slug"?: string,"status"?: Database["public"]['Enums']["restaurant_status"],"tagline_ar"?: string | null,"tagline_en"?: string | null,"tagline_fr"?: string | null,"timezone"?: string,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurants_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "amount_fcfa": number | null,"created_at": string,"id": string,"notes": string | null,"paid_until": string | null,"payment_method": Database["public"]['Enums']["payment_method"] | null,"payment_reference": string | null,"plan_id": string,"provider": string | null,"provider_ref": string | null,"recorded_by": string | null,"restaurant_id": string,"starts_at": string,"status": Database["public"]['Enums']["subscription_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_fcfa"?: number | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"paid_until"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"] | null,"payment_reference"?: string | null,"plan_id": string,"provider"?: string | null,"provider_ref"?: string | null,"recorded_by"?: string | null,"restaurant_id": string,"starts_at"?: string,"status"?: Database["public"]['Enums']["subscription_status"]
                  }
                  Update: {
                    "amount_fcfa"?: number | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"paid_until"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"] | null,"payment_reference"?: string | null,"plan_id"?: string,"provider"?: string | null,"provider_ref"?: string | null,"recorded_by"?: string | null,"restaurant_id"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["subscription_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"table_codes": {
                  Row: {
                    "branch_id": string | null,"created_at": string,"id": string,"label": string,"restaurant_id": string,"zone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"created_at"?: string,"id"?: string,"label": string,"restaurant_id": string,"zone"?: string | null
                  }
                  Update: {
                    "branch_id"?: string | null,"created_at"?: string,"id"?: string,"label"?: string,"restaurant_id"?: string,"zone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "table_codes_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "table_codes_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"admin_list_restaurants":
{ Args: { "p_filter"?: string,"p_query"?: string }; Returns: {
              "created_at": string,"dishes": number,"id": string,"menu_updated_at": string,"name": string,"owner_email": string,"owner_phone": string,"paid_until": string,"plan_id": string,"plan_name": string,"published": boolean,"slug": string,"status": Database["public"]['Enums']["restaurant_status"],"subscription_active": boolean,"views_7d": number
            }[]
                           },
"create_restaurant":
{ Args: { "p_name": string,"p_slug": string }; Returns: {
              "accent_color": string,
"address": string | null,
"city": string,
"cover_path": string | null,
"created_at": string,
"created_by": string | null,
"cuisine": string | null,
"default_locale": string,
"id": string,
"latitude": number | null,
"logo_path": string | null,
"longitude": number | null,
"maps_url": string | null,
"menu_theme": string,
"menu_updated_at": string,
"name": string,
"phone": string | null,
"plan_id": string,
"published": boolean,
"slug": string,
"status": Database["public"]['Enums']["restaurant_status"],
"tagline_ar": string | null,
"tagline_en": string | null,
"tagline_fr": string | null,
"timezone": string,
"updated_at": string,
"whatsapp": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "restaurants"
        isOneToOne: true
        isSetofReturn: false
      } },
"duplicate_dish":
{ Args: { "p_dish": string }; Returns: string
                           },
"expire_subscriptions":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"get_public_menu":
{ Args: { "p_slug": string }; Returns: Json
                           },
"get_public_menu_branches":
{ Args: { "rid": string }; Returns: Json
                           },
"has_active_subscription":
{ Args: { "rid": string }; Returns: boolean
                           },
"has_role":
{ Args: { "min_role": Database["public"]['Enums']["member_role"],"rid": string }; Returns: boolean
                           },
"invitation_preview":
{ Args: { "p_token": string }; Returns: Json
                           },
"is_platform_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_privileged":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_slug_available":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"list_public_slugs":
{ Args: Record<PropertyKey, never>; Returns: {
              "menu_updated_at": string,"slug": string
            }[]
                           },
"log_admin_action":
{ Args: { "p_action": string,"p_details"?: Json,"p_restaurant": string }; Returns: undefined
                           },
"plan_limit":
{ Args: { "key": string,"rid": string }; Returns: number
                           },
"reorder_categories":
{ Args: { "p_ids": (string)[],"p_restaurant": string }; Returns: undefined
                           },
"reorder_dishes":
{ Args: { "p_category": string,"p_ids": (string)[] }; Returns: undefined
                           },
"role_rank":
{ Args: { "r": Database["public"]['Enums']["member_role"] }; Returns: number
                           },
"set_dish_variants":
{ Args: { "p_dish": string,"p_variants": Json }; Returns: undefined
                           },
"set_opening_hours":
{ Args: { "p_restaurant": string,"p_slots": Json }; Returns: undefined
                           },
"shares_restaurant_with":
{ Args: { "other": string }; Returns: boolean
                           },
"storage_restaurant_id":
{ Args: { "object_name": string }; Returns: string
                           },
"subscription_grace_days":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"subscription_state":
{ Args: { "rid": string }; Returns: Json
                           },
"track_event":
{ Args: { "p_dish"?: string,"p_metric": Database["public"]['Enums']["counter_metric"],"p_restaurant": string,"p_table"?: string }; Returns: undefined
                           }
          }
          Enums: {
            "counter_metric": "menu_view"|"dish_view"|"whatsapp_tap"|"share"|"call_tap"|"maps_tap","member_role": "owner"|"manager"|"editor","payment_method": "wave"|"orange_money"|"mtn_momo"|"moov_money"|"cash"|"bank"|"other","restaurant_status": "draft"|"active"|"suspended","subscription_status": "pending"|"active"|"expired"|"cancelled"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "counter_metric": ["menu_view", "dish_view", "whatsapp_tap", "share", "call_tap", "maps_tap"],"member_role": ["owner", "manager", "editor"],"payment_method": ["wave", "orange_money", "mtn_momo", "moov_money", "cash", "bank", "other"],"restaurant_status": ["draft", "active", "suspended"],"subscription_status": ["pending", "active", "expired", "cancelled"]
          }
        }
} as const
