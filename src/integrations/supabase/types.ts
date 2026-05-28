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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      aee_sessions: {
        Row: {
          activities_description: string
          aee_teacher_id: string | null
          aee_teacher_name: string
          attendance_status: string | null
          created_at: string | null
          end_time: string | null
          id: string
          next_session_plan: string | null
          objectives: string
          observations: string | null
          resources_used: string[] | null
          room: string | null
          school_id: string
          session_date: string
          session_type: string | null
          shift: string | null
          start_time: string | null
          student_id: string
          student_response: string | null
        }
        Insert: {
          activities_description: string
          aee_teacher_id?: string | null
          aee_teacher_name: string
          attendance_status?: string | null
          created_at?: string | null
          end_time?: string | null
          id?: string
          next_session_plan?: string | null
          objectives: string
          observations?: string | null
          resources_used?: string[] | null
          room?: string | null
          school_id: string
          session_date?: string
          session_type?: string | null
          shift?: string | null
          start_time?: string | null
          student_id: string
          student_response?: string | null
        }
        Update: {
          activities_description?: string
          aee_teacher_id?: string | null
          aee_teacher_name?: string
          attendance_status?: string | null
          created_at?: string | null
          end_time?: string | null
          id?: string
          next_session_plan?: string | null
          objectives?: string
          observations?: string | null
          resources_used?: string[] | null
          room?: string | null
          school_id?: string
          session_date?: string
          session_type?: string | null
          shift?: string | null
          start_time?: string | null
          student_id?: string
          student_response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aee_sessions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aee_sessions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_conversations: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          messages: Json | null
          title: string | null
          tokens_used: number | null
          updated_at: string | null
          user_id: string
          user_role: string
          user_school_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          messages?: Json | null
          title?: string | null
          tokens_used?: number | null
          updated_at?: string | null
          user_id: string
          user_role: string
          user_school_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          messages?: Json | null
          title?: string | null
          tokens_used?: number | null
          updated_at?: string | null
          user_id?: string
          user_role?: string
          user_school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_agent_conversations_user_school_id_fkey"
            columns: ["user_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_feedback: {
        Row: {
          comment: string | null
          conversation_id: string | null
          created_at: string | null
          id: string
          message_index: number | null
          rating: string | null
        }
        Insert: {
          comment?: string | null
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          message_index?: number | null
          rating?: string | null
        }
        Update: {
          comment?: string | null
          conversation_id?: string | null
          created_at?: string | null
          id?: string
          message_index?: number | null
          rating?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_feedback_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_agent_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agent_quick_questions: {
        Row: {
          category: string
          description: string | null
          id: string
          is_active: boolean | null
          question_icon: string | null
          question_text: string
          role: string
          sort_order: number | null
        }
        Insert: {
          category: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          question_icon?: string | null
          question_text: string
          role: string
          sort_order?: number | null
        }
        Update: {
          category?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          question_icon?: string | null
          question_text?: string
          role?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      ai_agent_usage_log: {
        Row: {
          created_at: string | null
          data_tables_accessed: string[] | null
          id: string
          question: string | null
          question_type: string | null
          records_returned: number | null
          response_time_ms: number | null
          tokens_input: number | null
          tokens_output: number | null
          user_id: string | null
          user_role: string | null
          user_school_id: string | null
        }
        Insert: {
          created_at?: string | null
          data_tables_accessed?: string[] | null
          id?: string
          question?: string | null
          question_type?: string | null
          records_returned?: number | null
          response_time_ms?: number | null
          tokens_input?: number | null
          tokens_output?: number | null
          user_id?: string | null
          user_role?: string | null
          user_school_id?: string | null
        }
        Update: {
          created_at?: string | null
          data_tables_accessed?: string[] | null
          id?: string
          question?: string | null
          question_type?: string | null
          records_returned?: number | null
          response_time_ms?: number | null
          tokens_input?: number | null
          tokens_output?: number | null
          user_id?: string | null
          user_role?: string | null
          user_school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_agent_usage_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_credits: {
        Row: {
          created_at: string
          credits_total: number
          credits_used: number
          id: string
          period_end: string
          period_start: string
          plan_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credits_total?: number
          credits_used?: number
          id?: string
          period_end?: string
          period_start?: string
          plan_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_total?: number
          credits_used?: number
          id?: string
          period_end?: string
          period_start?: string
          plan_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_credits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_generated_reports: {
        Row: {
          ai_draft: string
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          edited_at: string | null
          edited_by: string | null
          human_edited_text: string | null
          id: string
          input_data: Json
          pdf_url: string | null
          report_type: string
          school_id: string | null
          status: string | null
          student_id: string | null
        }
        Insert: {
          ai_draft?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          edited_at?: string | null
          edited_by?: string | null
          human_edited_text?: string | null
          id?: string
          input_data?: Json
          pdf_url?: string | null
          report_type: string
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Update: {
          ai_draft?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          edited_at?: string | null
          edited_by?: string | null
          human_edited_text?: string | null
          id?: string
          input_data?: Json
          pdf_url?: string | null
          report_type?: string
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_generated_reports_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_generated_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_configs: {
        Row: {
          consecutive_absences_threshold: number
          created_at: string | null
          id: string
          is_active: boolean | null
          monthly_absences_threshold: number
          school_id: string | null
        }
        Insert: {
          consecutive_absences_threshold?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          monthly_absences_threshold?: number
          school_id?: string | null
        }
        Update: {
          consecutive_absences_threshold?: number
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          monthly_absences_threshold?: number
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alert_configs_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      api_health_checks: {
        Row: {
          checked_at: string | null
          checked_by: string | null
          error_message: string | null
          function_name: string
          id: string
          response_time_ms: number | null
          status: string
        }
        Insert: {
          checked_at?: string | null
          checked_by?: string | null
          error_message?: string | null
          function_name: string
          id?: string
          response_time_ms?: number | null
          status?: string
        }
        Update: {
          checked_at?: string | null
          checked_by?: string | null
          error_message?: string | null
          function_name?: string
          id?: string
          response_time_ms?: number | null
          status?: string
        }
        Relationships: []
      }
      assessment_answers: {
        Row: {
          created_at: string | null
          id: string
          is_correct: boolean | null
          points_earned: number | null
          question_id: string
          student_answer: string | null
          submission_id: string
          teacher_feedback: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          points_earned?: number | null
          question_id: string
          student_answer?: string | null
          submission_id: string
          teacher_feedback?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          points_earned?: number | null
          question_id?: string
          student_answer?: string | null
          submission_id?: string
          teacher_feedback?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question_bank"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_answers_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "assessment_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_questions: {
        Row: {
          assessment_id: string
          id: string
          points: number | null
          question_id: string
          sort_order: number | null
        }
        Insert: {
          assessment_id: string
          id?: string
          points?: number | null
          question_id: string
          sort_order?: number | null
        }
        Update: {
          assessment_id?: string
          id?: string
          points?: number | null
          question_id?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question_bank"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_submissions: {
        Row: {
          assessment_id: string
          attempt_number: number | null
          created_at: string | null
          id: string
          max_score: number | null
          score: number | null
          started_at: string | null
          status: string | null
          student_id: string
          submitted_at: string | null
        }
        Insert: {
          assessment_id: string
          attempt_number?: number | null
          created_at?: string | null
          id?: string
          max_score?: number | null
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_id: string
          submitted_at?: string | null
        }
        Update: {
          assessment_id?: string
          attempt_number?: number | null
          created_at?: string | null
          id?: string
          max_score?: number | null
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_id?: string
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_submissions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          allow_external_submission: boolean | null
          assessment_type: string
          class_id: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          duration_minutes: number | null
          end_date: string | null
          external_link: string | null
          id: string
          instructions: string | null
          is_published: boolean | null
          max_attempts: number | null
          passing_score: number | null
          school_id: string
          show_results_after: string | null
          shuffle_questions: boolean | null
          start_date: string | null
          subject_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          allow_external_submission?: boolean | null
          assessment_type?: string
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_date?: string | null
          external_link?: string | null
          id?: string
          instructions?: string | null
          is_published?: boolean | null
          max_attempts?: number | null
          passing_score?: number | null
          school_id: string
          show_results_after?: string | null
          shuffle_questions?: boolean | null
          start_date?: string | null
          subject_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          allow_external_submission?: boolean | null
          assessment_type?: string
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_date?: string | null
          external_link?: string | null
          id?: string
          instructions?: string | null
          is_published?: boolean | null
          max_attempts?: number | null
          passing_score?: number | null
          school_id?: string
          show_results_after?: string | null
          shuffle_questions?: boolean | null
          start_date?: string | null
          subject_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "assessments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessments_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_disposals: {
        Row: {
          asset_id: string
          authorization_document: string | null
          authorized_by: string | null
          created_at: string | null
          created_by: string | null
          disposal_date: string | null
          disposal_type: string
          id: string
          reason: string | null
        }
        Insert: {
          asset_id: string
          authorization_document?: string | null
          authorized_by?: string | null
          created_at?: string | null
          created_by?: string | null
          disposal_date?: string | null
          disposal_type: string
          id?: string
          reason?: string | null
        }
        Update: {
          asset_id?: string
          authorization_document?: string | null
          authorized_by?: string | null
          created_at?: string | null
          created_by?: string | null
          disposal_date?: string | null
          disposal_type?: string
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_disposals_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "school_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_maintenance: {
        Row: {
          asset_id: string
          cost: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          maintenance_type: string
          provider_name: string | null
          start_date: string | null
          status: string | null
        }
        Insert: {
          asset_id: string
          cost?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          maintenance_type?: string
          provider_name?: string | null
          start_date?: string | null
          status?: string | null
        }
        Update: {
          asset_id?: string
          cost?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          maintenance_type?: string
          provider_name?: string | null
          start_date?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_maintenance_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "school_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_transfers: {
        Row: {
          asset_id: string
          authorized_by: string | null
          created_at: string | null
          created_by: string | null
          from_school_id: string | null
          id: string
          notes: string | null
          reason: string | null
          status: string | null
          to_school_id: string | null
          transfer_date: string
        }
        Insert: {
          asset_id: string
          authorized_by?: string | null
          created_at?: string | null
          created_by?: string | null
          from_school_id?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          status?: string | null
          to_school_id?: string | null
          transfer_date?: string
        }
        Update: {
          asset_id?: string
          authorized_by?: string | null
          created_at?: string | null
          created_by?: string | null
          from_school_id?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          status?: string | null
          to_school_id?: string | null
          transfer_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_transfers_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "school_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_transfers_from_school_id_fkey"
            columns: ["from_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_transfers_to_school_id_fkey"
            columns: ["to_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          class_id: string
          created_at: string | null
          date: string
          id: string
          justification: string | null
          source: string | null
          status: string | null
          student_id: string
          subject_id: string | null
          teacher_id: string | null
        }
        Insert: {
          class_id: string
          created_at?: string | null
          date: string
          id?: string
          justification?: string | null
          source?: string | null
          status?: string | null
          student_id: string
          subject_id?: string | null
          teacher_id?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string | null
          date?: string
          id?: string
          justification?: string | null
          source?: string | null
          status?: string | null
          student_id?: string
          subject_id?: string | null
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ip_address: string | null
          module: string | null
          new_values: Json | null
          old_values: Json | null
          record_id: string | null
          table_name: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ip_address?: string | null
          module?: string | null
          new_values?: Json | null
          old_values?: Json | null
          record_id?: string | null
          table_name?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      bidding_processes: {
        Row: {
          awarded_cnpj: string | null
          awarded_supplier: string | null
          awarded_value: number | null
          created_at: string | null
          created_by: string | null
          estimated_value: number | null
          id: string
          judgment_date: string | null
          legal_basis: string | null
          modality: string
          notes: string | null
          object: string
          opening_date: string | null
          process_number: string
          school_id: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          awarded_cnpj?: string | null
          awarded_supplier?: string | null
          awarded_value?: number | null
          created_at?: string | null
          created_by?: string | null
          estimated_value?: number | null
          id?: string
          judgment_date?: string | null
          legal_basis?: string | null
          modality?: string
          notes?: string | null
          object: string
          opening_date?: string | null
          process_number: string
          school_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          awarded_cnpj?: string | null
          awarded_supplier?: string | null
          awarded_value?: number | null
          created_at?: string | null
          created_by?: string | null
          estimated_value?: number | null
          id?: string
          judgment_date?: string | null
          legal_basis?: string | null
          modality?: string
          notes?: string | null
          object?: string
          opening_date?: string | null
          process_number?: string
          school_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bidding_processes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      bncc_skills: {
        Row: {
          area: string
          code: string
          component: string | null
          education_level: string
          grade_range: string
          id: string
          is_active: boolean | null
          knowledge_object: string | null
          skill_description: string
          thematic_unit: string | null
        }
        Insert: {
          area: string
          code: string
          component?: string | null
          education_level: string
          grade_range: string
          id?: string
          is_active?: boolean | null
          knowledge_object?: string | null
          skill_description: string
          thematic_unit?: string | null
        }
        Update: {
          area?: string
          code?: string
          component?: string | null
          education_level?: string
          grade_range?: string
          id?: string
          is_active?: boolean | null
          knowledge_object?: string | null
          skill_description?: string
          thematic_unit?: string | null
        }
        Relationships: []
      }
      budget_programs: {
        Row: {
          academic_year: number
          category: string
          created_at: string | null
          executed_amount: number
          id: string
          name: string
          notes: string | null
          total_budget: number
        }
        Insert: {
          academic_year?: number
          category?: string
          created_at?: string | null
          executed_amount?: number
          id?: string
          name: string
          notes?: string | null
          total_budget?: number
        }
        Update: {
          academic_year?: number
          category?: string
          created_at?: string | null
          executed_amount?: number
          id?: string
          name?: string
          notes?: string | null
          total_budget?: number
        }
        Relationships: []
      }
      busca_ativa_actions: {
        Row: {
          action_date: string
          action_type: string
          case_id: string | null
          created_at: string | null
          description: string | null
          id: string
          performed_by: string | null
        }
        Insert: {
          action_date?: string
          action_type: string
          case_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          performed_by?: string | null
        }
        Update: {
          action_date?: string
          action_type?: string
          case_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "busca_ativa_actions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "busca_ativa_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      busca_ativa_cases: {
        Row: {
          closed_at: string | null
          consecutive_absences: number
          created_at: string | null
          created_by: string | null
          id: string
          opened_at: string | null
          resolution: string | null
          school_id: string | null
          status: string | null
          student_id: string | null
        }
        Insert: {
          closed_at?: string | null
          consecutive_absences?: number
          created_at?: string | null
          created_by?: string | null
          id?: string
          opened_at?: string | null
          resolution?: string | null
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Update: {
          closed_at?: string | null
          consecutive_absences?: number
          created_at?: string | null
          created_by?: string | null
          id?: string
          opened_at?: string | null
          resolution?: string | null
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "busca_ativa_cases_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "busca_ativa_cases_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          academic_year: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          event_date: string
          event_type: string | null
          id: string
          is_holiday: boolean | null
          school_id: string | null
          title: string
        }
        Insert: {
          academic_year?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date: string
          event_type?: string | null
          id?: string
          is_holiday?: boolean | null
          school_id?: string | null
          title: string
        }
        Update: {
          academic_year?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date?: string
          event_type?: string | null
          id?: string
          is_holiday?: boolean | null
          school_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      carbon_emission_factors: {
        Row: {
          category: string | null
          description: string
          factor_code: string
          id: string
          is_active: boolean | null
          notes: string | null
          source: string
          source_year: number | null
          unit: string
          updated_at: string | null
          value: number
        }
        Insert: {
          category?: string | null
          description: string
          factor_code: string
          id?: string
          is_active?: boolean | null
          notes?: string | null
          source: string
          source_year?: number | null
          unit: string
          updated_at?: string | null
          value: number
        }
        Update: {
          category?: string | null
          description?: string
          factor_code?: string
          id?: string
          is_active?: boolean | null
          notes?: string | null
          source?: string
          source_year?: number | null
          unit?: string
          updated_at?: string | null
          value?: number
        }
        Relationships: []
      }
      carbon_footprint: {
        Row: {
          created_at: string | null
          digital_co2_saved: number | null
          electricity_co2: number | null
          id: string
          meal_waste_co2_saved: number | null
          month: number | null
          net_co2_balance: number | null
          paper_co2_saved: number | null
          remote_learning_co2_saved: number | null
          school_id: string | null
          transport_co2_saved: number | null
          trees_equivalent: number | null
          year: number | null
        }
        Insert: {
          created_at?: string | null
          digital_co2_saved?: number | null
          electricity_co2?: number | null
          id?: string
          meal_waste_co2_saved?: number | null
          month?: number | null
          net_co2_balance?: number | null
          paper_co2_saved?: number | null
          remote_learning_co2_saved?: number | null
          school_id?: string | null
          transport_co2_saved?: number | null
          trees_equivalent?: number | null
          year?: number | null
        }
        Update: {
          created_at?: string | null
          digital_co2_saved?: number | null
          electricity_co2?: number | null
          id?: string
          meal_waste_co2_saved?: number | null
          month?: number | null
          net_co2_balance?: number | null
          paper_co2_saved?: number | null
          remote_learning_co2_saved?: number | null
          school_id?: string | null
          transport_co2_saved?: number | null
          trees_equivalent?: number | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "carbon_footprint_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      carbon_inventory: {
        Row: {
          calculated_at: string | null
          digital_documents_count: number | null
          food_waste_avoided_kg: number | null
          food_waste_co2_saved: number | null
          id: string
          methodology: string | null
          month: number
          paper_co2_saved: number | null
          paper_pages_saved: number | null
          remote_co2_saved: number | null
          remote_lessons_hours: number | null
          school_id: string | null
          total_co2_saved: number | null
          transport_co2_saved: number | null
          transport_km_optimized: number | null
          trees_equivalent: number | null
          verified: boolean | null
          year: number
        }
        Insert: {
          calculated_at?: string | null
          digital_documents_count?: number | null
          food_waste_avoided_kg?: number | null
          food_waste_co2_saved?: number | null
          id?: string
          methodology?: string | null
          month: number
          paper_co2_saved?: number | null
          paper_pages_saved?: number | null
          remote_co2_saved?: number | null
          remote_lessons_hours?: number | null
          school_id?: string | null
          total_co2_saved?: number | null
          transport_co2_saved?: number | null
          transport_km_optimized?: number | null
          trees_equivalent?: number | null
          verified?: boolean | null
          year?: number
        }
        Update: {
          calculated_at?: string | null
          digital_documents_count?: number | null
          food_waste_avoided_kg?: number | null
          food_waste_co2_saved?: number | null
          id?: string
          methodology?: string | null
          month?: number
          paper_co2_saved?: number | null
          paper_pages_saved?: number | null
          remote_co2_saved?: number | null
          remote_lessons_hours?: number | null
          school_id?: string | null
          total_co2_saved?: number | null
          transport_co2_saved?: number | null
          transport_km_optimized?: number | null
          trees_equivalent?: number | null
          verified?: boolean | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "carbon_inventory_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      cieb_axes: {
        Row: {
          code: string
          competencies: Json | null
          description: string | null
          id: number
          name: string
        }
        Insert: {
          code: string
          competencies?: Json | null
          description?: string | null
          id?: number
          name: string
        }
        Update: {
          code?: string
          competencies?: Json | null
          description?: string | null
          id?: number
          name?: string
        }
        Relationships: []
      }
      cieb_concepts: {
        Row: {
          axis_code: string
          code: string
          description: string | null
          id: number
          name: string
        }
        Insert: {
          axis_code: string
          code: string
          description?: string | null
          id?: number
          name: string
        }
        Update: {
          axis_code?: string
          code?: string
          description?: string | null
          id?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "cieb_concepts_axis_code_fkey"
            columns: ["axis_code"]
            isOneToOne: false
            referencedRelation: "cieb_axes"
            referencedColumns: ["code"]
          },
        ]
      }
      cieb_curricular_units: {
        Row: {
          assessment_indicators: Json | null
          attitudes_items: Json | null
          axis_code: string
          code: string
          competency: string | null
          created_at: string | null
          id: string
          is_essential: boolean
          knowledge_items: Json | null
          name: string
          practices: Json | null
          reference_materials: Json | null
          required_resources: Json | null
          skills_items: Json | null
          teacher_tech_level: string | null
          themes: string[] | null
          workload_hours: number
        }
        Insert: {
          assessment_indicators?: Json | null
          attitudes_items?: Json | null
          axis_code: string
          code: string
          competency?: string | null
          created_at?: string | null
          id?: string
          is_essential?: boolean
          knowledge_items?: Json | null
          name: string
          practices?: Json | null
          reference_materials?: Json | null
          required_resources?: Json | null
          skills_items?: Json | null
          teacher_tech_level?: string | null
          themes?: string[] | null
          workload_hours?: number
        }
        Update: {
          assessment_indicators?: Json | null
          attitudes_items?: Json | null
          axis_code?: string
          code?: string
          competency?: string | null
          created_at?: string | null
          id?: string
          is_essential?: boolean
          knowledge_items?: Json | null
          name?: string
          practices?: Json | null
          reference_materials?: Json | null
          required_resources?: Json | null
          skills_items?: Json | null
          teacher_tech_level?: string | null
          themes?: string[] | null
          workload_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: "cieb_curricular_units_axis_code_fkey"
            columns: ["axis_code"]
            isOneToOne: false
            referencedRelation: "cieb_axes"
            referencedColumns: ["code"]
          },
        ]
      }
      cieb_skills: {
        Row: {
          assessment_suggestions: Json | null
          axis_code: string
          bncc_general_competencies: number[] | null
          bncc_skill_codes: string[] | null
          code: string
          concept_code: string
          created_at: string | null
          education_stage: string
          grade: string
          id: number
          is_active: boolean | null
          practices: Json | null
          reference_materials: Json | null
          school_tech_level: string | null
          skill_description: string
          teacher_tech_level: string | null
        }
        Insert: {
          assessment_suggestions?: Json | null
          axis_code: string
          bncc_general_competencies?: number[] | null
          bncc_skill_codes?: string[] | null
          code: string
          concept_code: string
          created_at?: string | null
          education_stage: string
          grade: string
          id?: number
          is_active?: boolean | null
          practices?: Json | null
          reference_materials?: Json | null
          school_tech_level?: string | null
          skill_description: string
          teacher_tech_level?: string | null
        }
        Update: {
          assessment_suggestions?: Json | null
          axis_code?: string
          bncc_general_competencies?: number[] | null
          bncc_skill_codes?: string[] | null
          code?: string
          concept_code?: string
          created_at?: string | null
          education_stage?: string
          grade?: string
          id?: number
          is_active?: boolean | null
          practices?: Json | null
          reference_materials?: Json | null
          school_tech_level?: string | null
          skill_description?: string
          teacher_tech_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cieb_skills_axis_code_fkey"
            columns: ["axis_code"]
            isOneToOne: false
            referencedRelation: "cieb_axes"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "cieb_skills_concept_code_fkey"
            columns: ["concept_code"]
            isOneToOne: false
            referencedRelation: "cieb_concepts"
            referencedColumns: ["code"]
          },
        ]
      }
      class_schedule: {
        Row: {
          class_id: string
          created_at: string | null
          day_of_week: number | null
          end_time: string | null
          id: string
          slot_number: number | null
          start_time: string | null
          subject_id: string
          teacher_id: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          class_id: string
          created_at?: string | null
          day_of_week?: number | null
          end_time?: string | null
          id?: string
          slot_number?: number | null
          start_time?: string | null
          subject_id: string
          teacher_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string | null
          day_of_week?: number | null
          end_time?: string | null
          id?: string
          slot_number?: number | null
          start_time?: string | null
          subject_id?: string
          teacher_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_schedule_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_schedule_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          academic_year: number
          break_time: string | null
          created_at: string | null
          education_level: string
          end_time: string | null
          grade: string
          id: string
          is_active: boolean | null
          max_students: number | null
          name: string
          regente_teacher_id: string | null
          room: string | null
          school_id: string
          shift: string
          start_time: string | null
        }
        Insert: {
          academic_year?: number
          break_time?: string | null
          created_at?: string | null
          education_level: string
          end_time?: string | null
          grade: string
          id?: string
          is_active?: boolean | null
          max_students?: number | null
          name: string
          regente_teacher_id?: string | null
          room?: string | null
          school_id: string
          shift: string
          start_time?: string | null
        }
        Update: {
          academic_year?: number
          break_time?: string | null
          created_at?: string | null
          education_level?: string
          end_time?: string | null
          grade?: string
          id?: string
          is_active?: boolean | null
          max_students?: number | null
          name?: string
          regente_teacher_id?: string | null
          room?: string | null
          school_id?: string
          shift?: string
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_reads: {
        Row: {
          communication_id: string
          confirmed_at: string | null
          id: string
          read_at: string | null
          read_confirmed: boolean | null
          user_id: string
        }
        Insert: {
          communication_id: string
          confirmed_at?: string | null
          id?: string
          read_at?: string | null
          read_confirmed?: boolean | null
          user_id: string
        }
        Update: {
          communication_id?: string
          confirmed_at?: string | null
          id?: string
          read_at?: string | null
          read_confirmed?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_reads_communication_id_fkey"
            columns: ["communication_id"]
            isOneToOne: false
            referencedRelation: "communications"
            referencedColumns: ["id"]
          },
        ]
      }
      communications: {
        Row: {
          author_id: string
          content_preview: string | null
          created_at: string
          hide_content_until_confirmed: boolean | null
          id: string
          is_published: boolean
          message: string
          priority: string
          requires_read_confirmation: boolean | null
          school_id: string | null
          target_roles: string[]
          title: string
          updated_at: string
        }
        Insert: {
          author_id: string
          content_preview?: string | null
          created_at?: string
          hide_content_until_confirmed?: boolean | null
          id?: string
          is_published?: boolean
          message: string
          priority?: string
          requires_read_confirmation?: boolean | null
          school_id?: string | null
          target_roles?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          content_preview?: string | null
          created_at?: string
          hide_content_until_confirmed?: boolean | null
          id?: string
          is_published?: boolean
          message?: string
          priority?: string
          requires_read_confirmation?: boolean | null
          school_id?: string | null
          target_roles?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communications_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_addendums: {
        Row: {
          addendum_number: number
          contract_id: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          new_end_date: string | null
          type: string
          value_change: number | null
        }
        Insert: {
          addendum_number?: number
          contract_id: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          new_end_date?: string | null
          type?: string
          value_change?: number | null
        }
        Update: {
          addendum_number?: number
          contract_id?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          new_end_date?: string | null
          type?: string
          value_change?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_addendums_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          bidding_process_id: string | null
          contract_number: string
          created_at: string | null
          created_by: string | null
          end_date: string
          fiscal_cpf: string | null
          fiscal_name: string | null
          guarantee_type: string | null
          guarantee_value: number | null
          id: string
          modality: string | null
          notes: string | null
          object: string
          payment_terms: string | null
          published_pncp: boolean | null
          school_id: string | null
          start_date: string
          status: string | null
          supplier_cnpj: string | null
          supplier_name: string
          total_value: number | null
          updated_at: string | null
          warranty_end_date: string | null
        }
        Insert: {
          bidding_process_id?: string | null
          contract_number: string
          created_at?: string | null
          created_by?: string | null
          end_date: string
          fiscal_cpf?: string | null
          fiscal_name?: string | null
          guarantee_type?: string | null
          guarantee_value?: number | null
          id?: string
          modality?: string | null
          notes?: string | null
          object: string
          payment_terms?: string | null
          published_pncp?: boolean | null
          school_id?: string | null
          start_date: string
          status?: string | null
          supplier_cnpj?: string | null
          supplier_name: string
          total_value?: number | null
          updated_at?: string | null
          warranty_end_date?: string | null
        }
        Update: {
          bidding_process_id?: string | null
          contract_number?: string
          created_at?: string | null
          created_by?: string | null
          end_date?: string
          fiscal_cpf?: string | null
          fiscal_name?: string | null
          guarantee_type?: string | null
          guarantee_value?: number | null
          id?: string
          modality?: string | null
          notes?: string | null
          object?: string
          payment_terms?: string | null
          published_pncp?: boolean | null
          school_id?: string | null
          start_date?: string
          status?: string | null
          supplier_cnpj?: string | null
          supplier_name?: string
          total_value?: number | null
          updated_at?: string | null
          warranty_end_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_bidding_process_id_fkey"
            columns: ["bidding_process_id"]
            isOneToOne: false
            referencedRelation: "bidding_processes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      council_boards: {
        Row: {
          acronym: string
          board_type: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          legal_basis: string | null
          mandate_end: string | null
          mandate_start: string | null
          name: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          acronym: string
          board_type?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          legal_basis?: string | null
          mandate_end?: string | null
          mandate_start?: string | null
          name: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          acronym?: string
          board_type?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          legal_basis?: string | null
          mandate_end?: string | null
          mandate_start?: string | null
          name?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      council_documents: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          attachments: Json | null
          board_id: string
          content: string | null
          created_at: string | null
          created_by: string | null
          document_number: string | null
          document_type: string
          id: string
          meeting_date: string | null
          signers: Json | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          board_id: string
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          document_number?: string | null
          document_type?: string
          id?: string
          meeting_date?: string | null
          signers?: Json | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          attachments?: Json | null
          board_id?: string
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          document_number?: string | null
          document_type?: string
          id?: string
          meeting_date?: string | null
          signers?: Json | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "council_documents_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "council_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      council_members: {
        Row: {
          board_id: string
          cpf: string | null
          created_at: string | null
          email: string | null
          end_date: string | null
          full_name: string
          id: string
          is_active: boolean | null
          notes: string | null
          phone: string | null
          representing: string | null
          role_in_council: string
          start_date: string | null
        }
        Insert: {
          board_id: string
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          end_date?: string | null
          full_name: string
          id?: string
          is_active?: boolean | null
          notes?: string | null
          phone?: string | null
          representing?: string | null
          role_in_council?: string
          start_date?: string | null
        }
        Update: {
          board_id?: string
          cpf?: string | null
          created_at?: string | null
          email?: string | null
          end_date?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          notes?: string | null
          phone?: string | null
          representing?: string | null
          role_in_council?: string
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "council_members_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "council_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      data_residency_map: {
        Row: {
          country: string
          created_at: string | null
          data_category: string
          dpa_contract_url: string | null
          id: string
          last_reviewed_at: string | null
          legal_basis: string
          storage_provider: string
        }
        Insert: {
          country: string
          created_at?: string | null
          data_category: string
          dpa_contract_url?: string | null
          id?: string
          last_reviewed_at?: string | null
          legal_basis: string
          storage_provider: string
        }
        Update: {
          country?: string
          created_at?: string | null
          data_category?: string
          dpa_contract_url?: string | null
          id?: string
          last_reviewed_at?: string | null
          legal_basis?: string
          storage_provider?: string
        }
        Relationships: []
      }
      document_generation_log: {
        Row: {
          batch_id: string | null
          document_label: string
          document_type: string
          generated_at: string | null
          id: string
          integrity_hash: string | null
          metadata: Json | null
          school_id: string | null
          signer_name: string | null
          signer_role: string | null
          student_id: string | null
          student_name: string
          user_id: string | null
          user_name: string | null
          verification_code: string | null
        }
        Insert: {
          batch_id?: string | null
          document_label: string
          document_type: string
          generated_at?: string | null
          id?: string
          integrity_hash?: string | null
          metadata?: Json | null
          school_id?: string | null
          signer_name?: string | null
          signer_role?: string | null
          student_id?: string | null
          student_name: string
          user_id?: string | null
          user_name?: string | null
          verification_code?: string | null
        }
        Update: {
          batch_id?: string | null
          document_label?: string
          document_type?: string
          generated_at?: string | null
          id?: string
          integrity_hash?: string | null
          metadata?: Json | null
          school_id?: string | null
          signer_name?: string | null
          signer_role?: string | null
          student_id?: string | null
          student_name?: string
          user_id?: string | null
          user_name?: string | null
          verification_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_generation_log_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_generation_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          body_text: string | null
          created_at: string | null
          created_by: string | null
          document_type: string
          footer_text: string | null
          header_text: string | null
          id: string
          is_default: boolean | null
          label: string
          school_id: string | null
          signature_lines: Json | null
          updated_at: string | null
        }
        Insert: {
          body_text?: string | null
          created_at?: string | null
          created_by?: string | null
          document_type: string
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_default?: boolean | null
          label: string
          school_id?: string | null
          signature_lines?: Json | null
          updated_at?: string | null
        }
        Update: {
          body_text?: string | null
          created_at?: string | null
          created_by?: string | null
          document_type?: string
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_default?: boolean | null
          label?: string
          school_id?: string | null
          signature_lines?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_templates_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      eca_age_verification_log: {
        Row: {
          action_type: string
          created_at: string | null
          id: string
          metadata: Json | null
          method_used: string
          module_name: string
          result: string
          user_id: string | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          method_used: string
          module_name: string
          result: string
          user_id?: string | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          id?: string
          metadata?: Json | null
          method_used?: string
          module_name?: string
          result?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eca_age_verification_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      eca_compliance_items: {
        Row: {
          base_legal: string | null
          category: string
          created_at: string | null
          evidence_notes: string | null
          id: string
          module_name: string
          requirement: string
          responsible_user_id: string | null
          risk_level: string
          school_id: string | null
          status: string
          updated_at: string | null
        }
        Insert: {
          base_legal?: string | null
          category?: string
          created_at?: string | null
          evidence_notes?: string | null
          id?: string
          module_name: string
          requirement: string
          responsible_user_id?: string | null
          risk_level?: string
          school_id?: string | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          base_legal?: string | null
          category?: string
          created_at?: string | null
          evidence_notes?: string | null
          id?: string
          module_name?: string
          requirement?: string
          responsible_user_id?: string | null
          risk_level?: string
          school_id?: string | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eca_compliance_items_responsible_user_id_fkey"
            columns: ["responsible_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eca_compliance_items_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      eca_purpose_monitor: {
        Row: {
          actual_usage: string | null
          alert_type: string | null
          created_at: string | null
          declared_purpose: string
          detected_at: string | null
          id: string
          is_compliant: boolean | null
          module_name: string
          notes: string | null
          resolved_at: string | null
        }
        Insert: {
          actual_usage?: string | null
          alert_type?: string | null
          created_at?: string | null
          declared_purpose: string
          detected_at?: string | null
          id?: string
          is_compliant?: boolean | null
          module_name: string
          notes?: string | null
          resolved_at?: string | null
        }
        Update: {
          actual_usage?: string | null
          alert_type?: string | null
          created_at?: string | null
          declared_purpose?: string
          detected_at?: string | null
          id?: string
          is_compliant?: boolean | null
          module_name?: string
          notes?: string | null
          resolved_at?: string | null
        }
        Relationships: []
      }
      educacenso_exports: {
        Row: {
          errors_count: number | null
          exported_at: string | null
          exported_by: string | null
          id: string
          status: string | null
          total_schools: number | null
          total_students: number | null
          total_teachers: number | null
        }
        Insert: {
          errors_count?: number | null
          exported_at?: string | null
          exported_by?: string | null
          id?: string
          status?: string | null
          total_schools?: number | null
          total_students?: number | null
          total_teachers?: number | null
        }
        Update: {
          errors_count?: number | null
          exported_at?: string | null
          exported_by?: string | null
          id?: string
          status?: string | null
          total_schools?: number | null
          total_students?: number | null
          total_teachers?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "educacenso_exports_exported_by_fkey"
            columns: ["exported_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      education_indicators: {
        Row: {
          created_at: string | null
          education_level: string | null
          fetched_at: string | null
          id: string
          indicator_code: string | null
          indicator_name: string
          metadata: Json | null
          municipality_code: string | null
          municipality_name: string | null
          period: string
          school_inep_code: string | null
          source: string
          state_code: string | null
          unit: string | null
          value: number | null
        }
        Insert: {
          created_at?: string | null
          education_level?: string | null
          fetched_at?: string | null
          id?: string
          indicator_code?: string | null
          indicator_name: string
          metadata?: Json | null
          municipality_code?: string | null
          municipality_name?: string | null
          period: string
          school_inep_code?: string | null
          source: string
          state_code?: string | null
          unit?: string | null
          value?: number | null
        }
        Update: {
          created_at?: string | null
          education_level?: string | null
          fetched_at?: string | null
          id?: string
          indicator_code?: string | null
          indicator_name?: string
          metadata?: Json | null
          municipality_code?: string | null
          municipality_name?: string | null
          period?: string
          school_inep_code?: string | null
          source?: string
          state_code?: string | null
          unit?: string | null
          value?: number | null
        }
        Relationships: []
      }
      enrollment_lottery_configs: {
        Row: {
          academic_year: number
          created_at: string | null
          created_by: string | null
          id: string
          inscription_end: string | null
          inscription_start: string | null
          lottery_date: string | null
          priority_criteria: Json | null
          reassignment_end: string | null
          reassignment_start: string | null
          school_vacancies: Json | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          id?: string
          inscription_end?: string | null
          inscription_start?: string | null
          lottery_date?: string | null
          priority_criteria?: Json | null
          reassignment_end?: string | null
          reassignment_start?: string | null
          school_vacancies?: Json | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          id?: string
          inscription_end?: string | null
          inscription_start?: string | null
          lottery_date?: string | null
          priority_criteria?: Json | null
          reassignment_end?: string | null
          reassignment_start?: string | null
          school_vacancies?: Json | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      enrollment_lottery_entries: {
        Row: {
          address_cep: string | null
          address_city: string | null
          address_latitude: number | null
          address_longitude: number | null
          address_neighborhood: string | null
          address_number: string | null
          address_street: string | null
          birth_date: string
          cpf: string | null
          created_at: string | null
          current_school_id: string | null
          desired_grade: string
          desired_shift: string | null
          elimination_reason: string | null
          guardian_cpf: string | null
          guardian_name: string
          guardian_phone: string | null
          has_sibling_at_school: boolean | null
          id: string
          income_bracket: string | null
          income_per_capita: number | null
          income_verified_at: string | null
          is_bolsa_familia: boolean | null
          is_from_public_network: boolean | null
          is_in_shelter: boolean | null
          is_indigenous: boolean | null
          is_pcd: boolean | null
          is_quilombola: boolean | null
          is_repeater: boolean | null
          is_tea: boolean | null
          is_violence_dependent: boolean | null
          lottery_config_id: string
          lottery_number: number | null
          nis: string | null
          notes: string | null
          pcd_locomotor: boolean | null
          pcd_type: string | null
          pre_enrollment_id: string | null
          priority_score: number | null
          reassignment_accepted: boolean | null
          reassignment_accepted_at: string | null
          reassignment_distance_km: number | null
          reassignment_rejected_reason: string | null
          reassignment_school_id: string | null
          repeater_school_id: string | null
          result_position: number | null
          result_school_id: string | null
          result_status: string | null
          school_preference_1: string | null
          school_preference_2: string | null
          school_preference_3: string | null
          shelter_name: string | null
          sibling_name: string | null
          sibling_school_id: string | null
          student_name: string
          tea_level: string | null
          updated_at: string | null
        }
        Insert: {
          address_cep?: string | null
          address_city?: string | null
          address_latitude?: number | null
          address_longitude?: number | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_street?: string | null
          birth_date: string
          cpf?: string | null
          created_at?: string | null
          current_school_id?: string | null
          desired_grade: string
          desired_shift?: string | null
          elimination_reason?: string | null
          guardian_cpf?: string | null
          guardian_name: string
          guardian_phone?: string | null
          has_sibling_at_school?: boolean | null
          id?: string
          income_bracket?: string | null
          income_per_capita?: number | null
          income_verified_at?: string | null
          is_bolsa_familia?: boolean | null
          is_from_public_network?: boolean | null
          is_in_shelter?: boolean | null
          is_indigenous?: boolean | null
          is_pcd?: boolean | null
          is_quilombola?: boolean | null
          is_repeater?: boolean | null
          is_tea?: boolean | null
          is_violence_dependent?: boolean | null
          lottery_config_id: string
          lottery_number?: number | null
          nis?: string | null
          notes?: string | null
          pcd_locomotor?: boolean | null
          pcd_type?: string | null
          pre_enrollment_id?: string | null
          priority_score?: number | null
          reassignment_accepted?: boolean | null
          reassignment_accepted_at?: string | null
          reassignment_distance_km?: number | null
          reassignment_rejected_reason?: string | null
          reassignment_school_id?: string | null
          repeater_school_id?: string | null
          result_position?: number | null
          result_school_id?: string | null
          result_status?: string | null
          school_preference_1?: string | null
          school_preference_2?: string | null
          school_preference_3?: string | null
          shelter_name?: string | null
          sibling_name?: string | null
          sibling_school_id?: string | null
          student_name: string
          tea_level?: string | null
          updated_at?: string | null
        }
        Update: {
          address_cep?: string | null
          address_city?: string | null
          address_latitude?: number | null
          address_longitude?: number | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_street?: string | null
          birth_date?: string
          cpf?: string | null
          created_at?: string | null
          current_school_id?: string | null
          desired_grade?: string
          desired_shift?: string | null
          elimination_reason?: string | null
          guardian_cpf?: string | null
          guardian_name?: string
          guardian_phone?: string | null
          has_sibling_at_school?: boolean | null
          id?: string
          income_bracket?: string | null
          income_per_capita?: number | null
          income_verified_at?: string | null
          is_bolsa_familia?: boolean | null
          is_from_public_network?: boolean | null
          is_in_shelter?: boolean | null
          is_indigenous?: boolean | null
          is_pcd?: boolean | null
          is_quilombola?: boolean | null
          is_repeater?: boolean | null
          is_tea?: boolean | null
          is_violence_dependent?: boolean | null
          lottery_config_id?: string
          lottery_number?: number | null
          nis?: string | null
          notes?: string | null
          pcd_locomotor?: boolean | null
          pcd_type?: string | null
          pre_enrollment_id?: string | null
          priority_score?: number | null
          reassignment_accepted?: boolean | null
          reassignment_accepted_at?: string | null
          reassignment_distance_km?: number | null
          reassignment_rejected_reason?: string | null
          reassignment_school_id?: string | null
          repeater_school_id?: string | null
          result_position?: number | null
          result_school_id?: string | null
          result_status?: string | null
          school_preference_1?: string | null
          school_preference_2?: string | null
          school_preference_3?: string | null
          shelter_name?: string | null
          sibling_name?: string | null
          sibling_school_id?: string | null
          student_name?: string
          tea_level?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_lottery_entries_lottery_config_id_fkey"
            columns: ["lottery_config_id"]
            isOneToOne: false
            referencedRelation: "enrollment_lottery_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_reassignment_school_id_fkey"
            columns: ["reassignment_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_result_school_id_fkey"
            columns: ["result_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_school_preference_1_fkey"
            columns: ["school_preference_1"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_school_preference_2_fkey"
            columns: ["school_preference_2"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_school_preference_3_fkey"
            columns: ["school_preference_3"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_entries_sibling_school_id_fkey"
            columns: ["sibling_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_lottery_log: {
        Row: {
          action: string
          details: Json | null
          entry_id: string | null
          id: string
          lottery_config_id: string | null
          performed_at: string | null
          performed_by: string | null
        }
        Insert: {
          action: string
          details?: Json | null
          entry_id?: string | null
          id?: string
          lottery_config_id?: string | null
          performed_at?: string | null
          performed_by?: string | null
        }
        Update: {
          action?: string
          details?: Json | null
          entry_id?: string | null
          id?: string
          lottery_config_id?: string | null
          performed_at?: string | null
          performed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_lottery_log_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "enrollment_lottery_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_lottery_log_lottery_config_id_fkey"
            columns: ["lottery_config_id"]
            isOneToOne: false
            referencedRelation: "enrollment_lottery_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          academic_year: number
          class_id: string
          created_at: string | null
          dependency_subjects: string[] | null
          enrollment_date: string | null
          enrollment_start: string | null
          exempted_subjects: string[] | null
          id: string
          school_year_start: string | null
          sort_order: number | null
          status: string | null
          student_id: string
        }
        Insert: {
          academic_year?: number
          class_id: string
          created_at?: string | null
          dependency_subjects?: string[] | null
          enrollment_date?: string | null
          enrollment_start?: string | null
          exempted_subjects?: string[] | null
          id?: string
          school_year_start?: string | null
          sort_order?: number | null
          status?: string | null
          student_id: string
        }
        Update: {
          academic_year?: number
          class_id?: string
          created_at?: string | null
          dependency_subjects?: string[] | null
          enrollment_date?: string | null
          enrollment_start?: string | null
          exempted_subjects?: string[] | null
          id?: string
          school_year_start?: string | null
          sort_order?: number | null
          status?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      esg_ai_actions: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          action_type: string | null
          ai_reasoning: string | null
          completed_at: string | null
          created_at: string | null
          description: string
          estimated_co2_impact: number | null
          estimated_co2_impact_kg: number | null
          estimated_cost_savings: number | null
          estimated_cost_savings_brl: number | null
          id: string
          implementation_difficulty: string | null
          priority: string | null
          school_id: string | null
          status: string | null
          title: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          action_type?: string | null
          ai_reasoning?: string | null
          completed_at?: string | null
          created_at?: string | null
          description: string
          estimated_co2_impact?: number | null
          estimated_co2_impact_kg?: number | null
          estimated_cost_savings?: number | null
          estimated_cost_savings_brl?: number | null
          id?: string
          implementation_difficulty?: string | null
          priority?: string | null
          school_id?: string | null
          status?: string | null
          title: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          action_type?: string | null
          ai_reasoning?: string | null
          completed_at?: string | null
          created_at?: string | null
          description?: string
          estimated_co2_impact?: number | null
          estimated_co2_impact_kg?: number | null
          estimated_cost_savings?: number | null
          estimated_cost_savings_brl?: number | null
          id?: string
          implementation_difficulty?: string | null
          priority?: string | null
          school_id?: string | null
          status?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "esg_ai_actions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      esg_certifications: {
        Row: {
          certificate_number: string | null
          certification_year: number | null
          co2_total_saved: number | null
          esg_score_avg: number | null
          id: string
          issued_at: string | null
          level: string | null
          qr_code_hash: string | null
          school_id: string | null
          trees_equivalent: number | null
          valid_until: string | null
        }
        Insert: {
          certificate_number?: string | null
          certification_year?: number | null
          co2_total_saved?: number | null
          esg_score_avg?: number | null
          id?: string
          issued_at?: string | null
          level?: string | null
          qr_code_hash?: string | null
          school_id?: string | null
          trees_equivalent?: number | null
          valid_until?: string | null
        }
        Update: {
          certificate_number?: string | null
          certification_year?: number | null
          co2_total_saved?: number | null
          esg_score_avg?: number | null
          id?: string
          issued_at?: string | null
          level?: string | null
          qr_code_hash?: string | null
          school_id?: string | null
          trees_equivalent?: number | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "esg_certifications_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      esg_metrics: {
        Row: {
          active_search_resolved: number | null
          audit_compliance_rate: number | null
          co2_avoided_kg: number | null
          created_at: string | null
          digital_documents_generated: number | null
          educacenso_completion_rate: number | null
          energy_consumption_kwh: number | null
          esg_score_e: number | null
          esg_score_g: number | null
          esg_score_s: number | null
          esg_score_total: number | null
          family_engagement_rate: number | null
          financial_transparency_rate: number | null
          free_meals_served: number | null
          id: string
          inclusion_students: number | null
          lgpd_compliance_rate: number | null
          metric_date: string | null
          paper_pages_saved: number | null
          school_id: string | null
          transport_km_saved: number | null
          waste_recycled_kg: number | null
          water_consumption_m3: number | null
        }
        Insert: {
          active_search_resolved?: number | null
          audit_compliance_rate?: number | null
          co2_avoided_kg?: number | null
          created_at?: string | null
          digital_documents_generated?: number | null
          educacenso_completion_rate?: number | null
          energy_consumption_kwh?: number | null
          esg_score_e?: number | null
          esg_score_g?: number | null
          esg_score_s?: number | null
          esg_score_total?: number | null
          family_engagement_rate?: number | null
          financial_transparency_rate?: number | null
          free_meals_served?: number | null
          id?: string
          inclusion_students?: number | null
          lgpd_compliance_rate?: number | null
          metric_date?: string | null
          paper_pages_saved?: number | null
          school_id?: string | null
          transport_km_saved?: number | null
          waste_recycled_kg?: number | null
          water_consumption_m3?: number | null
        }
        Update: {
          active_search_resolved?: number | null
          audit_compliance_rate?: number | null
          co2_avoided_kg?: number | null
          created_at?: string | null
          digital_documents_generated?: number | null
          educacenso_completion_rate?: number | null
          energy_consumption_kwh?: number | null
          esg_score_e?: number | null
          esg_score_g?: number | null
          esg_score_s?: number | null
          esg_score_total?: number | null
          family_engagement_rate?: number | null
          financial_transparency_rate?: number | null
          free_meals_served?: number | null
          id?: string
          inclusion_students?: number | null
          lgpd_compliance_rate?: number | null
          metric_date?: string | null
          paper_pages_saved?: number | null
          school_id?: string | null
          transport_km_saved?: number | null
          waste_recycled_kg?: number | null
          water_consumption_m3?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "esg_metrics_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      esg_scores: {
        Row: {
          calculated_at: string | null
          e_co2_reduction: number | null
          e_food_waste_reduction: number | null
          e_paper_digital_pct: number | null
          e_score: number | null
          e_transport_efficiency: number | null
          esg_level: string | null
          esg_total: number | null
          g_audit_compliance: number | null
          g_data_quality: number | null
          g_educacenso_completion: number | null
          g_financial_transparency: number | null
          g_lgpd_compliance: number | null
          g_score: number | null
          id: string
          month: number | null
          s_active_search_resolved: number | null
          s_attendance_rate: number | null
          s_family_engagement: number | null
          s_inclusion_pcd: number | null
          s_meal_coverage: number | null
          s_score: number | null
          s_uniform_coverage: number | null
          school_id: string | null
          year: number | null
        }
        Insert: {
          calculated_at?: string | null
          e_co2_reduction?: number | null
          e_food_waste_reduction?: number | null
          e_paper_digital_pct?: number | null
          e_score?: number | null
          e_transport_efficiency?: number | null
          esg_level?: string | null
          esg_total?: number | null
          g_audit_compliance?: number | null
          g_data_quality?: number | null
          g_educacenso_completion?: number | null
          g_financial_transparency?: number | null
          g_lgpd_compliance?: number | null
          g_score?: number | null
          id?: string
          month?: number | null
          s_active_search_resolved?: number | null
          s_attendance_rate?: number | null
          s_family_engagement?: number | null
          s_inclusion_pcd?: number | null
          s_meal_coverage?: number | null
          s_score?: number | null
          s_uniform_coverage?: number | null
          school_id?: string | null
          year?: number | null
        }
        Update: {
          calculated_at?: string | null
          e_co2_reduction?: number | null
          e_food_waste_reduction?: number | null
          e_paper_digital_pct?: number | null
          e_score?: number | null
          e_transport_efficiency?: number | null
          esg_level?: string | null
          esg_total?: number | null
          g_audit_compliance?: number | null
          g_data_quality?: number | null
          g_educacenso_completion?: number | null
          g_financial_transparency?: number | null
          g_lgpd_compliance?: number | null
          g_score?: number | null
          id?: string
          month?: number | null
          s_active_search_resolved?: number | null
          s_attendance_rate?: number | null
          s_family_engagement?: number | null
          s_inclusion_pcd?: number | null
          s_meal_coverage?: number | null
          s_score?: number | null
          s_uniform_coverage?: number | null
          school_id?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "esg_scores_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluation_configs: {
        Row: {
          created_at: string | null
          education_level: string
          evaluation_type: string
          formula_type: string | null
          has_recovery: boolean | null
          id: string
          is_active: boolean | null
          max_dependencies: number | null
          min_frequency_pct: number | null
          num_periods: number | null
          passing_grade: number | null
          period_names: string[] | null
          period_weights: number[] | null
          recovery_replaces: boolean | null
          school_id: string | null
        }
        Insert: {
          created_at?: string | null
          education_level: string
          evaluation_type?: string
          formula_type?: string | null
          has_recovery?: boolean | null
          id?: string
          is_active?: boolean | null
          max_dependencies?: number | null
          min_frequency_pct?: number | null
          num_periods?: number | null
          passing_grade?: number | null
          period_names?: string[] | null
          period_weights?: number[] | null
          recovery_replaces?: boolean | null
          school_id?: string | null
        }
        Update: {
          created_at?: string | null
          education_level?: string
          evaluation_type?: string
          formula_type?: string | null
          has_recovery?: boolean | null
          id?: string
          is_active?: boolean | null
          max_dependencies?: number | null
          min_frequency_pct?: number | null
          num_periods?: number | null
          passing_grade?: number | null
          period_names?: string[] | null
          period_weights?: number[] | null
          recovery_replaces?: boolean | null
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluation_configs_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_quotes: {
        Row: {
          created_at: string | null
          expense_id: string
          file_url: string | null
          id: string
          quote_value: number
          supplier_name: string
        }
        Insert: {
          created_at?: string | null
          expense_id: string
          file_url?: string | null
          id?: string
          quote_value?: number
          supplier_name: string
        }
        Update: {
          created_at?: string | null
          expense_id?: string
          file_url?: string | null
          id?: string
          quote_value?: number
          supplier_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_quotes_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string | null
          date: string
          description: string
          id: string
          invoice_file_url: string | null
          invoice_number: string | null
          observations: string | null
          program_id: string | null
          status: string
          supplier: string | null
        }
        Insert: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          date?: string
          description: string
          id?: string
          invoice_file_url?: string | null
          invoice_number?: string | null
          observations?: string | null
          program_id?: string | null
          status?: string
          supplier?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          date?: string
          description?: string
          id?: string
          invoice_file_url?: string | null
          invoice_number?: string | null
          observations?: string | null
          program_id?: string | null
          status?: string
          supplier?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "budget_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      federal_programs_tracking: {
        Row: {
          category: string
          deadline: string | null
          estimated_value: number | null
          has_joined: boolean | null
          id: string
          is_eligible: boolean | null
          notes: string | null
          program_code: string | null
          program_name: string
          school_year: number | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          category: string
          deadline?: string | null
          estimated_value?: number | null
          has_joined?: boolean | null
          id?: string
          is_eligible?: boolean | null
          notes?: string | null
          program_code?: string | null
          program_name: string
          school_year?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          deadline?: string | null
          estimated_value?: number | null
          has_joined?: boolean | null
          id?: string
          is_eligible?: boolean | null
          notes?: string | null
          program_code?: string | null
          program_name?: string
          school_year?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      gov_api_config: {
        Row: {
          api_label: string
          api_name: string
          api_url: string
          client_id: string | null
          created_at: string | null
          enabled: boolean | null
          id: string
          last_test_status: string | null
          last_tested_at: string | null
          token_url: string
          updated_at: string | null
          vault_secret_id: string | null
        }
        Insert: {
          api_label: string
          api_name: string
          api_url: string
          client_id?: string | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          last_test_status?: string | null
          last_tested_at?: string | null
          token_url?: string
          updated_at?: string | null
          vault_secret_id?: string | null
        }
        Update: {
          api_label?: string
          api_name?: string
          api_url?: string
          client_id?: string | null
          created_at?: string | null
          enabled?: boolean | null
          id?: string
          last_test_status?: string | null
          last_tested_at?: string | null
          token_url?: string
          updated_at?: string | null
          vault_secret_id?: string | null
        }
        Relationships: []
      }
      gov_api_logs: {
        Row: {
          api_name: string
          created_at: string | null
          endpoint: string | null
          error_message: string | null
          id: string
          request_hash: string | null
          response_time_ms: number | null
          status_code: number | null
          success: boolean | null
          user_id: string | null
        }
        Insert: {
          api_name: string
          created_at?: string | null
          endpoint?: string | null
          error_message?: string | null
          id?: string
          request_hash?: string | null
          response_time_ms?: number | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
        }
        Update: {
          api_name?: string
          created_at?: string | null
          endpoint?: string | null
          error_message?: string | null
          id?: string
          request_hash?: string | null
          response_time_ms?: number | null
          status_code?: number | null
          success?: boolean | null
          user_id?: string | null
        }
        Relationships: []
      }
      govbr_auth_states: {
        Row: {
          created_at: string
          id: string
          state: string
          used: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          state: string
          used?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          state?: string
          used?: boolean
        }
        Relationships: []
      }
      grades: {
        Row: {
          class_id: string
          created_at: string | null
          evaluation_period: string
          final_grade: number | null
          final_status: string | null
          grade_concept: string | null
          grade_descriptive: string | null
          grade_value: number | null
          id: string
          recovery_grade: number | null
          student_id: string
          subject_id: string
          teacher_id: string | null
        }
        Insert: {
          class_id: string
          created_at?: string | null
          evaluation_period: string
          final_grade?: number | null
          final_status?: string | null
          grade_concept?: string | null
          grade_descriptive?: string | null
          grade_value?: number | null
          id?: string
          recovery_grade?: number | null
          student_id: string
          subject_id: string
          teacher_id?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string | null
          evaluation_period?: string
          final_grade?: number | null
          final_status?: string | null
          grade_concept?: string | null
          grade_descriptive?: string | null
          grade_value?: number | null
          id?: string
          recovery_grade?: number | null
          student_id?: string
          subject_id?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grades_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grades_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      ideb_goals: {
        Row: {
          actual_result: number | null
          created_at: string | null
          created_by: string | null
          education_level: string
          entity_name: string
          entity_type: string
          id: string
          inep_code: string | null
          notes: string | null
          previous_result: number | null
          projected_goal: number | null
          source: string | null
          year: number
        }
        Insert: {
          actual_result?: number | null
          created_at?: string | null
          created_by?: string | null
          education_level: string
          entity_name: string
          entity_type?: string
          id?: string
          inep_code?: string | null
          notes?: string | null
          previous_result?: number | null
          projected_goal?: number | null
          source?: string | null
          year: number
        }
        Update: {
          actual_result?: number | null
          created_at?: string | null
          created_by?: string | null
          education_level?: string
          entity_name?: string
          entity_type?: string
          id?: string
          inep_code?: string | null
          notes?: string | null
          previous_result?: number | null
          projected_goal?: number | null
          source?: string | null
          year?: number
        }
        Relationships: []
      }
      inclusion_metrics: {
        Row: {
          aee_attendance_rate: number | null
          aee_sessions_month: number | null
          avg_attendance_non_pcd: number | null
          avg_attendance_pcd: number | null
          calculated_at: string | null
          id: string
          inclusion_score: number | null
          month: number | null
          pcd_with_pei: number | null
          pcd_without_pei: number | null
          pei_goals_achieved: number | null
          pei_goals_total: number | null
          school_id: string | null
          tea_with_mediator: number | null
          tea_without_mediator: number | null
          total_students_aee: number | null
          total_students_pcd: number | null
          total_students_tea: number | null
          year: number | null
        }
        Insert: {
          aee_attendance_rate?: number | null
          aee_sessions_month?: number | null
          avg_attendance_non_pcd?: number | null
          avg_attendance_pcd?: number | null
          calculated_at?: string | null
          id?: string
          inclusion_score?: number | null
          month?: number | null
          pcd_with_pei?: number | null
          pcd_without_pei?: number | null
          pei_goals_achieved?: number | null
          pei_goals_total?: number | null
          school_id?: string | null
          tea_with_mediator?: number | null
          tea_without_mediator?: number | null
          total_students_aee?: number | null
          total_students_pcd?: number | null
          total_students_tea?: number | null
          year?: number | null
        }
        Update: {
          aee_attendance_rate?: number | null
          aee_sessions_month?: number | null
          avg_attendance_non_pcd?: number | null
          avg_attendance_pcd?: number | null
          calculated_at?: string | null
          id?: string
          inclusion_score?: number | null
          month?: number | null
          pcd_with_pei?: number | null
          pcd_without_pei?: number | null
          pei_goals_achieved?: number | null
          pei_goals_total?: number | null
          school_id?: string | null
          tea_with_mediator?: number | null
          tea_without_mediator?: number | null
          total_students_aee?: number | null
          total_students_pcd?: number | null
          total_students_tea?: number | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inclusion_metrics_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredient_co2_factors: {
        Row: {
          category: string | null
          co2_per_kg: number
          id: string
          ingredient_name: string
        }
        Insert: {
          category?: string | null
          co2_per_kg?: number
          id?: string
          ingredient_name: string
        }
        Update: {
          category?: string | null
          co2_per_kg?: number
          id?: string
          ingredient_name?: string
        }
        Relationships: []
      }
      investment_potential_config: {
        Row: {
          academic_year: number
          contract_cost: number | null
          created_at: string | null
          factor_aee_dupla: number | null
          factor_creche_integral: number | null
          factor_creche_parcial: number | null
          factor_educacao_especial: number | null
          factor_eja: number | null
          factor_fund_finais_integral: number | null
          factor_fund_finais_parcial: number | null
          factor_fund_iniciais_integral: number | null
          factor_fund_iniciais_parcial: number | null
          factor_pre_escola_integral: number | null
          factor_pre_escola_parcial: number | null
          id: string
          multiplier_ept: number | null
          multiplier_indigena_quilombola: number | null
          multiplier_rural: number | null
          pdde_basico_per_student: number | null
          pdde_equidade_campo: number | null
          pdde_equidade_srm: number | null
          pnae_aee: number | null
          pnae_creche: number | null
          pnae_dias_letivos: number | null
          pnae_eja: number | null
          pnae_fundamental: number | null
          pnae_indigena_quilombola: number | null
          pnae_integral: number | null
          pnae_pre_escola: number | null
          updated_at: string | null
          vaaf_min: number | null
          vaar_estimated_total: number | null
          vaat_min: number | null
        }
        Insert: {
          academic_year?: number
          contract_cost?: number | null
          created_at?: string | null
          factor_aee_dupla?: number | null
          factor_creche_integral?: number | null
          factor_creche_parcial?: number | null
          factor_educacao_especial?: number | null
          factor_eja?: number | null
          factor_fund_finais_integral?: number | null
          factor_fund_finais_parcial?: number | null
          factor_fund_iniciais_integral?: number | null
          factor_fund_iniciais_parcial?: number | null
          factor_pre_escola_integral?: number | null
          factor_pre_escola_parcial?: number | null
          id?: string
          multiplier_ept?: number | null
          multiplier_indigena_quilombola?: number | null
          multiplier_rural?: number | null
          pdde_basico_per_student?: number | null
          pdde_equidade_campo?: number | null
          pdde_equidade_srm?: number | null
          pnae_aee?: number | null
          pnae_creche?: number | null
          pnae_dias_letivos?: number | null
          pnae_eja?: number | null
          pnae_fundamental?: number | null
          pnae_indigena_quilombola?: number | null
          pnae_integral?: number | null
          pnae_pre_escola?: number | null
          updated_at?: string | null
          vaaf_min?: number | null
          vaar_estimated_total?: number | null
          vaat_min?: number | null
        }
        Update: {
          academic_year?: number
          contract_cost?: number | null
          created_at?: string | null
          factor_aee_dupla?: number | null
          factor_creche_integral?: number | null
          factor_creche_parcial?: number | null
          factor_educacao_especial?: number | null
          factor_eja?: number | null
          factor_fund_finais_integral?: number | null
          factor_fund_finais_parcial?: number | null
          factor_fund_iniciais_integral?: number | null
          factor_fund_iniciais_parcial?: number | null
          factor_pre_escola_integral?: number | null
          factor_pre_escola_parcial?: number | null
          id?: string
          multiplier_ept?: number | null
          multiplier_indigena_quilombola?: number | null
          multiplier_rural?: number | null
          pdde_basico_per_student?: number | null
          pdde_equidade_campo?: number | null
          pdde_equidade_srm?: number | null
          pnae_aee?: number | null
          pnae_creche?: number | null
          pnae_dias_letivos?: number | null
          pnae_eja?: number | null
          pnae_fundamental?: number | null
          pnae_indigena_quilombola?: number | null
          pnae_integral?: number | null
          pnae_pre_escola?: number | null
          updated_at?: string | null
          vaaf_min?: number | null
          vaar_estimated_total?: number | null
          vaat_min?: number | null
        }
        Relationships: []
      }
      kitchen_meal_deliveries: {
        Row: {
          created_at: string | null
          delivery_co2_kg: number | null
          delivery_date: string
          delivery_distance_km: number | null
          delivery_vehicle_type: string | null
          id: string
          kitchen_id: string | null
          meal_type: string | null
          meals_consumed: number | null
          meals_delivered: number
          meals_ordered: number
          meals_wasted: number | null
          observations: string | null
          packaging_co2_kg: number | null
          packaging_quality: string | null
          packaging_type: string | null
          registered_by: string | null
          school_id: string | null
          taste_rating: number | null
          temperature_check: boolean | null
          total_co2_kg: number | null
          waste_co2_kg: number | null
        }
        Insert: {
          created_at?: string | null
          delivery_co2_kg?: number | null
          delivery_date?: string
          delivery_distance_km?: number | null
          delivery_vehicle_type?: string | null
          id?: string
          kitchen_id?: string | null
          meal_type?: string | null
          meals_consumed?: number | null
          meals_delivered?: number
          meals_ordered?: number
          meals_wasted?: number | null
          observations?: string | null
          packaging_co2_kg?: number | null
          packaging_quality?: string | null
          packaging_type?: string | null
          registered_by?: string | null
          school_id?: string | null
          taste_rating?: number | null
          temperature_check?: boolean | null
          total_co2_kg?: number | null
          waste_co2_kg?: number | null
        }
        Update: {
          created_at?: string | null
          delivery_co2_kg?: number | null
          delivery_date?: string
          delivery_distance_km?: number | null
          delivery_vehicle_type?: string | null
          id?: string
          kitchen_id?: string | null
          meal_type?: string | null
          meals_consumed?: number | null
          meals_delivered?: number
          meals_ordered?: number
          meals_wasted?: number | null
          observations?: string | null
          packaging_co2_kg?: number | null
          packaging_quality?: string | null
          packaging_type?: string | null
          registered_by?: string | null
          school_id?: string | null
          taste_rating?: number | null
          temperature_check?: boolean | null
          total_co2_kg?: number | null
          waste_co2_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kitchen_meal_deliveries_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: false
            referencedRelation: "outsourced_kitchens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kitchen_meal_deliveries_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_base_articles: {
        Row: {
          category: string
          content: string
          created_at: string | null
          id: string
          is_active: boolean | null
          legal_reference: string | null
          sort_order: number | null
          subcategory: string | null
          tags: string[] | null
          target_roles: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string
          content: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          legal_reference?: string | null
          sort_order?: number | null
          subcategory?: string | null
          tags?: string[] | null
          target_roles?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          content?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          legal_reference?: string | null
          sort_order?: number | null
          subcategory?: string | null
          tags?: string[] | null
          target_roles?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      landing_page_config: {
        Row: {
          footer_text: string | null
          hero_description: string | null
          hero_gradient_end: string | null
          hero_gradient_start: string | null
          hero_image_url: string | null
          hero_logo_url: string | null
          hero_subtitle: string | null
          hero_title: string | null
          id: string
          info_cards: Json | null
          motivational_subtext: string | null
          motivational_text: string | null
          page_key: string
          sections: Json | null
          timeline_steps: Json | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          footer_text?: string | null
          hero_description?: string | null
          hero_gradient_end?: string | null
          hero_gradient_start?: string | null
          hero_image_url?: string | null
          hero_logo_url?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          info_cards?: Json | null
          motivational_subtext?: string | null
          motivational_text?: string | null
          page_key: string
          sections?: Json | null
          timeline_steps?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          footer_text?: string | null
          hero_description?: string | null
          hero_gradient_end?: string | null
          hero_gradient_start?: string | null
          hero_image_url?: string | null
          hero_logo_url?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          id?: string
          info_cards?: Json | null
          motivational_subtext?: string | null
          motivational_text?: string | null
          page_key?: string
          sections?: Json | null
          timeline_steps?: Json | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      lesson_modules: {
        Row: {
          class_id: string | null
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          id: string
          is_published: boolean | null
          subject_id: string | null
          teacher_id: string | null
          title: string
        }
        Insert: {
          class_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean | null
          subject_id?: string | null
          teacher_id?: string | null
          title: string
        }
        Update: {
          class_id?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_published?: boolean | null
          subject_id?: string | null
          teacher_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_modules_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_modules_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_modules_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_plans: {
        Row: {
          academic_year: number | null
          bncc_computing_aligned: boolean | null
          bncc_skill_ids: string[] | null
          bncc_skills: string[] | null
          cieb_skill_codes: string[] | null
          class_id: string | null
          content: string | null
          created_at: string | null
          evaluation: string | null
          id: string
          methodology: string | null
          objectives: string | null
          plan_date: string
          resources: string | null
          school_id: string | null
          status: string | null
          subject_id: string | null
          teacher_id: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          academic_year?: number | null
          bncc_computing_aligned?: boolean | null
          bncc_skill_ids?: string[] | null
          bncc_skills?: string[] | null
          cieb_skill_codes?: string[] | null
          class_id?: string | null
          content?: string | null
          created_at?: string | null
          evaluation?: string | null
          id?: string
          methodology?: string | null
          objectives?: string | null
          plan_date?: string
          resources?: string | null
          school_id?: string | null
          status?: string | null
          subject_id?: string | null
          teacher_id?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: number | null
          bncc_computing_aligned?: boolean | null
          bncc_skill_ids?: string[] | null
          bncc_skills?: string[] | null
          cieb_skill_codes?: string[] | null
          class_id?: string | null
          content?: string | null
          created_at?: string | null
          evaluation?: string | null
          id?: string
          methodology?: string | null
          objectives?: string | null
          plan_date?: string
          resources?: string | null
          school_id?: string | null
          status?: string | null
          subject_id?: string | null
          teacher_id?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_plans_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_plans_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          last_accessed_at: string | null
          lesson_id: string
          status: string | null
          student_id: string
          watched_seconds: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          lesson_id: string
          status?: string | null
          student_id: string
          watched_seconds?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          last_accessed_at?: string | null
          lesson_id?: string
          status?: string | null
          student_id?: string
          watched_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "remote_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      lgpd_data_mapping: {
        Row: {
          column_name: string
          created_at: string | null
          created_by: string | null
          data_category: string
          data_subjects: string
          id: string
          is_sensitive: boolean | null
          legal_basis: string
          notes: string | null
          protection_measures: string | null
          purpose: string | null
          retention_period: string | null
          shared_with: string | null
          table_name: string
          updated_at: string | null
        }
        Insert: {
          column_name: string
          created_at?: string | null
          created_by?: string | null
          data_category?: string
          data_subjects?: string
          id?: string
          is_sensitive?: boolean | null
          legal_basis?: string
          notes?: string | null
          protection_measures?: string | null
          purpose?: string | null
          retention_period?: string | null
          shared_with?: string | null
          table_name: string
          updated_at?: string | null
        }
        Update: {
          column_name?: string
          created_at?: string | null
          created_by?: string | null
          data_category?: string
          data_subjects?: string
          id?: string
          is_sensitive?: boolean | null
          legal_basis?: string
          notes?: string | null
          protection_measures?: string | null
          purpose?: string | null
          retention_period?: string | null
          shared_with?: string | null
          table_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      lgpd_incidents: {
        Row: {
          affected_count: number | null
          affected_data: string | null
          closed_at: string | null
          created_at: string | null
          created_by: string | null
          description: string
          detected_at: string | null
          id: string
          incident_type: string
          mitigation_actions: string | null
          reported_at: string | null
          reported_to_anpd: boolean | null
          severity: string
          status: string | null
        }
        Insert: {
          affected_count?: number | null
          affected_data?: string | null
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description: string
          detected_at?: string | null
          id?: string
          incident_type?: string
          mitigation_actions?: string | null
          reported_at?: string | null
          reported_to_anpd?: boolean | null
          severity?: string
          status?: string | null
        }
        Update: {
          affected_count?: number | null
          affected_data?: string | null
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string
          detected_at?: string | null
          id?: string
          incident_type?: string
          mitigation_actions?: string | null
          reported_at?: string | null
          reported_to_anpd?: boolean | null
          severity?: string
          status?: string | null
        }
        Relationships: []
      }
      lgpd_processing_activities: {
        Row: {
          activity_name: string
          created_at: string | null
          created_by: string | null
          data_category: string
          data_subjects: string
          description: string | null
          dpo_review_date: string | null
          id: string
          international_transfer: boolean | null
          legal_basis: string
          purpose: string
          retention_period: string | null
          risk_level: string | null
          safeguards: string | null
          shared_with: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          activity_name: string
          created_at?: string | null
          created_by?: string | null
          data_category?: string
          data_subjects?: string
          description?: string | null
          dpo_review_date?: string | null
          id?: string
          international_transfer?: boolean | null
          legal_basis?: string
          purpose: string
          retention_period?: string | null
          risk_level?: string | null
          safeguards?: string | null
          shared_with?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          activity_name?: string
          created_at?: string | null
          created_by?: string | null
          data_category?: string
          data_subjects?: string
          description?: string | null
          dpo_review_date?: string | null
          id?: string
          international_transfer?: boolean | null
          legal_basis?: string
          purpose?: string
          retention_period?: string | null
          risk_level?: string | null
          safeguards?: string | null
          shared_with?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      library_books: {
        Row: {
          author: string | null
          available_copies: number
          avg_rating: number | null
          category: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          isbn: string | null
          rating_count: number | null
          school_id: string | null
          title: string
          total_copies: number
        }
        Insert: {
          author?: string | null
          available_copies?: number
          avg_rating?: number | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          isbn?: string | null
          rating_count?: number | null
          school_id?: string | null
          title: string
          total_copies?: number
        }
        Update: {
          author?: string | null
          available_copies?: number
          avg_rating?: number | null
          category?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          isbn?: string | null
          rating_count?: number | null
          school_id?: string | null
          title?: string
          total_copies?: number
        }
        Relationships: [
          {
            foreignKeyName: "library_books_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      library_loans: {
        Row: {
          book_id: string | null
          created_at: string | null
          due_date: string
          id: string
          loan_date: string
          rating: number | null
          return_date: string | null
          review: string | null
          school_id: string | null
          status: string | null
          student_id: string | null
        }
        Insert: {
          book_id?: string | null
          created_at?: string | null
          due_date?: string
          id?: string
          loan_date?: string
          rating?: number | null
          return_date?: string | null
          review?: string | null
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Update: {
          book_id?: string | null
          created_at?: string | null
          due_date?: string
          id?: string
          loan_date?: string
          rating?: number | null
          return_date?: string | null
          review?: string | null
          school_id?: string | null
          status?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "library_loans_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_loans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      library_reservations: {
        Row: {
          book_id: string
          created_at: string | null
          expires_at: string | null
          id: string
          notified_at: string | null
          school_id: string
          status: string
          student_id: string
        }
        Insert: {
          book_id: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          notified_at?: string | null
          school_id: string
          status?: string
          student_id: string
        }
        Update: {
          book_id?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          notified_at?: string | null
          school_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_reservations_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "library_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_reservations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_reservations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      login_history: {
        Row: {
          email: string | null
          failure_reason: string | null
          id: string
          ip_address: string | null
          login_at: string | null
          success: boolean | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          email?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          login_at?: string | null
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          email?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: string | null
          login_at?: string | null
          success?: boolean | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "login_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_acceptability_tests: {
        Row: {
          acceptance_index: number | null
          adorei: number
          class_id: string | null
          created_at: string | null
          created_by: string | null
          detestei: number
          gostei: number
          id: string
          indiferente: number
          nao_gostei: number
          preparation_name: string
          school_id: string
          status: string | null
          test_date: string
        }
        Insert: {
          acceptance_index?: number | null
          adorei?: number
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          detestei?: number
          gostei?: number
          id?: string
          indiferente?: number
          nao_gostei?: number
          preparation_name: string
          school_id: string
          status?: string | null
          test_date?: string
        }
        Update: {
          acceptance_index?: number | null
          adorei?: number
          class_id?: string | null
          created_at?: string | null
          created_by?: string | null
          detestei?: number
          gostei?: number
          id?: string
          indiferente?: number
          nao_gostei?: number
          preparation_name?: string
          school_id?: string
          status?: string | null
          test_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_acceptability_tests_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_acceptability_tests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_inventory: {
        Row: {
          category: string | null
          created_at: string | null
          expiration_date: string | null
          id: string
          is_family_agriculture: boolean | null
          item_name: string
          min_quantity: number
          quantity: number
          school_id: string
          unit: string
          unit_cost: number | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          expiration_date?: string | null
          id?: string
          is_family_agriculture?: boolean | null
          item_name: string
          min_quantity?: number
          quantity?: number
          school_id: string
          unit?: string
          unit_cost?: number | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          expiration_date?: string | null
          id?: string
          is_family_agriculture?: boolean | null
          item_name?: string
          min_quantity?: number
          quantity?: number
          school_id?: string
          unit?: string
          unit_cost?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meal_inventory_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_menu_items: {
        Row: {
          academic_year: number
          created_at: string | null
          created_by: string | null
          day_of_week: number
          description: string
          id: string
          meal_type: string
          school_id: string
          shift: string | null
          week_start_date: string
        }
        Insert: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          day_of_week: number
          description: string
          id?: string
          meal_type?: string
          school_id: string
          shift?: string | null
          week_start_date: string
        }
        Update: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          day_of_week?: number
          description?: string
          id?: string
          meal_type?: string
          school_id?: string
          shift?: string | null
          week_start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_menu_items_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_recipe_ingredients: {
        Row: {
          calories: number | null
          carbs_g: number | null
          category: string | null
          co2_per_kg: number | null
          co2_total: number | null
          fat_g: number | null
          id: string
          ingredient_name: string
          per_capita_quantity: number | null
          protein_g: number | null
          quantity: number
          recipe_id: string
          unit: string
        }
        Insert: {
          calories?: number | null
          carbs_g?: number | null
          category?: string | null
          co2_per_kg?: number | null
          co2_total?: number | null
          fat_g?: number | null
          id?: string
          ingredient_name: string
          per_capita_quantity?: number | null
          protein_g?: number | null
          quantity?: number
          recipe_id: string
          unit?: string
        }
        Update: {
          calories?: number | null
          carbs_g?: number | null
          category?: string | null
          co2_per_kg?: number | null
          co2_total?: number | null
          fat_g?: number | null
          id?: string
          ingredient_name?: string
          per_capita_quantity?: number | null
          protein_g?: number | null
          quantity?: number
          recipe_id?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "meal_recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_recipes: {
        Row: {
          category: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          name: string
          observations: string | null
          preparation_method: string | null
          school_id: string | null
          servings: number
          total_calories: number | null
          total_co2_kg: number | null
        }
        Insert: {
          category?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          observations?: string | null
          preparation_method?: string | null
          school_id?: string | null
          servings?: number
          total_calories?: number | null
          total_co2_kg?: number | null
        }
        Update: {
          category?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          observations?: string | null
          preparation_method?: string | null
          school_id?: string | null
          servings?: number
          total_calories?: number | null
          total_co2_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meal_recipes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_servings: {
        Row: {
          created_at: string | null
          created_by: string | null
          date: string
          id: string
          meal_type: string
          observations: string | null
          school_id: string
          shift: string | null
          students_served: number
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          date?: string
          id?: string
          meal_type?: string
          observations?: string | null
          school_id: string
          shift?: string | null
          students_served?: number
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          date?: string
          id?: string
          meal_type?: string
          observations?: string | null
          school_id?: string
          shift?: string | null
          students_served?: number
        }
        Relationships: [
          {
            foreignKeyName: "meal_servings_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_stock_movements: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          inventory_item_id: string
          movement_type: string
          quantity: number
          reason: string | null
          school_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          inventory_item_id: string
          movement_type?: string
          quantity?: number
          reason?: string | null
          school_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          inventory_item_id?: string
          movement_type?: string
          quantity?: number
          reason?: string | null
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_stock_movements_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "meal_inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_stock_movements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      mec_education_stages: {
        Row: {
          code: number
          level: string
          name: string
        }
        Insert: {
          code: number
          level: string
          name: string
        }
        Update: {
          code?: number
          level?: string
          name?: string
        }
        Relationships: []
      }
      mec_export_queue: {
        Row: {
          created_at: string | null
          id: string
          is_valid: boolean | null
          mec_response: Json | null
          operation: string
          payload: Json
          record_id: string
          record_type: string
          status: string | null
          sync_log_id: string | null
          validation_errors: Json | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_valid?: boolean | null
          mec_response?: Json | null
          operation: string
          payload?: Json
          record_id: string
          record_type: string
          status?: string | null
          sync_log_id?: string | null
          validation_errors?: Json | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_valid?: boolean | null
          mec_response?: Json | null
          operation?: string
          payload?: Json
          record_id?: string
          record_type?: string
          status?: string | null
          sync_log_id?: string | null
          validation_errors?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "mec_export_queue_sync_log_id_fkey"
            columns: ["sync_log_id"]
            isOneToOne: false
            referencedRelation: "mec_sync_log"
            referencedColumns: ["id"]
          },
        ]
      }
      mec_integration_config: {
        Row: {
          api_base_url: string
          created_at: string | null
          environment: string
          id: string
          is_active: boolean | null
          last_sync: string | null
          municipality_code: string
          municipality_name: string
          operator_cpf: string | null
          operator_email: string | null
          operator_name: string | null
          state_code: string
          updated_at: string | null
        }
        Insert: {
          api_base_url?: string
          created_at?: string | null
          environment?: string
          id?: string
          is_active?: boolean | null
          last_sync?: string | null
          municipality_code?: string
          municipality_name?: string
          operator_cpf?: string | null
          operator_email?: string | null
          operator_name?: string | null
          state_code?: string
          updated_at?: string | null
        }
        Update: {
          api_base_url?: string
          created_at?: string | null
          environment?: string
          id?: string
          is_active?: boolean | null
          last_sync?: string | null
          municipality_code?: string
          municipality_name?: string
          operator_cpf?: string | null
          operator_email?: string | null
          operator_name?: string | null
          state_code?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      mec_sync_log: {
        Row: {
          completed_at: string | null
          environment: string
          error_count: number | null
          errors: Json | null
          id: string
          initiated_by: string | null
          response_data: Json | null
          started_at: string | null
          status: string | null
          success_count: number | null
          sync_type: string
          total_records: number | null
        }
        Insert: {
          completed_at?: string | null
          environment?: string
          error_count?: number | null
          errors?: Json | null
          id?: string
          initiated_by?: string | null
          response_data?: Json | null
          started_at?: string | null
          status?: string | null
          success_count?: number | null
          sync_type: string
          total_records?: number | null
        }
        Update: {
          completed_at?: string | null
          environment?: string
          error_count?: number | null
          errors?: Json | null
          id?: string
          initiated_by?: string | null
          response_data?: Json | null
          started_at?: string | null
          status?: string | null
          success_count?: number | null
          sync_type?: string
          total_records?: number | null
        }
        Relationships: []
      }
      mental_health_law_compliance: {
        Row: {
          created_at: string | null
          evidence_note: string | null
          id: string
          law_key: string
          obligation_key: string
          obligation_label: string
          responsible_name: string | null
          school_id: string
          status: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          evidence_note?: string | null
          id?: string
          law_key: string
          obligation_key: string
          obligation_label: string
          responsible_name?: string | null
          school_id: string
          status?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          evidence_note?: string | null
          id?: string
          law_key?: string
          obligation_key?: string
          obligation_label?: string
          responsible_name?: string | null
          school_id?: string
          status?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mental_health_law_compliance_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      mental_health_referrals: {
        Row: {
          created_at: string | null
          external_professional: string | null
          external_protocol: string | null
          external_unit: string | null
          feedback_notes: string | null
          follow_up_date: string | null
          id: string
          priority: string
          referral_type: string
          referred_at: string | null
          referred_by: string | null
          return_date: string | null
          school_id: string
          screening_id: string | null
          status: string
          student_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          external_professional?: string | null
          external_protocol?: string | null
          external_unit?: string | null
          feedback_notes?: string | null
          follow_up_date?: string | null
          id?: string
          priority?: string
          referral_type: string
          referred_at?: string | null
          referred_by?: string | null
          return_date?: string | null
          school_id: string
          screening_id?: string | null
          status?: string
          student_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          external_professional?: string | null
          external_protocol?: string | null
          external_unit?: string | null
          feedback_notes?: string | null
          follow_up_date?: string | null
          id?: string
          priority?: string
          referral_type?: string
          referred_at?: string | null
          referred_by?: string | null
          return_date?: string | null
          school_id?: string
          screening_id?: string | null
          status?: string
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mental_health_referrals_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mental_health_referrals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mental_health_referrals_screening_id_fkey"
            columns: ["screening_id"]
            isOneToOne: false
            referencedRelation: "mental_health_screenings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mental_health_referrals_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      mental_health_screenings: {
        Row: {
          academic_decline: boolean | null
          academic_year: number
          anxiety_signs: boolean | null
          appetite_changes: boolean | null
          bullying_aggressor: boolean | null
          bullying_victim: boolean | null
          created_at: string | null
          depression_signs: boolean | null
          family_conflict: boolean | null
          id: string
          observations: string | null
          referral_needed: boolean | null
          risk_level: string
          school_id: string
          screened_by: string | null
          screening_date: string
          self_harm_signs: boolean | null
          sleep_issues: boolean | null
          social_isolation: boolean | null
          student_id: string
          substance_use: boolean | null
          suicidal_ideation: boolean | null
          updated_at: string | null
        }
        Insert: {
          academic_decline?: boolean | null
          academic_year?: number
          anxiety_signs?: boolean | null
          appetite_changes?: boolean | null
          bullying_aggressor?: boolean | null
          bullying_victim?: boolean | null
          created_at?: string | null
          depression_signs?: boolean | null
          family_conflict?: boolean | null
          id?: string
          observations?: string | null
          referral_needed?: boolean | null
          risk_level?: string
          school_id: string
          screened_by?: string | null
          screening_date?: string
          self_harm_signs?: boolean | null
          sleep_issues?: boolean | null
          social_isolation?: boolean | null
          student_id: string
          substance_use?: boolean | null
          suicidal_ideation?: boolean | null
          updated_at?: string | null
        }
        Update: {
          academic_decline?: boolean | null
          academic_year?: number
          anxiety_signs?: boolean | null
          appetite_changes?: boolean | null
          bullying_aggressor?: boolean | null
          bullying_victim?: boolean | null
          created_at?: string | null
          depression_signs?: boolean | null
          family_conflict?: boolean | null
          id?: string
          observations?: string | null
          referral_needed?: boolean | null
          risk_level?: string
          school_id?: string
          screened_by?: string | null
          screening_date?: string
          self_harm_signs?: boolean | null
          sleep_issues?: boolean | null
          social_isolation?: boolean | null
          student_id?: string
          substance_use?: boolean | null
          suicidal_ideation?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mental_health_screenings_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mental_health_screenings_screened_by_fkey"
            columns: ["screened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mental_health_screenings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      mental_health_seal_criteria: {
        Row: {
          academic_year: number
          anti_bullying_program: boolean | null
          evaluated_at: string | null
          has_pse_partnership: boolean | null
          has_psychologist: boolean | null
          has_raps_protocol: boolean | null
          has_social_worker: boolean | null
          id: string
          psychologist_ratio: number | null
          referral_resolution_pct: number | null
          school_id: string
          screening_coverage_pct: number | null
          seal_eligible: boolean | null
          seal_score: number | null
          teacher_training_hours: number | null
        }
        Insert: {
          academic_year?: number
          anti_bullying_program?: boolean | null
          evaluated_at?: string | null
          has_pse_partnership?: boolean | null
          has_psychologist?: boolean | null
          has_raps_protocol?: boolean | null
          has_social_worker?: boolean | null
          id?: string
          psychologist_ratio?: number | null
          referral_resolution_pct?: number | null
          school_id: string
          screening_coverage_pct?: number | null
          seal_eligible?: boolean | null
          seal_score?: number | null
          teacher_training_hours?: number | null
        }
        Update: {
          academic_year?: number
          anti_bullying_program?: boolean | null
          evaluated_at?: string | null
          has_pse_partnership?: boolean | null
          has_psychologist?: boolean | null
          has_raps_protocol?: boolean | null
          has_social_worker?: boolean | null
          id?: string
          psychologist_ratio?: number | null
          referral_resolution_pct?: number | null
          school_id?: string
          screening_coverage_pct?: number | null
          seal_eligible?: boolean | null
          seal_score?: number | null
          teacher_training_hours?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mental_health_seal_criteria_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      microdados_imports: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_rows: number | null
          errors: Json | null
          file_name: string
          id: string
          import_type: string
          imported_by: string | null
          imported_rows: number | null
          started_at: string | null
          status: string | null
          total_rows: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_rows?: number | null
          errors?: Json | null
          file_name: string
          id?: string
          import_type: string
          imported_by?: string | null
          imported_rows?: number | null
          started_at?: string | null
          status?: string | null
          total_rows?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_rows?: number | null
          errors?: Json | null
          file_name?: string
          id?: string
          import_type?: string
          imported_by?: string | null
          imported_rows?: number | null
          started_at?: string | null
          status?: string | null
          total_rows?: number | null
        }
        Relationships: []
      }
      municipal_institution_config: {
        Row: {
          address: string | null
          city: string | null
          cnpj: string | null
          coat_of_arms_url: string | null
          confidentiality_seal_url: string | null
          created_at: string | null
          digital_certificate_info: Json | null
          email: string | null
          id: string
          logo_url: string | null
          mayor_name: string | null
          municipality_name: string
          phone: string | null
          secretary_name: string | null
          secretary_title: string | null
          state: string | null
          updated_at: string | null
          watermark_url: string | null
          website: string | null
          zip_code: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          cnpj?: string | null
          coat_of_arms_url?: string | null
          confidentiality_seal_url?: string | null
          created_at?: string | null
          digital_certificate_info?: Json | null
          email?: string | null
          id?: string
          logo_url?: string | null
          mayor_name?: string | null
          municipality_name?: string
          phone?: string | null
          secretary_name?: string | null
          secretary_title?: string | null
          state?: string | null
          updated_at?: string | null
          watermark_url?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          cnpj?: string | null
          coat_of_arms_url?: string | null
          confidentiality_seal_url?: string | null
          created_at?: string | null
          digital_certificate_info?: Json | null
          email?: string | null
          id?: string
          logo_url?: string | null
          mayor_name?: string | null
          municipality_name?: string
          phone?: string | null
          secretary_name?: string | null
          secretary_title?: string | null
          state?: string | null
          updated_at?: string | null
          watermark_url?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          module: string | null
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          metadata?: Json | null
          module?: string | null
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          module?: string | null
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      nps_access_log: {
        Row: {
          accessed_at: string | null
          id: string
          ip_hash: string | null
          survey_id: string
          user_agent: string | null
        }
        Insert: {
          accessed_at?: string | null
          id?: string
          ip_hash?: string | null
          survey_id: string
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string | null
          id?: string
          ip_hash?: string | null
          survey_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nps_access_log_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "nps_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_questions: {
        Row: {
          id: string
          is_required: boolean | null
          options: Json | null
          question_text: string
          question_type: string
          sort_order: number | null
          survey_id: string
        }
        Insert: {
          id?: string
          is_required?: boolean | null
          options?: Json | null
          question_text: string
          question_type?: string
          sort_order?: number | null
          survey_id: string
        }
        Update: {
          id?: string
          is_required?: boolean | null
          options?: Json | null
          question_text?: string
          question_type?: string
          sort_order?: number | null
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "nps_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_responses: {
        Row: {
          answers: Json | null
          comment: string | null
          id: string
          nps_score: number | null
          respondent_id: string | null
          respondent_name: string | null
          respondent_type: string
          submitted_at: string | null
          survey_id: string
        }
        Insert: {
          answers?: Json | null
          comment?: string | null
          id?: string
          nps_score?: number | null
          respondent_id?: string | null
          respondent_name?: string | null
          respondent_type?: string
          submitted_at?: string | null
          survey_id: string
        }
        Update: {
          answers?: Json | null
          comment?: string | null
          id?: string
          nps_score?: number | null
          respondent_id?: string | null
          respondent_name?: string | null
          respondent_type?: string
          submitted_at?: string | null
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "nps_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_surveys: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          is_anonymous: boolean | null
          public_token: string | null
          school_id: string | null
          start_date: string | null
          survey_type: string
          target_audience: string
          title: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_anonymous?: boolean | null
          public_token?: string | null
          school_id?: string | null
          start_date?: string | null
          survey_type?: string
          target_audience?: string
          title: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_anonymous?: boolean | null
          public_token?: string | null
          school_id?: string | null
          start_date?: string | null
          survey_type?: string
          target_audience?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "nps_surveys_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      ods_targets: {
        Row: {
          academic_year: number | null
          current_value: number | null
          id: string
          indicator: string
          ods_name: string
          ods_number: number | null
          status: string | null
          target_description: string
          target_value: number
          unit: string | null
        }
        Insert: {
          academic_year?: number | null
          current_value?: number | null
          id?: string
          indicator: string
          ods_name: string
          ods_number?: number | null
          status?: string | null
          target_description: string
          target_value: number
          unit?: string | null
        }
        Update: {
          academic_year?: number | null
          current_value?: number | null
          id?: string
          indicator?: string
          ods_name?: string
          ods_number?: number | null
          status?: string | null
          target_description?: string
          target_value?: number
          unit?: string | null
        }
        Relationships: []
      }
      outsourced_kitchens: {
        Row: {
          certification_details: string | null
          cnpj: string | null
          company_name: string
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          contract_end: string | null
          contract_number: string | null
          contract_start: string | null
          contract_value_monthly: number | null
          created_at: string | null
          has_sustainability_certification: boolean | null
          id: string
          is_active: boolean | null
          local_supplier_percentage: number | null
          meals_per_day: number | null
          organic_percentage: number | null
          serves_schools: string[] | null
          uses_local_suppliers: boolean | null
          uses_organic: boolean | null
          waste_management_policy: string | null
        }
        Insert: {
          certification_details?: string | null
          cnpj?: string | null
          company_name: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_number?: string | null
          contract_start?: string | null
          contract_value_monthly?: number | null
          created_at?: string | null
          has_sustainability_certification?: boolean | null
          id?: string
          is_active?: boolean | null
          local_supplier_percentage?: number | null
          meals_per_day?: number | null
          organic_percentage?: number | null
          serves_schools?: string[] | null
          uses_local_suppliers?: boolean | null
          uses_organic?: boolean | null
          waste_management_policy?: string | null
        }
        Update: {
          certification_details?: string | null
          cnpj?: string | null
          company_name?: string
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contract_end?: string | null
          contract_number?: string | null
          contract_start?: string | null
          contract_value_monthly?: number | null
          created_at?: string | null
          has_sustainability_certification?: boolean | null
          id?: string
          is_active?: boolean | null
          local_supplier_percentage?: number | null
          meals_per_day?: number | null
          organic_percentage?: number | null
          serves_schools?: string[] | null
          uses_local_suppliers?: boolean | null
          uses_organic?: boolean | null
          waste_management_policy?: string | null
        }
        Relationships: []
      }
      paee_plans: {
        Row: {
          academic_year: number | null
          aee_objectives: string[]
          aee_teacher_id: string | null
          aee_teacher_name: string
          aee_type: string[] | null
          collaboration_with_teacher: string | null
          created_at: string | null
          family_guidance: string | null
          id: string
          room_resources: string[] | null
          schedule_description: string | null
          school_id: string
          session_duration_minutes: number | null
          sessions_per_week: number | null
          status: string | null
          student_id: string
          updated_at: string | null
        }
        Insert: {
          academic_year?: number | null
          aee_objectives: string[]
          aee_teacher_id?: string | null
          aee_teacher_name: string
          aee_type?: string[] | null
          collaboration_with_teacher?: string | null
          created_at?: string | null
          family_guidance?: string | null
          id?: string
          room_resources?: string[] | null
          schedule_description?: string | null
          school_id: string
          session_duration_minutes?: number | null
          sessions_per_week?: number | null
          status?: string | null
          student_id: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: number | null
          aee_objectives?: string[]
          aee_teacher_id?: string | null
          aee_teacher_name?: string
          aee_type?: string[] | null
          collaboration_with_teacher?: string | null
          created_at?: string | null
          family_guidance?: string | null
          id?: string
          room_resources?: string[] | null
          schedule_description?: string | null
          school_id?: string
          session_duration_minutes?: number | null
          sessions_per_week?: number | null
          status?: string | null
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paee_plans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paee_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_student_access: {
        Row: {
          created_at: string | null
          id: string
          parent_id: string
          relationship: string | null
          student_id: string
          verified: boolean | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          parent_id: string
          relationship?: string | null
          student_id: string
          verified?: boolean | null
        }
        Update: {
          created_at?: string | null
          id?: string
          parent_id?: string
          relationship?: string | null
          student_id?: string
          verified?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "parent_student_access_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_student_access_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      pdde_adherence: {
        Row: {
          academic_year: number | null
          adhered: boolean | null
          id: string
          program_key: string
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          academic_year?: number | null
          adhered?: boolean | null
          id?: string
          program_key: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          academic_year?: number | null
          adhered?: boolean | null
          id?: string
          program_key?: string
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pdde_adherence_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pei_goals: {
        Row: {
          area: string
          baseline: string
          created_at: string | null
          goal_description: string
          id: string
          pei_id: string
          progress_pct: number | null
          progress_status: string | null
          resources_needed: string | null
          responsible_professional: string | null
          sort_order: number | null
          strategies: string[] | null
          target: string
          target_date: string | null
          timeframe: string | null
          updated_at: string | null
        }
        Insert: {
          area: string
          baseline: string
          created_at?: string | null
          goal_description: string
          id?: string
          pei_id: string
          progress_pct?: number | null
          progress_status?: string | null
          resources_needed?: string | null
          responsible_professional?: string | null
          sort_order?: number | null
          strategies?: string[] | null
          target: string
          target_date?: string | null
          timeframe?: string | null
          updated_at?: string | null
        }
        Update: {
          area?: string
          baseline?: string
          created_at?: string | null
          goal_description?: string
          id?: string
          pei_id?: string
          progress_pct?: number | null
          progress_status?: string | null
          resources_needed?: string | null
          responsible_professional?: string | null
          sort_order?: number | null
          strategies?: string[] | null
          target?: string
          target_date?: string | null
          timeframe?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pei_goals_pei_id_fkey"
            columns: ["pei_id"]
            isOneToOne: false
            referencedRelation: "pei_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      pei_plans: {
        Row: {
          academic_year: number
          aee_teacher_id: string | null
          approved_at: string | null
          approved_by: string | null
          barriers: string
          coordinator_id: string | null
          created_at: string | null
          curriculum_adaptations: Json | null
          family_commitments: string | null
          family_meeting_date: string | null
          family_observations: string | null
          family_signature_url: string | null
          id: string
          initial_assessment: string
          learning_style: string | null
          learning_style_notes: string | null
          mediator_name: string | null
          next_review_date: string | null
          pedagogical_strategies: string[] | null
          previous_pei_id: string | null
          revision_notes: string | null
          revision_number: number | null
          school_id: string
          semester: number | null
          status: string | null
          strengths: string
          student_id: string
          teacher_id: string | null
          updated_at: string | null
        }
        Insert: {
          academic_year?: number
          aee_teacher_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          barriers: string
          coordinator_id?: string | null
          created_at?: string | null
          curriculum_adaptations?: Json | null
          family_commitments?: string | null
          family_meeting_date?: string | null
          family_observations?: string | null
          family_signature_url?: string | null
          id?: string
          initial_assessment: string
          learning_style?: string | null
          learning_style_notes?: string | null
          mediator_name?: string | null
          next_review_date?: string | null
          pedagogical_strategies?: string[] | null
          previous_pei_id?: string | null
          revision_notes?: string | null
          revision_number?: number | null
          school_id: string
          semester?: number | null
          status?: string | null
          strengths: string
          student_id: string
          teacher_id?: string | null
          updated_at?: string | null
        }
        Update: {
          academic_year?: number
          aee_teacher_id?: string | null
          approved_at?: string | null
          approved_by?: string | null
          barriers?: string
          coordinator_id?: string | null
          created_at?: string | null
          curriculum_adaptations?: Json | null
          family_commitments?: string | null
          family_meeting_date?: string | null
          family_observations?: string | null
          family_signature_url?: string | null
          id?: string
          initial_assessment?: string
          learning_style?: string | null
          learning_style_notes?: string | null
          mediator_name?: string | null
          next_review_date?: string | null
          pedagogical_strategies?: string[] | null
          previous_pei_id?: string | null
          revision_notes?: string | null
          revision_number?: number | null
          school_id?: string
          semester?: number | null
          status?: string | null
          strengths?: string
          student_id?: string
          teacher_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pei_plans_previous_pei_id_fkey"
            columns: ["previous_pei_id"]
            isOneToOne: false
            referencedRelation: "pei_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pei_plans_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pei_plans_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      pei_progress_logs: {
        Row: {
          created_at: string | null
          environment_notes: string | null
          evidence_type: string | null
          evidence_url: string | null
          goal_id: string
          id: string
          log_date: string
          observation: string
          progress_pct: number | null
          recorded_by: string | null
          recorded_by_role: string | null
          student_mood: string | null
          supports_used: string[] | null
        }
        Insert: {
          created_at?: string | null
          environment_notes?: string | null
          evidence_type?: string | null
          evidence_url?: string | null
          goal_id: string
          id?: string
          log_date?: string
          observation: string
          progress_pct?: number | null
          recorded_by?: string | null
          recorded_by_role?: string | null
          student_mood?: string | null
          supports_used?: string[] | null
        }
        Update: {
          created_at?: string | null
          environment_notes?: string | null
          evidence_type?: string | null
          evidence_url?: string | null
          goal_id?: string
          id?: string
          log_date?: string
          observation?: string
          progress_pct?: number | null
          recorded_by?: string | null
          recorded_by_role?: string | null
          student_mood?: string | null
          supports_used?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "pei_progress_logs_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "pei_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      period_locks: {
        Row: {
          class_id: string
          created_at: string | null
          evaluation_period: string
          id: string
          is_locked: boolean | null
          locked_at: string | null
          locked_by: string | null
        }
        Insert: {
          class_id: string
          created_at?: string | null
          evaluation_period: string
          id?: string
          is_locked?: boolean | null
          locked_at?: string | null
          locked_by?: string | null
        }
        Update: {
          class_id?: string
          created_at?: string | null
          evaluation_period?: string
          id?: string
          is_locked?: boolean | null
          locked_at?: string | null
          locked_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "period_locks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "period_locks_locked_by_fkey"
            columns: ["locked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_enrollments: {
        Row: {
          accessibility_needs: string[] | null
          birth_certificate_url: string | null
          called_at: string | null
          created_at: string | null
          current_therapies: string | null
          desired_grade: string
          desired_school_id: string | null
          desired_shift: string
          disability_description: string | null
          enrolled_at: string | null
          guardian_address: string | null
          guardian_cpf: string | null
          guardian_email: string | null
          guardian_name: string
          guardian_phone: string
          has_medical_report: boolean | null
          has_special_needs: boolean | null
          id: string
          medical_report_url: string | null
          needs_aee: boolean | null
          needs_mediator: boolean | null
          photo_url: string | null
          position_in_queue: number | null
          previous_school_support_description: string | null
          proof_of_address_url: string | null
          protocol: string
          rejection_reason: string | null
          special_needs_observations: string | null
          special_needs_type: string[] | null
          status: string | null
          status_updated_at: string | null
          student_birth_date: string | null
          student_cpf: string | null
          student_gender: string | null
          student_name: string
          vaccination_card_url: string | null
        }
        Insert: {
          accessibility_needs?: string[] | null
          birth_certificate_url?: string | null
          called_at?: string | null
          created_at?: string | null
          current_therapies?: string | null
          desired_grade: string
          desired_school_id?: string | null
          desired_shift: string
          disability_description?: string | null
          enrolled_at?: string | null
          guardian_address?: string | null
          guardian_cpf?: string | null
          guardian_email?: string | null
          guardian_name: string
          guardian_phone: string
          has_medical_report?: boolean | null
          has_special_needs?: boolean | null
          id?: string
          medical_report_url?: string | null
          needs_aee?: boolean | null
          needs_mediator?: boolean | null
          photo_url?: string | null
          position_in_queue?: number | null
          previous_school_support_description?: string | null
          proof_of_address_url?: string | null
          protocol: string
          rejection_reason?: string | null
          special_needs_observations?: string | null
          special_needs_type?: string[] | null
          status?: string | null
          status_updated_at?: string | null
          student_birth_date?: string | null
          student_cpf?: string | null
          student_gender?: string | null
          student_name: string
          vaccination_card_url?: string | null
        }
        Update: {
          accessibility_needs?: string[] | null
          birth_certificate_url?: string | null
          called_at?: string | null
          created_at?: string | null
          current_therapies?: string | null
          desired_grade?: string
          desired_school_id?: string | null
          desired_shift?: string
          disability_description?: string | null
          enrolled_at?: string | null
          guardian_address?: string | null
          guardian_cpf?: string | null
          guardian_email?: string | null
          guardian_name?: string
          guardian_phone?: string
          has_medical_report?: boolean | null
          has_special_needs?: boolean | null
          id?: string
          medical_report_url?: string | null
          needs_aee?: boolean | null
          needs_mediator?: boolean | null
          photo_url?: string | null
          position_in_queue?: number | null
          previous_school_support_description?: string | null
          proof_of_address_url?: string | null
          protocol?: string
          rejection_reason?: string | null
          special_needs_observations?: string | null
          special_needs_type?: string[] | null
          status?: string | null
          status_updated_at?: string | null
          student_birth_date?: string | null
          student_cpf?: string | null
          student_gender?: string | null
          student_name?: string
          vaccination_card_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pre_enrollments_desired_school_id_fkey"
            columns: ["desired_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      production_checklist: {
        Row: {
          completed: boolean | null
          completed_at: string | null
          completed_by: string | null
          id: string
          item_key: string
          notes: string | null
          updated_at: string | null
        }
        Insert: {
          completed?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          item_key: string
          notes?: string | null
          updated_at?: string | null
        }
        Update: {
          completed?: boolean | null
          completed_at?: string | null
          completed_by?: string | null
          id?: string
          item_key?: string
          notes?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_checklist_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string
          full_name: string
          govbr_sub: string | null
          id: string
          is_active: boolean | null
          lgpd_accepted: boolean | null
          lgpd_accepted_at: string | null
          phone: string | null
          role: string
          school_id: string | null
          terms_accepted: boolean | null
          tour_completed: boolean | null
          tutorial_pages_completed: string[] | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email: string
          full_name: string
          govbr_sub?: string | null
          id: string
          is_active?: boolean | null
          lgpd_accepted?: boolean | null
          lgpd_accepted_at?: string | null
          phone?: string | null
          role: string
          school_id?: string | null
          terms_accepted?: boolean | null
          tour_completed?: boolean | null
          tutorial_pages_completed?: string[] | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          govbr_sub?: string | null
          id?: string
          is_active?: boolean | null
          lgpd_accepted?: boolean | null
          lgpd_accepted_at?: string | null
          phone?: string | null
          role?: string
          school_id?: string | null
          terms_accepted?: boolean | null
          tour_completed?: boolean | null
          tutorial_pages_completed?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          updated_at: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      qa_test_results: {
        Row: {
          category: string
          created_at: string | null
          evidence_url: string | null
          executed_at: string | null
          executed_by: string | null
          id: string
          notes: string | null
          status: string
          test_code: string
          test_name: string
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          evidence_url?: string | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          notes?: string | null
          status?: string
          test_code: string
          test_name: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          evidence_url?: string | null
          executed_at?: string | null
          executed_by?: string | null
          id?: string
          notes?: string | null
          status?: string
          test_code?: string
          test_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qa_test_results_executed_by_fkey"
            columns: ["executed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      question_bank: {
        Row: {
          bncc_skill_code: string | null
          category: string | null
          correct_answer: string | null
          created_at: string | null
          created_by: string | null
          difficulty: string | null
          explanation: string | null
          id: string
          is_active: boolean | null
          media_type: string | null
          media_url: string | null
          options: Json | null
          question_text: string
          question_type: string
          reference_url: string | null
          school_id: string | null
          subject_id: string | null
          tags: Json | null
        }
        Insert: {
          bncc_skill_code?: string | null
          category?: string | null
          correct_answer?: string | null
          created_at?: string | null
          created_by?: string | null
          difficulty?: string | null
          explanation?: string | null
          id?: string
          is_active?: boolean | null
          media_type?: string | null
          media_url?: string | null
          options?: Json | null
          question_text: string
          question_type?: string
          reference_url?: string | null
          school_id?: string | null
          subject_id?: string | null
          tags?: Json | null
        }
        Update: {
          bncc_skill_code?: string | null
          category?: string | null
          correct_answer?: string | null
          created_at?: string | null
          created_by?: string | null
          difficulty?: string | null
          explanation?: string | null
          id?: string
          is_active?: boolean | null
          media_type?: string | null
          media_url?: string | null
          options?: Json | null
          question_text?: string
          question_type?: string
          reference_url?: string | null
          school_id?: string | null
          subject_id?: string | null
          tags?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "question_bank_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_bank_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      remote_lessons: {
        Row: {
          attachments: string[] | null
          class_id: string
          content: string | null
          created_at: string | null
          display_order: number | null
          duration_minutes: number | null
          id: string
          is_published: boolean | null
          module_id: string | null
          publish_at: string | null
          subject_id: string | null
          teacher_id: string
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          attachments?: string[] | null
          class_id: string
          content?: string | null
          created_at?: string | null
          display_order?: number | null
          duration_minutes?: number | null
          id?: string
          is_published?: boolean | null
          module_id?: string | null
          publish_at?: string | null
          subject_id?: string | null
          teacher_id: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          attachments?: string[] | null
          class_id?: string
          content?: string | null
          created_at?: string | null
          display_order?: number | null
          duration_minutes?: number | null
          id?: string
          is_published?: boolean | null
          module_id?: string | null
          publish_at?: string | null
          subject_id?: string | null
          teacher_id?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "remote_lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remote_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "lesson_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remote_lessons_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remote_lessons_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_export: boolean | null
          can_view: boolean | null
          created_at: string | null
          id: string
          module: string
          role: string
          updated_at: string | null
        }
        Insert: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          module: string
          role: string
          updated_at?: string | null
        }
        Update: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          id?: string
          module?: string
          role?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      school_assets: {
        Row: {
          acquisition_date: string | null
          acquisition_value: number | null
          asset_number: string
          brand: string | null
          category: string
          condition: string | null
          created_at: string | null
          created_by: string | null
          current_value: number | null
          depreciation_rate: number | null
          description: string | null
          id: string
          invoice_number: string | null
          location: string | null
          model: string | null
          name: string
          notes: string | null
          responsible_name: string | null
          responsible_role: string | null
          school_id: string
          serial_number: string | null
          status: string | null
          supplier_name: string | null
          updated_at: string | null
          useful_life_years: number | null
        }
        Insert: {
          acquisition_date?: string | null
          acquisition_value?: number | null
          asset_number: string
          brand?: string | null
          category?: string
          condition?: string | null
          created_at?: string | null
          created_by?: string | null
          current_value?: number | null
          depreciation_rate?: number | null
          description?: string | null
          id?: string
          invoice_number?: string | null
          location?: string | null
          model?: string | null
          name: string
          notes?: string | null
          responsible_name?: string | null
          responsible_role?: string | null
          school_id: string
          serial_number?: string | null
          status?: string | null
          supplier_name?: string | null
          updated_at?: string | null
          useful_life_years?: number | null
        }
        Update: {
          acquisition_date?: string | null
          acquisition_value?: number | null
          asset_number?: string
          brand?: string | null
          category?: string
          condition?: string | null
          created_at?: string | null
          created_by?: string | null
          current_value?: number | null
          depreciation_rate?: number | null
          description?: string | null
          id?: string
          invoice_number?: string | null
          location?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          responsible_name?: string | null
          responsible_role?: string | null
          school_id?: string
          serial_number?: string | null
          status?: string | null
          supplier_name?: string | null
          updated_at?: string | null
          useful_life_years?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "school_assets_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_goals: {
        Row: {
          academic_year: number
          created_at: string | null
          created_by: string | null
          current_value: number
          id: string
          indicator: string
          notes: string | null
          school_id: string
          target_value: number
          unit: string
          updated_at: string | null
        }
        Insert: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          current_value?: number
          id?: string
          indicator: string
          notes?: string | null
          school_id: string
          target_value?: number
          unit?: string
          updated_at?: string | null
        }
        Update: {
          academic_year?: number
          created_at?: string | null
          created_by?: string | null
          current_value?: number
          id?: string
          indicator?: string
          notes?: string | null
          school_id?: string
          target_value?: number
          unit?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "school_goals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          address: string | null
          available_vacancies: Json | null
          cep: string | null
          city: string | null
          code_inep: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          max_students: number | null
          max_students_per_class: number | null
          modalities: string[] | null
          name: string
          neighborhood: string | null
          phone: string | null
          principal_name: string | null
          public_investments_data: Json | null
          shifts: string[] | null
          state: string | null
        }
        Insert: {
          address?: string | null
          available_vacancies?: Json | null
          cep?: string | null
          city?: string | null
          code_inep?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          max_students?: number | null
          max_students_per_class?: number | null
          modalities?: string[] | null
          name: string
          neighborhood?: string | null
          phone?: string | null
          principal_name?: string | null
          public_investments_data?: Json | null
          shifts?: string[] | null
          state?: string | null
        }
        Update: {
          address?: string | null
          available_vacancies?: Json | null
          cep?: string | null
          city?: string | null
          code_inep?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          max_students?: number | null
          max_students_per_class?: number | null
          modalities?: string[] | null
          name?: string
          neighborhood?: string | null
          phone?: string | null
          principal_name?: string | null
          public_investments_data?: Json | null
          shifts?: string[] | null
          state?: string | null
        }
        Relationships: []
      }
      spot_edu_processed_messages: {
        Row: {
          answer: string | null
          id: string
          processed_at: string | null
          question: string | null
          spot_message_id: string
          thread_id: string | null
        }
        Insert: {
          answer?: string | null
          id?: string
          processed_at?: string | null
          question?: string | null
          spot_message_id: string
          thread_id?: string | null
        }
        Update: {
          answer?: string | null
          id?: string
          processed_at?: string | null
          question?: string | null
          spot_message_id?: string
          thread_id?: string | null
        }
        Relationships: []
      }
      spot_entities: {
        Row: {
          class_id: string | null
          created_at: string | null
          entity_type: string
          id: string
          is_active: boolean | null
          label: string | null
          last_synced_at: string | null
          metadata: Json | null
          school_id: string | null
          spot_entity_id: string
          spot_thread_id: string | null
          spot_world_id: string
        }
        Insert: {
          class_id?: string | null
          created_at?: string | null
          entity_type?: string
          id?: string
          is_active?: boolean | null
          label?: string | null
          last_synced_at?: string | null
          metadata?: Json | null
          school_id?: string | null
          spot_entity_id: string
          spot_thread_id?: string | null
          spot_world_id: string
        }
        Update: {
          class_id?: string | null
          created_at?: string | null
          entity_type?: string
          id?: string
          is_active?: boolean | null
          label?: string | null
          last_synced_at?: string | null
          metadata?: Json | null
          school_id?: string | null
          spot_entity_id?: string
          spot_thread_id?: string | null
          spot_world_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spot_entities_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_entities_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      spot_parent_meeting_log: {
        Row: {
          id: string
          meeting_date: string
          parent_id: string
          sent_at: string | null
          student_id: string
          summary_text: string | null
          world_id: string
        }
        Insert: {
          id?: string
          meeting_date?: string
          parent_id: string
          sent_at?: string | null
          student_id: string
          summary_text?: string | null
          world_id: string
        }
        Update: {
          id?: string
          meeting_date?: string
          parent_id?: string
          sent_at?: string | null
          student_id?: string
          summary_text?: string | null
          world_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spot_parent_meeting_log_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_parent_meeting_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      spot_user_mappings: {
        Row: {
          created_at: string
          id: string
          parent_id: string | null
          school_id: string | null
          spot_user_id: string
          spot_world_id: string | null
          student_id: string | null
          teacher_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          parent_id?: string | null
          school_id?: string | null
          spot_user_id: string
          spot_world_id?: string | null
          student_id?: string | null
          teacher_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          parent_id?: string | null
          school_id?: string | null
          spot_user_id?: string
          spot_world_id?: string | null
          student_id?: string | null
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spot_user_mappings_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_user_mappings_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_user_mappings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spot_user_mappings_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_inclusion_profiles: {
        Row: {
          adapted_material_types: string[] | null
          age_at_diagnosis: number | null
          assistive_technologies: string[] | null
          autonomy_notes: string | null
          bpc_data: Json | null
          bpc_status: string | null
          bpc_verified_at: string | null
          calming_strategies: string | null
          communication_level: string | null
          communication_notes: string | null
          created_at: string | null
          diagnosing_professional: string | null
          diagnosis_cid: string | null
          diagnosis_date: string | null
          diagnosis_report_url: string | null
          disability_categories: string[] | null
          emergency_procedures: string | null
          external_professionals: Json | null
          hospital_reference: string | null
          id: string
          last_updated_by: string | null
          mediator_name: string | null
          mediator_type: string | null
          medications_at_school: Json | null
          mobility_level: string | null
          needs_adapted_material: boolean | null
          needs_assistive_technology: boolean | null
          needs_mediator: boolean | null
          previous_school_support: string | null
          primary_diagnosis: string
          secondary_diagnoses: string[] | null
          sensory_preferences: string | null
          sensory_sensitivities: string[] | null
          student_id: string
          takes_medication_at_school: boolean | null
          tea_support_level: string | null
          therapy_schedule: string | null
          updated_at: string | null
          years_in_aee: number | null
        }
        Insert: {
          adapted_material_types?: string[] | null
          age_at_diagnosis?: number | null
          assistive_technologies?: string[] | null
          autonomy_notes?: string | null
          bpc_data?: Json | null
          bpc_status?: string | null
          bpc_verified_at?: string | null
          calming_strategies?: string | null
          communication_level?: string | null
          communication_notes?: string | null
          created_at?: string | null
          diagnosing_professional?: string | null
          diagnosis_cid?: string | null
          diagnosis_date?: string | null
          diagnosis_report_url?: string | null
          disability_categories?: string[] | null
          emergency_procedures?: string | null
          external_professionals?: Json | null
          hospital_reference?: string | null
          id?: string
          last_updated_by?: string | null
          mediator_name?: string | null
          mediator_type?: string | null
          medications_at_school?: Json | null
          mobility_level?: string | null
          needs_adapted_material?: boolean | null
          needs_assistive_technology?: boolean | null
          needs_mediator?: boolean | null
          previous_school_support?: string | null
          primary_diagnosis: string
          secondary_diagnoses?: string[] | null
          sensory_preferences?: string | null
          sensory_sensitivities?: string[] | null
          student_id: string
          takes_medication_at_school?: boolean | null
          tea_support_level?: string | null
          therapy_schedule?: string | null
          updated_at?: string | null
          years_in_aee?: number | null
        }
        Update: {
          adapted_material_types?: string[] | null
          age_at_diagnosis?: number | null
          assistive_technologies?: string[] | null
          autonomy_notes?: string | null
          bpc_data?: Json | null
          bpc_status?: string | null
          bpc_verified_at?: string | null
          calming_strategies?: string | null
          communication_level?: string | null
          communication_notes?: string | null
          created_at?: string | null
          diagnosing_professional?: string | null
          diagnosis_cid?: string | null
          diagnosis_date?: string | null
          diagnosis_report_url?: string | null
          disability_categories?: string[] | null
          emergency_procedures?: string | null
          external_professionals?: Json | null
          hospital_reference?: string | null
          id?: string
          last_updated_by?: string | null
          mediator_name?: string | null
          mediator_type?: string | null
          medications_at_school?: Json | null
          mobility_level?: string | null
          needs_adapted_material?: boolean | null
          needs_assistive_technology?: boolean | null
          needs_mediator?: boolean | null
          previous_school_support?: string | null
          primary_diagnosis?: string
          secondary_diagnoses?: string[] | null
          sensory_preferences?: string | null
          sensory_sensitivities?: string[] | null
          student_id?: string
          takes_medication_at_school?: boolean | null
          tea_support_level?: string | null
          therapy_schedule?: string | null
          updated_at?: string | null
          years_in_aee?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "student_inclusion_profiles_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_observations: {
        Row: {
          category: string
          class_id: string
          created_at: string
          id: string
          is_private: boolean
          observation: string
          student_id: string
          teacher_id: string
        }
        Insert: {
          category?: string
          class_id: string
          created_at?: string
          id?: string
          is_private?: boolean
          observation: string
          student_id: string
          teacher_id: string
        }
        Update: {
          category?: string
          class_id?: string
          created_at?: string
          id?: string
          is_private?: boolean
          observation?: string
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_observations_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_observations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          accessibility_needs: string | null
          address_cep: string | null
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          allergies: string[] | null
          benefits: string | null
          birth_certificate: string | null
          birth_certificate_book: string | null
          birth_certificate_number: string | null
          birth_certificate_page: string | null
          birth_certificate_registry: string | null
          birth_date: string
          cnh: string | null
          cpf: string | null
          created_at: string | null
          def_altas_habilidades: boolean | null
          def_auditiva: boolean | null
          def_baixa_visao: boolean | null
          def_cegueira: boolean | null
          def_fisica: boolean | null
          def_intelectual: boolean | null
          def_multipla: boolean | null
          def_surdez: boolean | null
          def_surdocegueira: boolean | null
          def_tea: boolean | null
          disability_cid: string | null
          disability_type: string | null
          educacenso_id: string | null
          email: string | null
          enrollment_number: string | null
          father_cpf: string | null
          father_name: string | null
          father_phone: string | null
          full_name: string
          gender: string | null
          guardian_cpf: string | null
          guardian_email: string | null
          guardian_name: string | null
          guardian_nis: string | null
          guardian_phone: string | null
          guardian_profession: string | null
          guardian_workplace: string | null
          has_aee: boolean | null
          has_disability: boolean | null
          has_special_diet: boolean | null
          height: number | null
          id: string
          is_active: boolean | null
          is_full_time: boolean | null
          is_indigenous: boolean | null
          is_ppl: boolean | null
          is_quilombola: boolean | null
          latitude: number | null
          longitude: number | null
          marital_status: string | null
          mec_enrollment_code: string | null
          mec_last_sync: string | null
          mec_sgp_id: string | null
          mec_sync_status: string | null
          medical_report_url: string | null
          medications: string | null
          mother_cpf: string | null
          mother_name: string | null
          mother_phone: string | null
          nationality: string | null
          naturalness_city: string | null
          naturalness_state: string | null
          nis: string | null
          nis_number: string | null
          notes: string | null
          phone: string | null
          photo_url: string | null
          race_color: string | null
          receives_bolsa_familia: boolean | null
          receives_uniform: boolean | null
          religion: string | null
          rg: string | null
          school_id: string
          situation: string | null
          social_name: string | null
          special_diet_details: string | null
          updated_at: string | null
          weight: number | null
          zone: string | null
        }
        Insert: {
          accessibility_needs?: string | null
          address_cep?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          allergies?: string[] | null
          benefits?: string | null
          birth_certificate?: string | null
          birth_certificate_book?: string | null
          birth_certificate_number?: string | null
          birth_certificate_page?: string | null
          birth_certificate_registry?: string | null
          birth_date: string
          cnh?: string | null
          cpf?: string | null
          created_at?: string | null
          def_altas_habilidades?: boolean | null
          def_auditiva?: boolean | null
          def_baixa_visao?: boolean | null
          def_cegueira?: boolean | null
          def_fisica?: boolean | null
          def_intelectual?: boolean | null
          def_multipla?: boolean | null
          def_surdez?: boolean | null
          def_surdocegueira?: boolean | null
          def_tea?: boolean | null
          disability_cid?: string | null
          disability_type?: string | null
          educacenso_id?: string | null
          email?: string | null
          enrollment_number?: string | null
          father_cpf?: string | null
          father_name?: string | null
          father_phone?: string | null
          full_name: string
          gender?: string | null
          guardian_cpf?: string | null
          guardian_email?: string | null
          guardian_name?: string | null
          guardian_nis?: string | null
          guardian_phone?: string | null
          guardian_profession?: string | null
          guardian_workplace?: string | null
          has_aee?: boolean | null
          has_disability?: boolean | null
          has_special_diet?: boolean | null
          height?: number | null
          id?: string
          is_active?: boolean | null
          is_full_time?: boolean | null
          is_indigenous?: boolean | null
          is_ppl?: boolean | null
          is_quilombola?: boolean | null
          latitude?: number | null
          longitude?: number | null
          marital_status?: string | null
          mec_enrollment_code?: string | null
          mec_last_sync?: string | null
          mec_sgp_id?: string | null
          mec_sync_status?: string | null
          medical_report_url?: string | null
          medications?: string | null
          mother_cpf?: string | null
          mother_name?: string | null
          mother_phone?: string | null
          nationality?: string | null
          naturalness_city?: string | null
          naturalness_state?: string | null
          nis?: string | null
          nis_number?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          race_color?: string | null
          receives_bolsa_familia?: boolean | null
          receives_uniform?: boolean | null
          religion?: string | null
          rg?: string | null
          school_id: string
          situation?: string | null
          social_name?: string | null
          special_diet_details?: string | null
          updated_at?: string | null
          weight?: number | null
          zone?: string | null
        }
        Update: {
          accessibility_needs?: string | null
          address_cep?: string | null
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          allergies?: string[] | null
          benefits?: string | null
          birth_certificate?: string | null
          birth_certificate_book?: string | null
          birth_certificate_number?: string | null
          birth_certificate_page?: string | null
          birth_certificate_registry?: string | null
          birth_date?: string
          cnh?: string | null
          cpf?: string | null
          created_at?: string | null
          def_altas_habilidades?: boolean | null
          def_auditiva?: boolean | null
          def_baixa_visao?: boolean | null
          def_cegueira?: boolean | null
          def_fisica?: boolean | null
          def_intelectual?: boolean | null
          def_multipla?: boolean | null
          def_surdez?: boolean | null
          def_surdocegueira?: boolean | null
          def_tea?: boolean | null
          disability_cid?: string | null
          disability_type?: string | null
          educacenso_id?: string | null
          email?: string | null
          enrollment_number?: string | null
          father_cpf?: string | null
          father_name?: string | null
          father_phone?: string | null
          full_name?: string
          gender?: string | null
          guardian_cpf?: string | null
          guardian_email?: string | null
          guardian_name?: string | null
          guardian_nis?: string | null
          guardian_phone?: string | null
          guardian_profession?: string | null
          guardian_workplace?: string | null
          has_aee?: boolean | null
          has_disability?: boolean | null
          has_special_diet?: boolean | null
          height?: number | null
          id?: string
          is_active?: boolean | null
          is_full_time?: boolean | null
          is_indigenous?: boolean | null
          is_ppl?: boolean | null
          is_quilombola?: boolean | null
          latitude?: number | null
          longitude?: number | null
          marital_status?: string | null
          mec_enrollment_code?: string | null
          mec_last_sync?: string | null
          mec_sgp_id?: string | null
          mec_sync_status?: string | null
          medical_report_url?: string | null
          medications?: string | null
          mother_cpf?: string | null
          mother_name?: string | null
          mother_phone?: string | null
          nationality?: string | null
          naturalness_city?: string | null
          naturalness_state?: string | null
          nis?: string | null
          nis_number?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          race_color?: string | null
          receives_bolsa_familia?: boolean | null
          receives_uniform?: boolean | null
          religion?: string | null
          rg?: string | null
          school_id?: string
          situation?: string | null
          social_name?: string | null
          special_diet_details?: string | null
          updated_at?: string | null
          weight?: number | null
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          bncc_skills: string[] | null
          code: string | null
          education_level: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          bncc_skills?: string[] | null
          code?: string | null
          education_level?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          bncc_skills?: string[] | null
          code?: string | null
          education_level?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          id: string
          requested_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          student_id: string | null
          subject: string
        }
        Insert: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          student_id?: string | null
          subject: string
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          requested_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          student_id?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      sustainability_goals: {
        Row: {
          academic_year: number | null
          created_at: string | null
          current_value: number | null
          id: string
          ods_name: string
          ods_number: number | null
          school_id: string | null
          status: string | null
          target_description: string | null
          target_value: number | null
          unit: string | null
        }
        Insert: {
          academic_year?: number | null
          created_at?: string | null
          current_value?: number | null
          id?: string
          ods_name: string
          ods_number?: number | null
          school_id?: string | null
          status?: string | null
          target_description?: string | null
          target_value?: number | null
          unit?: string | null
        }
        Update: {
          academic_year?: number | null
          created_at?: string | null
          current_value?: number | null
          id?: string
          ods_name?: string
          ods_number?: number | null
          school_id?: string | null
          status?: string | null
          target_description?: string | null
          target_value?: number | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sustainability_goals_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          category: string | null
          description: string | null
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: string | null
        }
        Insert: {
          category?: string | null
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          category?: string | null
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: string | null
        }
        Relationships: []
      }
      teacher_absences: {
        Row: {
          absence_type: string | null
          created_at: string | null
          document_url: string | null
          end_date: string | null
          id: string
          reason: string | null
          start_date: string
          substitute_teacher_id: string | null
          teacher_id: string
        }
        Insert: {
          absence_type?: string | null
          created_at?: string | null
          document_url?: string | null
          end_date?: string | null
          id?: string
          reason?: string | null
          start_date: string
          substitute_teacher_id?: string | null
          teacher_id: string
        }
        Update: {
          absence_type?: string | null
          created_at?: string | null
          document_url?: string | null
          end_date?: string | null
          id?: string
          reason?: string | null
          start_date?: string
          substitute_teacher_id?: string | null
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_absences_substitute_teacher_id_fkey"
            columns: ["substitute_teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_absences_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_gamification: {
        Row: {
          badges: Json
          id: string
          last_activity_date: string | null
          level: number
          points: number
          streak_days: number
          teacher_user_id: string
          updated_at: string
        }
        Insert: {
          badges?: Json
          id?: string
          last_activity_date?: string | null
          level?: number
          points?: number
          streak_days?: number
          teacher_user_id: string
          updated_at?: string
        }
        Update: {
          badges?: Json
          id?: string
          last_activity_date?: string | null
          level?: number
          points?: number
          streak_days?: number
          teacher_user_id?: string
          updated_at?: string
        }
        Relationships: []
      }

      teacher_attendance: {
        Row: {
          attendance_date: string
          check_in_time: string | null
          created_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          medical_certificate_url: string | null
          status: string
          teacher_id: string
          updated_at: string | null
        }
        Insert: {
          attendance_date?: string
          check_in_time?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          medical_certificate_url?: string | null
          status: string
          teacher_id: string
          updated_at?: string | null
        }
        Update: {
          attendance_date?: string
          check_in_time?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          medical_certificate_url?: string | null
          status?: string
          teacher_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teacher_attendance_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_schools: {
        Row: {
          allocated_hours: number | null
          id: string
          is_primary: boolean | null
          school_id: string
          teacher_id: string
        }
        Insert: {
          allocated_hours?: number | null
          id?: string
          is_primary?: boolean | null
          school_id: string
          teacher_id: string
        }
        Update: {
          allocated_hours?: number | null
          id?: string
          is_primary?: boolean | null
          school_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_schools_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_schools_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      teachers: {
        Row: {
          address_cep: string | null
          address_city_code: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state_code: string | null
          address_street: string | null
          biological_sex: string | null
          cpf: string | null
          created_at: string | null
          degree_1_area: number | null
          degree_1_end_year: number | null
          degree_1_institution: string | null
          degree_1_start_year: number | null
          degree_1_type: number | null
          degree_2_area: number | null
          degree_2_end_year: number | null
          degree_2_institution: string | null
          degree_2_start_year: number | null
          degree_2_type: number | null
          education_degree: string | null
          education_field: string | null
          education_level_code: number | null
          email: string | null
          employment_type: string | null
          end_time: string | null
          full_name: string
          functional_status: string | null
          gender_identity: string | null
          high_school_type_code: number | null
          hire_date: string | null
          id: string
          is_active: boolean | null
          mec_bond_type: number | null
          mec_end_date: string | null
          mec_enrollment_code: string | null
          mec_function_code: number | null
          mec_last_sync: string | null
          mec_start_date: string | null
          mec_sync_status: string | null
          notes: string | null
          origin_city: string | null
          origin_state: string | null
          phone: string | null
          photo_url: string | null
          prof_def_altas_habilidades: boolean | null
          prof_def_auditiva: boolean | null
          prof_def_baixa_visao: boolean | null
          prof_def_cegueira: boolean | null
          prof_def_fisica: boolean | null
          prof_def_intelectual: boolean | null
          prof_def_multipla: boolean | null
          prof_def_surdez: boolean | null
          prof_def_surdocegueira: boolean | null
          prof_def_tea: boolean | null
          race_color: string | null
          registration_number: string | null
          role_type: string | null
          shifts: string[] | null
          social_name: string | null
          specializations: string | null
          start_time: string | null
          teaching_qualifications: string[] | null
          weekly_hours: number | null
        }
        Insert: {
          address_cep?: string | null
          address_city_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state_code?: string | null
          address_street?: string | null
          biological_sex?: string | null
          cpf?: string | null
          created_at?: string | null
          degree_1_area?: number | null
          degree_1_end_year?: number | null
          degree_1_institution?: string | null
          degree_1_start_year?: number | null
          degree_1_type?: number | null
          degree_2_area?: number | null
          degree_2_end_year?: number | null
          degree_2_institution?: string | null
          degree_2_start_year?: number | null
          degree_2_type?: number | null
          education_degree?: string | null
          education_field?: string | null
          education_level_code?: number | null
          email?: string | null
          employment_type?: string | null
          end_time?: string | null
          full_name: string
          functional_status?: string | null
          gender_identity?: string | null
          high_school_type_code?: number | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          mec_bond_type?: number | null
          mec_end_date?: string | null
          mec_enrollment_code?: string | null
          mec_function_code?: number | null
          mec_last_sync?: string | null
          mec_start_date?: string | null
          mec_sync_status?: string | null
          notes?: string | null
          origin_city?: string | null
          origin_state?: string | null
          phone?: string | null
          photo_url?: string | null
          prof_def_altas_habilidades?: boolean | null
          prof_def_auditiva?: boolean | null
          prof_def_baixa_visao?: boolean | null
          prof_def_cegueira?: boolean | null
          prof_def_fisica?: boolean | null
          prof_def_intelectual?: boolean | null
          prof_def_multipla?: boolean | null
          prof_def_surdez?: boolean | null
          prof_def_surdocegueira?: boolean | null
          prof_def_tea?: boolean | null
          race_color?: string | null
          registration_number?: string | null
          role_type?: string | null
          shifts?: string[] | null
          social_name?: string | null
          specializations?: string | null
          start_time?: string | null
          teaching_qualifications?: string[] | null
          weekly_hours?: number | null
        }
        Update: {
          address_cep?: string | null
          address_city_code?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state_code?: string | null
          address_street?: string | null
          biological_sex?: string | null
          cpf?: string | null
          created_at?: string | null
          degree_1_area?: number | null
          degree_1_end_year?: number | null
          degree_1_institution?: string | null
          degree_1_start_year?: number | null
          degree_1_type?: number | null
          degree_2_area?: number | null
          degree_2_end_year?: number | null
          degree_2_institution?: string | null
          degree_2_start_year?: number | null
          degree_2_type?: number | null
          education_degree?: string | null
          education_field?: string | null
          education_level_code?: number | null
          email?: string | null
          employment_type?: string | null
          end_time?: string | null
          full_name?: string
          functional_status?: string | null
          gender_identity?: string | null
          high_school_type_code?: number | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          mec_bond_type?: number | null
          mec_end_date?: string | null
          mec_enrollment_code?: string | null
          mec_function_code?: number | null
          mec_last_sync?: string | null
          mec_start_date?: string | null
          mec_sync_status?: string | null
          notes?: string | null
          origin_city?: string | null
          origin_state?: string | null
          phone?: string | null
          photo_url?: string | null
          prof_def_altas_habilidades?: boolean | null
          prof_def_auditiva?: boolean | null
          prof_def_baixa_visao?: boolean | null
          prof_def_cegueira?: boolean | null
          prof_def_fisica?: boolean | null
          prof_def_intelectual?: boolean | null
          prof_def_multipla?: boolean | null
          prof_def_surdez?: boolean | null
          prof_def_surdocegueira?: boolean | null
          prof_def_tea?: boolean | null
          race_color?: string | null
          registration_number?: string | null
          role_type?: string | null
          shifts?: string[] | null
          social_name?: string | null
          specializations?: string | null
          start_time?: string | null
          teaching_qualifications?: string[] | null
          weekly_hours?: number | null
        }
        Relationships: []
      }
      transport_attendance: {
        Row: {
          alighting_time: string | null
          boarded: boolean | null
          boarding_time: string | null
          created_at: string | null
          id: string
          observations: string | null
          student_id: string
          trip_id: string
        }
        Insert: {
          alighting_time?: string | null
          boarded?: boolean | null
          boarding_time?: string | null
          created_at?: string | null
          id?: string
          observations?: string | null
          student_id: string
          trip_id: string
        }
        Update: {
          alighting_time?: string | null
          boarded?: boolean | null
          boarding_time?: string | null
          created_at?: string | null
          id?: string
          observations?: string | null
          student_id?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_attendance_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "transport_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_fuel_config: {
        Row: {
          fuel_type: string
          id: string
          price_per_liter: number
          school_id: string
          updated_at: string
        }
        Insert: {
          fuel_type: string
          id?: string
          price_per_liter?: number
          school_id: string
          updated_at?: string
        }
        Update: {
          fuel_type?: string
          id?: string
          price_per_liter?: number
          school_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_fuel_config_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_routes: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          km_total: number | null
          latitude: number | null
          longitude: number | null
          name: string
          school_id: string | null
          shift: string | null
          vehicle_id: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          km_total?: number | null
          latitude?: number | null
          longitude?: number | null
          name: string
          school_id?: string | null
          shift?: string | null
          vehicle_id?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          km_total?: number | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          school_id?: string | null
          shift?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_routes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_routes_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "transport_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_seat_reservations: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          occupant_name: string
          reservation_type: string
          route_id: string
          seat_number: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          occupant_name: string
          reservation_type?: string
          route_id: string
          seat_number: number
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          occupant_name?: string
          reservation_type?: string
          route_id?: string
          seat_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "transport_seat_reservations_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "transport_routes"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_students: {
        Row: {
          boarding_lat: number | null
          boarding_lng: number | null
          boarding_point: string | null
          created_at: string | null
          id: string
          route_id: string | null
          seat_number: number | null
          student_id: string | null
        }
        Insert: {
          boarding_lat?: number | null
          boarding_lng?: number | null
          boarding_point?: string | null
          created_at?: string | null
          id?: string
          route_id?: string | null
          seat_number?: number | null
          student_id?: string | null
        }
        Update: {
          boarding_lat?: number | null
          boarding_lng?: number | null
          boarding_point?: string | null
          created_at?: string | null
          id?: string
          route_id?: string | null
          seat_number?: number | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_students_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "transport_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_trips: {
        Row: {
          created_at: string | null
          created_by: string | null
          fuel_cost: number | null
          fuel_liters: number | null
          id: string
          km_end: number | null
          km_start: number | null
          km_total: number | null
          maintenance_cost: number | null
          observations: string | null
          route_id: string
          shift: string | null
          trip_date: string
          vehicle_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          fuel_cost?: number | null
          fuel_liters?: number | null
          id?: string
          km_end?: number | null
          km_start?: number | null
          km_total?: number | null
          maintenance_cost?: number | null
          observations?: string | null
          route_id: string
          shift?: string | null
          trip_date?: string
          vehicle_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          fuel_cost?: number | null
          fuel_liters?: number | null
          id?: string
          km_end?: number | null
          km_start?: number | null
          km_total?: number | null
          maintenance_cost?: number | null
          observations?: string | null
          route_id?: string
          shift?: string | null
          trip_date?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_trips_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "transport_routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_trips_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "transport_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_vehicles: {
        Row: {
          capacity: number
          created_at: string | null
          driver_name: string | null
          driver_phone: string | null
          fuel_type: string | null
          id: string
          is_active: boolean | null
          km_per_liter: number | null
          model: string | null
          plate: string
          school_id: string | null
          seat_layout: string | null
          year: number | null
        }
        Insert: {
          capacity?: number
          created_at?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          fuel_type?: string | null
          id?: string
          is_active?: boolean | null
          km_per_liter?: number | null
          model?: string | null
          plate: string
          school_id?: string | null
          seat_layout?: string | null
          year?: number | null
        }
        Update: {
          capacity?: number
          created_at?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          fuel_type?: string | null
          id?: string
          is_active?: boolean | null
          km_per_liter?: number | null
          model?: string | null
          plate?: string
          school_id?: string | null
          seat_layout?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transport_vehicles_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      uniform_demand_forecast: {
        Row: {
          academic_year: number | null
          calculation_basis: string | null
          created_at: string | null
          estimated_quantity: number | null
          id: string
          item_id: string | null
          school_id: string | null
          size: string | null
        }
        Insert: {
          academic_year?: number | null
          calculation_basis?: string | null
          created_at?: string | null
          estimated_quantity?: number | null
          id?: string
          item_id?: string | null
          school_id?: string | null
          size?: string | null
        }
        Update: {
          academic_year?: number | null
          calculation_basis?: string | null
          created_at?: string | null
          estimated_quantity?: number | null
          id?: string
          item_id?: string | null
          school_id?: string | null
          size?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uniform_demand_forecast_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "uniform_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_demand_forecast_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      uniform_distributions: {
        Row: {
          academic_year: number | null
          created_at: string | null
          delivered_by: string | null
          distribution_date: string | null
          id: string
          item_id: string
          observation: string | null
          quantity: number | null
          received_signature: boolean | null
          school_id: string
          size: string
          student_id: string
        }
        Insert: {
          academic_year?: number | null
          created_at?: string | null
          delivered_by?: string | null
          distribution_date?: string | null
          id?: string
          item_id: string
          observation?: string | null
          quantity?: number | null
          received_signature?: boolean | null
          school_id: string
          size: string
          student_id: string
        }
        Update: {
          academic_year?: number | null
          created_at?: string | null
          delivered_by?: string | null
          distribution_date?: string | null
          id?: string
          item_id?: string
          observation?: string | null
          quantity?: number | null
          received_signature?: boolean | null
          school_id?: string
          size?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uniform_distributions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "uniform_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_distributions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_distributions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      uniform_exchanges: {
        Row: {
          created_at: string | null
          exchange_date: string
          exchange_type: string
          id: string
          item_id: string
          new_size: string | null
          old_size: string | null
          processed_by: string | null
          reason: string | null
          school_id: string
          status: string
          student_id: string
        }
        Insert: {
          created_at?: string | null
          exchange_date?: string
          exchange_type?: string
          id?: string
          item_id: string
          new_size?: string | null
          old_size?: string | null
          processed_by?: string | null
          reason?: string | null
          school_id: string
          status?: string
          student_id: string
        }
        Update: {
          created_at?: string | null
          exchange_date?: string
          exchange_type?: string
          id?: string
          item_id?: string
          new_size?: string | null
          old_size?: string | null
          processed_by?: string | null
          reason?: string | null
          school_id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uniform_exchanges_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "uniform_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_exchanges_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_exchanges_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      uniform_items: {
        Row: {
          available_sizes: string[] | null
          category: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          photo_url: string | null
        }
        Insert: {
          available_sizes?: string[] | null
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          photo_url?: string | null
        }
        Update: {
          available_sizes?: string[] | null
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          photo_url?: string | null
        }
        Relationships: []
      }
      uniform_stock: {
        Row: {
          id: string
          item_id: string
          lot_number: string | null
          min_stock: number | null
          quantity: number | null
          received_date: string | null
          school_id: string | null
          size: string
          supplier_name: string | null
          unit_cost: number | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          item_id: string
          lot_number?: string | null
          min_stock?: number | null
          quantity?: number | null
          received_date?: string | null
          school_id?: string | null
          size: string
          supplier_name?: string | null
          unit_cost?: number | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          item_id?: string
          lot_number?: string | null
          min_stock?: number | null
          quantity?: number | null
          received_date?: string | null
          school_id?: string | null
          size?: string
          supplier_name?: string | null
          unit_cost?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uniform_stock_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "uniform_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uniform_stock_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      user_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string | null
          email: string
          expires_at: string | null
          full_name: string
          id: string
          invited_by: string | null
          role: string
          school_id: string | null
          status: string | null
          token: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string | null
          email: string
          expires_at?: string | null
          full_name: string
          id?: string
          invited_by?: string | null
          role: string
          school_id?: string | null
          status?: string | null
          token: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string | null
          full_name?: string
          id?: string
          invited_by?: string | null
          role?: string
          school_id?: string | null
          status?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_invitations_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          can_create: boolean | null
          can_delete: boolean | null
          can_edit: boolean | null
          can_export: boolean | null
          can_view: boolean | null
          created_at: string | null
          granted_by: string | null
          id: string
          module: string
          user_id: string | null
        }
        Insert: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string
          module: string
          user_id?: string | null
        }
        Update: {
          can_create?: boolean | null
          can_delete?: boolean | null
          can_edit?: boolean | null
          can_export?: boolean | null
          can_view?: boolean | null
          created_at?: string | null
          granted_by?: string | null
          id?: string
          module?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_permissions_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string | null
          default_school_id: string | null
          id: string
          items_per_page: number | null
          language: string | null
          notifications_announcements: boolean | null
          notifications_email: boolean | null
          notifications_frequency: boolean | null
          notifications_grades: boolean | null
          notifications_push: boolean | null
          sidebar_collapsed: boolean | null
          theme: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          default_school_id?: string | null
          id?: string
          items_per_page?: number | null
          language?: string | null
          notifications_announcements?: boolean | null
          notifications_email?: boolean | null
          notifications_frequency?: boolean | null
          notifications_grades?: boolean | null
          notifications_push?: boolean | null
          sidebar_collapsed?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          default_school_id?: string | null
          id?: string
          items_per_page?: number | null
          language?: string | null
          notifications_announcements?: boolean | null
          notifications_email?: boolean | null
          notifications_frequency?: boolean | null
          notifications_grades?: boolean | null
          notifications_push?: boolean | null
          sidebar_collapsed?: boolean | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_default_school_id_fkey"
            columns: ["default_school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vaar_action_checklist: {
        Row: {
          action_key: string
          action_label: string
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          conditionality_number: number
          created_at: string
          id: string
          school_year: number
        }
        Insert: {
          action_key: string
          action_label: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          conditionality_number: number
          created_at?: string
          id?: string
          school_year?: number
        }
        Update: {
          action_key?: string
          action_label?: string
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          conditionality_number?: number
          created_at?: string
          id?: string
          school_year?: number
        }
        Relationships: []
      }
      vaar_conditionalities: {
        Row: {
          ai_analyzed_at: string | null
          ai_justification: string | null
          ai_progress_percent: number | null
          conditionality_number: number
          evidence_documents: Json | null
          evidence_notes: string | null
          id: string
          manual_progress_percent: number | null
          school_year: number
          simec_date: string | null
          simec_registered: boolean | null
          status: string | null
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          ai_analyzed_at?: string | null
          ai_justification?: string | null
          ai_progress_percent?: number | null
          conditionality_number: number
          evidence_documents?: Json | null
          evidence_notes?: string | null
          id?: string
          manual_progress_percent?: number | null
          school_year?: number
          simec_date?: string | null
          simec_registered?: boolean | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          ai_analyzed_at?: string | null
          ai_justification?: string | null
          ai_progress_percent?: number | null
          conditionality_number?: number
          evidence_documents?: Json | null
          evidence_notes?: string | null
          id?: string
          manual_progress_percent?: number | null
          school_year?: number
          simec_date?: string | null
          simec_registered?: boolean | null
          status?: string | null
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      whatsapp_message_queue: {
        Row: {
          attempts: number | null
          created_at: string | null
          id: string
          message: string
          metadata: Json | null
          phone: string
          related_module: string | null
          sent_at: string | null
          status: string
          template: string | null
        }
        Insert: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          phone: string
          related_module?: string | null
          sent_at?: string | null
          status?: string
          template?: string | null
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          phone?: string
          related_module?: string | null
          sent_at?: string | null
          status?: string
          template?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_gov_api_secret: { Args: { p_api_name: string }; Returns: string }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      get_user_school_id: { Args: { _user_id: string }; Returns: string }
      lookup_pre_enrollment_by_protocol: {
        Args: { p_protocol: string }
        Returns: {
          called_at: string
          created_at: string
          desired_grade: string
          desired_shift: string
          enrolled_at: string
          guardian_name: string
          id: string
          position_in_queue: number
          protocol: string
          rejection_reason: string
          status: string
          status_updated_at: string
          student_name: string
        }[]
      }
      upsert_gov_api_secret: {
        Args: { p_api_config_id: string; p_client_secret: string }
        Returns: undefined
      }
      verify_document_by_code: {
        Args: { p_code: string }
        Returns: {
          document_type: string
          generated_at: string
          is_valid: boolean
        }[]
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
