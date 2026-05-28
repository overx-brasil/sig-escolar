import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { CheckCircle } from "lucide-react";

interface Props {
  survey: any;
  questions: any[];
}

export function NpsPublicForm({ survey, questions }: Props) {
  const [npsScore, setNpsScore] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [respondentName, setRespondentName] = useState("");
  const [respondentType, setRespondentType] = useState(survey.target_audience || "comunidade");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const answersArray = Object.entries(answers).map(([question_id, value]) => ({ question_id, value }));
      const { error } = await supabase.from("nps_responses").insert({
        survey_id: survey.id,
        respondent_name: respondentName || null,
        respondent_type: respondentType,
        nps_score: npsScore,
        comment: comment || null,
        answers: answersArray,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Resposta enviada com sucesso!");
    },
    onError: () => toast.error("Erro ao enviar resposta. Tente novamente."),
  });

  if (submitted) {
    return (
      <Card className="max-w-lg mx-auto">
        <CardContent className="py-16 text-center">
          <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
          <h2 className="text-2xl font-bold mb-2">Obrigado!</h2>
          <p className="text-muted-foreground">Sua resposta foi registrada com sucesso.</p>
        </CardContent>
      </Card>
    );
  }

  const npsQuestion = questions.find((q) => q.question_type === "nps_score");
  const otherQuestions = questions.filter((q) => q.question_type !== "nps_score");

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{survey.title}</CardTitle>
        {survey.description && <p className="text-sm text-muted-foreground">{survey.description}</p>}
      </CardHeader>
      <CardContent className="space-y-6">
        {!survey.is_anonymous && (
          <div>
            <Label>Seu nome (opcional)</Label>
            <Input value={respondentName} onChange={(e) => setRespondentName(e.target.value)} placeholder="Nome..." />
          </div>
        )}

        {npsQuestion && (
          <div className="space-y-3">
            <Label className="text-base font-medium">{npsQuestion.question_text}</Label>
            <div className="flex flex-wrap gap-2 justify-center">
              {Array.from({ length: 11 }, (_, i) => (
                <button
                  key={i}
                  onClick={() => setNpsScore(i)}
                  className={`w-11 h-11 rounded-lg border-2 font-semibold text-sm transition-all ${
                    npsScore === i
                      ? i <= 6
                        ? "border-red-500 bg-red-50 text-red-700"
                        : i <= 8
                        ? "border-yellow-500 bg-yellow-50 text-yellow-700"
                        : "border-green-500 bg-green-50 text-green-700"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground px-1">
              <span>Nada provável</span>
              <span>Muito provável</span>
            </div>
          </div>
        )}

        {otherQuestions.map((q: any) => (
          <div key={q.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {q.question_text} {q.is_required && <span className="text-destructive">*</span>}
            </Label>
            {q.question_type === "text" && (
              <Textarea
                value={answers[q.id] || ""}
                onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                rows={3}
                placeholder="Sua resposta..."
              />
            )}
            {q.question_type === "rating_5" && (
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setAnswers({ ...answers, [q.id]: n.toString() })}
                    className={`w-10 h-10 rounded-lg border-2 font-semibold text-sm transition-all ${
                      answers[q.id] === n.toString() ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
            {q.question_type === "multiple_choice" && q.options && (
              <RadioGroup value={answers[q.id] || ""} onValueChange={(v) => setAnswers({ ...answers, [q.id]: v })}>
                {(Array.isArray(q.options) ? q.options : []).map((opt: string, i: number) => (
                  <div key={i} className="flex items-center space-x-2">
                    <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
                    <Label htmlFor={`${q.id}-${i}`} className="font-normal">{opt}</Label>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>
        ))}

        <div>
          <Label>Comentário adicional</Label>
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Deixe seu comentário..." />
        </div>

        <Button
          onClick={() => submitMutation.mutate()}
          disabled={submitMutation.isPending || (npsQuestion && npsScore === null)}
          className="w-full"
          size="lg"
        >
          {submitMutation.isPending ? "Enviando..." : "Enviar Resposta"}
        </Button>
      </CardContent>
    </Card>
  );
}
