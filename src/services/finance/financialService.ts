import { supabase } from "@/integrations/supabase/client";

export interface ExpenseFilters {
  programId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export async function getBudgetPrograms(year: number) {
  const { data, error } = await supabase
    .from("budget_programs")
    .select("*")
    .eq("academic_year", year)
    .order("name", { ascending: true });

  if (error) {
    console.error("Error fetching budget programs:", error);
    throw error;
  }

  return data || [];
}

export async function getExpenses(year: number, filters: ExpenseFilters = {}) {
  let query = supabase
    .from("expenses")
    .select("*, budget_programs(name, academic_year)")
    .order("date", { ascending: false });

  // Filter by year via the joined table
  // Since expenses might not have academic_year directly, we use the program's year
  // or a date range based on the year.
  
  if (filters.programId) {
    query = query.eq("program_id", filters.programId);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.startDate) {
    query = query.gte("date", filters.startDate);
  } else {
    // Default to the start of the selected year if no start date provided
    query = query.gte("date", `${year}-01-01`);
  }

  if (filters.endDate) {
    query = query.lte("date", filters.endDate);
  } else {
    // Default to the end of the selected year if no end date provided
    query = query.lte("date", `${year}-12-31`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching expenses:", error);
    throw error;
  }

  // Final client-side filtering for the year if needed (fallback)
  return (data || []).filter((e: any) => {
    if (!e.date) return false;
    const expenseYear = parseInt(e.date.split("-")[0]);
    return expenseYear === year;
  });
}

