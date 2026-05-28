import { z } from "zod";

export const budgetProgramSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("prog-")),
  name: z.string().min(3),
  category: z.string().nullable().optional(),
  total_budget: z.number().nonnegative().optional().default(0),
  executed_amount: z.number().nonnegative().optional().default(0),
  academic_year: z.number().int().optional().default(new Date().getFullYear()),
  school_id: z.string().nullable().optional(),
});

export const expenseSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("exp-")),
  program_id: z.string().nullable().optional(),
  amount: z.number().nonnegative().optional().default(0),
  date: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  status: z.string().optional().default("Pendente"),
  school_id: z.string().nullable().optional(),
  budget_programs: z.object({
    name: z.string()
  }).nullable().optional(),
});

export const budgetProgramListSchema = z.array(budgetProgramSchema);
export const expenseListSchema = z.array(expenseSchema);

export type BudgetProgram = z.infer<typeof budgetProgramSchema>;
export type Expense = z.infer<typeof expenseSchema>;
