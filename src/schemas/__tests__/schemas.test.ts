import { describe, it, expect } from "vitest";
import { studentSchema, studentListSchema } from "../studentSchema";
import { teacherSchema, teacherListSchema } from "../teacherSchema";
import { schoolSchema, schoolListSchema } from "../schoolsSchema";
import { classSchema, classListSchema } from "../classSchema";
import { budgetProgramSchema, expenseSchema, budgetProgramListSchema } from "../financialSchema";
import { transportVehicleSchema, transportRouteSchema, transportListSchema } from "../transportSchema";
import { auditLogSchema, auditLogListSchema } from "../auditSchema";
import { lessonPlanSchema, bnccSkillSchema, ciebSkillSchema, lessonPlanListSchema } from "../planningSchema";

describe("Student Schema", () => {
  it("should validate a valid student", () => {
    const validStudent = {
      id: "student-1",
      full_name: "João Silva Santos",
      birth_date: "2010-05-14",
      cpf: "123.456.789-01",
      school_id: "school-1",
      situation: "Ativo",
      guardian_name: "Maria Silva",
      guardian_phone: "(88) 99988-7766",
      is_active: true,
    };

    const result = studentSchema.safeParse(validStudent);
    expect(result.success).toBe(true);
  });

  it("should reject student with short name", () => {
    const invalidStudent = {
      id: "student-1",
      full_name: "Jo",
    };

    const result = studentSchema.safeParse(invalidStudent);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("at least 3 character");
  });

  it("should accept UUID format for id", () => {
    const validStudent = {
      id: "550e8400-e29b-41d4-a716-446655440000",
      full_name: "Maria Oliveira",
    };

    const result = studentSchema.safeParse(validStudent);
    expect(result.success).toBe(true);
  });

  it("should default is_active to true", () => {
    const studentWithoutActive = {
      id: "student-1",
      full_name: "Pedro Santos",
    };

    const result = studentSchema.parse(studentWithoutActive);
    expect(result.is_active).toBe(true);
  });

  it("should default situation to 'Matriculado'", () => {
    const studentWithoutSituation = {
      id: "student-1",
      full_name: "Ana Beatriz",
    };

    const result = studentSchema.parse(studentWithoutSituation);
    expect(result.situation).toBe("Matriculado");
  });

  it("should validate list of students", () => {
    const students = [
      { id: "student-1", full_name: "Aluno 1" },
      { id: "student-2", full_name: "Aluno 2" },
    ];

    const result = studentListSchema.safeParse(students);
    expect(result.success).toBe(true);
  });
});

describe("Teacher Schema", () => {
  it("should validate a valid teacher", () => {
    const validTeacher = {
      id: "teacher-1",
      full_name: "Professor Marcos Antônio",
      cpf: "456.789.012-34",
      email: "marcos@edu.ce.gov.br",
      functional_status: "Ativo",
      is_active: true,
    };

    const result = teacherSchema.safeParse(validTeacher);
    expect(result.success).toBe(true);
  });

  it("should reject teacher with invalid email", () => {
    const invalidTeacher = {
      id: "teacher-1",
      full_name: "Professor Teste",
      email: "invalid-email",
    };

    const result = teacherSchema.safeParse(invalidTeacher);
    expect(result.success).toBe(false);
  });

  it("should default functional_status to 'Ativo'", () => {
    const teacherWithoutStatus = {
      id: "teacher-1",
      full_name: "Ana Paula",
    };

    const result = teacherSchema.parse(teacherWithoutStatus);
    expect(result.functional_status).toBe("Ativo");
  });

  it("should default is_active to true", () => {
    const teacherWithoutActive = {
      id: "teacher-1",
      full_name: "Carlos Eduardo",
    };

    const result = teacherSchema.parse(teacherWithoutActive);
    expect(result.is_active).toBe(true);
  });

  it("should validate list of teachers", () => {
    const teachers = [
      { id: "teacher-1", full_name: "Prof 1" },
      { id: "teacher-2", full_name: "Prof 2" },
    ];

    const result = teacherListSchema.safeParse(teachers);
    expect(result.success).toBe(true);
  });
});

describe("School Schema", () => {
  it("should validate a valid school", () => {
    const validSchool = {
      id: "school-1",
      name: "EEMTI Júlia Catunda",
      code_inep: "23078456",
      address: "Rua João Rodrigues, 120",
      city: "Santa Quitéria",
      state: "CE",
      principal_name: "Maria do Socorro",
      max_students: 450,
      is_active: true,
    };

    const result = schoolSchema.safeParse(validSchool);
    expect(result.success).toBe(true);
  });

  it("should reject school with short name", () => {
    const invalidSchool = {
      id: "school-1",
      name: "Es",
    };

    const result = schoolSchema.safeParse(invalidSchool);
    expect(result.success).toBe(false);
  });

  it("should reject school with invalid email", () => {
    const schoolWithInvalidEmail = {
      id: "school-1",
      name: "Escola Municipal Teste",
      email: "invalid-email",
    };

    const result = schoolSchema.safeParse(schoolWithInvalidEmail);
    expect(result.success).toBe(false);
  });

  it("should default max_students to 0", () => {
    const schoolWithoutMax = {
      id: "school-1",
      name: "Escola Teste",
    };

    const result = schoolSchema.parse(schoolWithoutMax);
    expect(result.max_students).toBe(0);
  });

  it("should reject negative max_students", () => {
    const schoolWithNegativeMax = {
      id: "school-1",
      name: "Escola Teste",
      max_students: -10,
    };

    const result = schoolSchema.safeParse(schoolWithNegativeMax);
    expect(result.success).toBe(false);
  });

  it("should default is_active to true", () => {
    const schoolWithoutActive = {
      id: "school-1",
      name: "Escola Ativa",
    };

    const result = schoolSchema.parse(schoolWithoutActive);
    expect(result.is_active).toBe(true);
  });

  it("should validate list of schools", () => {
    const schools = [
      { id: "school-1", name: "Escola 1" },
      { id: "school-2", name: "Escola 2" },
    ];

    const result = schoolListSchema.safeParse(schools);
    expect(result.success).toBe(true);
  });
});

describe("Class Schema", () => {
  it("should validate a valid class", () => {
    const validClass = {
      id: "class-1",
      school_id: "school-1",
      name: "1º Ano A - Manhã",
      grade_level: "1º Ano",
      shift: "Manhã",
      academic_year: 2024,
      max_students: 30,
      is_active: true,
    };

    const result = classSchema.safeParse(validClass);
    expect(result.success).toBe(true);
  });

  it("should reject class without school_id", () => {
    const invalidClass = {
      id: "class-1",
      name: "Turma Teste",
    };

    const result = classSchema.safeParse(invalidClass);
    expect(result.success).toBe(false);
  });

  it("should default academic_year to current year", () => {
    const classWithoutYear = {
      id: "class-1",
      school_id: "school-1",
      name: "Turma sem Ano",
    };

    const result = classSchema.parse(classWithoutYear);
    expect(result.academic_year).toBe(new Date().getFullYear());
  });

  it("should default max_students to 30", () => {
    const classWithoutMax = {
      id: "class-1",
      school_id: "school-1",
      name: "Turma Padrão",
    };

    const result = classSchema.parse(classWithoutMax);
    expect(result.max_students).toBe(30);
  });

  it("should default is_active to true", () => {
    const classWithoutActive = {
      id: "class-1",
      school_id: "school-1",
      name: "Turma Ativa",
    };

    const result = classSchema.parse(classWithoutActive);
    expect(result.is_active).toBe(true);
  });

  it("should validate list of classes", () => {
    const classes = [
      { id: "class-1", school_id: "school-1", name: "Turma 1" },
      { id: "class-2", school_id: "school-1", name: "Turma 2" },
    ];

    const result = classListSchema.safeParse(classes);
    expect(result.success).toBe(true);
  });
});

describe("Financial Schema", () => {
  it("should validate budget program", () => {
    const validProgram = {
      id: "prog-1",
      name: "Manutenção Predial",
      category: "Infraestrutura",
      total_budget: 250000.00,
      executed_amount: 185000.00,
      academic_year: 2024,
    };

    const result = budgetProgramSchema.safeParse(validProgram);
    expect(result.success).toBe(true);
  });

  it("should validate expense", () => {
    const validExpense = {
      id: "exp-1",
      program_id: "prog-1",
      amount: 12500.00,
      date: "2024-03-05",
      description: "Reforma telhado bloco A",
      status: "Pago",
    };

    const result = expenseSchema.safeParse(validExpense);
    expect(result.success).toBe(true);
  });

  it("should reject expense with negative amount", () => {
    const invalidExpense = {
      id: "exp-1",
      program_id: "prog-1",
      amount: -500,
      date: "2024-03-05",
      description: "Despesa inválida",
    };

    const result = expenseSchema.safeParse(invalidExpense);
    expect(result.success).toBe(false);
  });

  it("should default status to 'Pendente'", () => {
    const expenseWithoutStatus = {
      id: "exp-1",
      program_id: "prog-1",
      amount: 1000,
    };

    const result = expenseSchema.parse(expenseWithoutStatus);
    expect(result.status).toBe("Pendente");
  });

  it("should validate list of budget programs", () => {
    const programs = [
      { id: "prog-1", name: "Programa 1" },
      { id: "prog-2", name: "Programa 2" },
    ];

    const result = budgetProgramListSchema.safeParse(programs);
    expect(result.success).toBe(true);
  });
});

describe("Transport Schema", () => {
  it("should validate transport vehicle", () => {
    const validVehicle = {
      id: "veh-1",
      plate: "HTX-1234",
      model: "Mercedes-Benz LO 916",
      driver_name: "José Ferreira",
      capacity: 32,
      is_active: true,
    };

    const result = transportVehicleSchema.safeParse(validVehicle);
    expect(result.success).toBe(true);
  });

  it("should validate transport route", () => {
    const validRoute = {
      id: "route-1",
      name: "Rota 01 - Centro / Piracicaba",
      vehicle_id: "veh-1",
      school_id: "school-1",
      km_total: 12.5,
      shift: "Manhã",
      is_active: true,
    };

    const result = transportRouteSchema.safeParse(validRoute);
    expect(result.success).toBe(true);
  });

  it("should reject vehicle with invalid plate", () => {
    const invalidVehicle = {
      id: "veh-1",
      plate: "ABC",
      model: "Van",
    };

    const result = transportVehicleSchema.safeParse(invalidVehicle);
    expect(result.success).toBe(false);
  });

  it("should default capacity to 0", () => {
    const vehicleWithoutCapacity = {
      id: "veh-1",
      plate: "ABC-1234",
      model: "Van",
    };

    const result = transportVehicleSchema.parse(vehicleWithoutCapacity);
    expect(result.capacity).toBe(0);
  });

  it("should validate list of vehicles", () => {
    const vehicles = [
      { id: "veh-1", plate: "ABC-1234", model: "Van" },
      { id: "veh-2", plate: "DEF-5678", model: "Ônibus" },
    ];

    const result = transportListSchema.safeParse(vehicles);
    expect(result.success).toBe(true);
  });
});

describe("Audit Schema", () => {
  it("should validate audit log", () => {
    const validAudit = {
      id: "log-1",
      user_id: "user-1",
      user_name: "Admin Sistema",
      action: "UPDATE",
      module: "Acadêmico",
      description: "Alteração de nota",
      table_name: "grades",
      record_id: "grd-1",
      created_at: new Date().toISOString(),
      school_id: "school-1",
    };

    const result = auditLogSchema.safeParse(validAudit);
    expect(result.success).toBe(true);
  });

  it("should accept all valid actions", () => {
    const actions = ["CREATE", "UPDATE", "DELETE", "READ", "EXPORT"];

    actions.forEach(action => {
      const auditLog = {
        id: "log-1",
        user_id: "user-1",
        action,
        module: "Teste",
        description: "Teste",
        table_name: "test",
        record_id: "1",
        created_at: new Date().toISOString(),
      };

      const result = auditLogSchema.safeParse(auditLog);
      expect(result.success).toBe(true);
    });
  });

  it("should validate list of audit logs", () => {
    const logs = [
      { id: "log-1", action: "CREATE", module: "Test", table_name: "test", record_id: "1" },
      { id: "log-2", action: "UPDATE", module: "Test", table_name: "test", record_id: "2" },
    ];

    const result = auditLogListSchema.safeParse(logs);
    expect(result.success).toBe(true);
  });
});

describe("Planning Schema", () => {
  it("should validate lesson plan", () => {
    const validPlan = {
      id: "plan-1",
      title: "Alfabetização Quântica",
      objectives: "Desenvolver percepção de leitura",
      content: "Leitura dirigida",
      methodology: "Roda de conversa",
      plan_date: "2026-04-10",
      class_id: "class-1",
      subject_id: "sub-1",
      status: "Aprovado",
    };

    const result = lessonPlanSchema.safeParse(validPlan);
    expect(result.success).toBe(true);
  });

  it("should validate BNCC skill", () => {
    const validSkill = {
      id: "bncc-1",
      code: "EF01LP01",
      skill_description: "Reconhecer textos escritos",
      education_level: "Ensino Fundamental",
      grade_range: "1º ano",
      component: "Língua Portuguesa",
      is_active: true,
    };

    const result = bnccSkillSchema.safeParse(validSkill);
    expect(result.success).toBe(true);
  });

  it("should validate CIEB skill", () => {
    const validCiebSkill = {
      id: "cieb-1",
      code: "CD1AL01",
      axis_code: "CD",
      grade: "1º Ano",
      skill_description: "Algoritmos básicos",
      is_active: true,
    };

    const result = ciebSkillSchema.safeParse(validCiebSkill);
    expect(result.success).toBe(true);
  });

  it("should default status to 'Rascunho'", () => {
    const planWithoutStatus = {
      id: "plan-1",
      title: "Plano Teste",
      plan_date: "2026-04-10",
    };

    const result = lessonPlanSchema.parse(planWithoutStatus);
    expect(result.status).toBe("Rascunho");
  });

  it("should validate list of lesson plans", () => {
    const plans = [
      { id: "plan-1", title: "Plano 1", plan_date: "2026-04-10" },
      { id: "plan-2", title: "Plano 2", plan_date: "2026-04-11" },
    ];

    const result = lessonPlanListSchema.safeParse(plans);
    expect(result.success).toBe(true);
  });
});
