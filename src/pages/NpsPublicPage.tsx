import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { NpsPublicForm } from "@/components/avaliacoes/NpsPublicForm";
import { Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect } from "react";

export default function NpsPublicPage() {
  const { token } = useParams<{ token: string }>();

  const { data: survey, isLoading, error } = useQuery({
    queryKey: ["nps_public_survey", token],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nps_surveys")
        .select("*")
        .eq("public_token", token!)
        .eq("is_active", true)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!token,
  });

  // Log access when survey is loaded
  useEffect(() => {
    if (survey?.id) {
      supabase.from("nps_access_log").insert({
        survey_id: survey.id,
        user_agent: navigator.userAgent,
      }).then(() => {});
    }
  }, [survey?.id]);

  const { data: questions } = useQuery({
    queryKey: ["nps_public_questions", survey?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("nps_questions")
        .select("*")
        .eq("survey_id", survey!.id)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    enabled: !!survey?.id,
  });

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      {isLoading ? (
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      ) : error || !survey ? (
        <Card className="max-w-md w-full">
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
            <h2 className="text-xl font-bold mb-2">Pesquisa não encontrada</h2>
            <p className="text-muted-foreground">Esta pesquisa não existe ou não está mais ativa.</p>
          </CardContent>
        </Card>
      ) : (
        <NpsPublicForm survey={survey} questions={questions || []} />
      )}
    </div>
  );
}
