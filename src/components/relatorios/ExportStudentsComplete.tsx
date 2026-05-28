import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileDown, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { exportToCsv } from "@/lib/exportCsv";
import { toast } from "sonner";

interface ExportStudentsCompleteProps {
  selectedSchool: string;
  academicYear: number;
}

export default function ExportStudentsComplete({ selectedSchool, academicYear }: ExportStudentsCompleteProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      let query = supabase.from("enrollments").select(`
        student_id, status, academic_year,
        students(full_name, cpf, birth_date, gender, father_name, father_cpf, mother_name, mother_cpf, guardian_name, guardian_phone, guardian_email, address_street, address_neighborhood, address_city, address_cep),
        classes(name, schools(name))
      `).eq("academic_year", academicYear).eq("status", "Matriculado");
      if (selectedSchool !== "all") {
        query = query.eq("classes.school_id", selectedSchool);
      }
      const { data, error } = await query;
      if (error) throw error;

      const headers = ["Nome","CPF","Nascimento","Gênero","Pai","CPF Pai","Mãe","CPF Mãe","Responsável","Tel. Responsável","Email Responsável","Escola","Turma","Rua","Bairro","Cidade","CEP"];
      const rows = (data || []).map((e: any) => {
        const s = e.students || {};
        const c = e.classes || {};
        const sc = c.schools || {};
        return [
          s.full_name || "", s.cpf || "", s.birth_date || "", s.gender || "",
          s.father_name || "", s.father_cpf || "", s.mother_name || "", s.mother_cpf || "",
          s.guardian_name || "", s.guardian_phone || "", s.guardian_email || "",
          sc.name || "", c.name || "",
          s.address_street || "", s.address_neighborhood || "", s.address_city || "", s.address_cep || "",
        ];
      });

      exportToCsv("alunos_completo.csv", headers, rows);
      toast.success(`${rows.length} alunos exportados!`);
    } catch (err: any) {
      toast.error(err.message || "Erro ao exportar");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Exportar Alunos Completo (CSV)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Exporta todos os alunos matriculados com 17 colunas: dados pessoais, filiação, responsável, escola, turma e endereço.
        </p>
        <Button onClick={handleExport} disabled={exporting}>
          {exporting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileDown className="h-4 w-4 mr-2" />}
          Exportar Alunos Completo (CSV)
        </Button>
      </CardContent>
    </Card>
  );
}
