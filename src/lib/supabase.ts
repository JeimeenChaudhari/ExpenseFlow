import { createClient } from '@supabase/supabase-js'
import type { User } from '@supabase/supabase-js'

const supabaseUrl = 'YOUR_SUPABASE_URL'
const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export interface Expense {
  id?: string
  user_id?: string
  amount: number
  category: string
  description: string
  date: string
  created_at?: string
  updated_at?: string
}

export type { User }