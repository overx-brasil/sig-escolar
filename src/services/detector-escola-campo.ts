import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  type RuralSchoolSignal,
  type RuralEligibilityCriteria
} from '@/features/detector-escola-campo/schema';

/**
 * DetectorDeEscolaDoCampo
 * Service for analyzing rural school data and determining potential eligibility 
 * for federal education programs targeting rural areas.
 */
export class DetectorDeEscolaDoCampo {
  /** Analyze school data for rural indicators and potential eligibility */
  async analyzeRuralSchools(): Promise<RuralSchoolSignal[]> {
    try {
      const { data: schools, error } = await supabase
        .from('schools')
        .select(`
          id,
          name,
          address,
          latitude,
          longitude,
          max_students,
          is_active
        `)
        .eq('is_active', true);

      if (error) throw error;
      
      // If no schools data, return demo data
      if (!schools || schools.length === 0) {
        return this.getDemoRuralSignals();
      }

      const signals: RuralSchoolSignal[] = [];

      for (const school of schools) {
        // In a real implementation, we would analyze multiple data points
        // For now, we'll simulate based on available data
        
        // Determine if school is potentially rural based on address/location
        const isPotentiallyRural = this.isPotentiallyRuralSchool(school);
        
        if (isPotentiallyRural) {
          const signal: RuralSchoolSignal = {
            id: `signal-${school.id}`,
            schoolName: school.name,
            schoolId: school.id,
            enrolledStudents: school.max_students || 0,
            location: {
              latitude: school.latitude || 0,
              longitude: school.longitude || 0,
              distanceToNearestUrbanCenter: this.calculateDistanceToUrbanCenter(school),
              zoneType: 'rural'
            },
            potentialEligibility: this.calculatePotentialEligibility(school),
            indications: this.getRuralIndications(school),
            estimatedImpactValue: this.calculateEstimatedImpact(school),
            confidence: this.calculateConfidence(school),
            recommendedAction: this.getRecommendedAction(school),
            source: 'SIG Escolar Analysis',
            lastUpdated: new Date().toISOString(),
            isDemo: false
          };

          signals.push(signal);
        }
      }

      return signals;
    } catch (error) {
      console.error('Erro ao analisar escolas rurais:', error);
      toast.error('Falha ao analisar dados de escolas rurais.');
      return this.getDemoRuralSignals();
    }
  }

  /** Check eligibility for specific rural programs */
  async checkProgramEligibility(schoolId: string): Promise<RuralEligibilityCriteria[]> {
    try {
      // In a real implementation, this would check against specific program requirements
      // For now, we'll return simulated eligibility data
      
      const programs = [
        {
          program: 'PDDE Campo',
          requirements: [
            'Escola localizada em zona rural',
            'Mais de 50% dos alunos dependentes de transporte escolar',
            'Infraestrutura adequada para receber recursos'
          ],
          currentStatus: 'partially_compliant',
          missingEvidence: ['Laudo técnico de transporte', 'Plano de utilização dos recursos'],
          actionItems: [
            'Solicitar vistoria da equipe técnica',
            'Elaborar plano de trabalho'
          ]
        },
        {
          program: 'PNAE',
          requirements: [
            'Cardápio nutricionalmente adequado',
            'Compra de 30% da agricultura familiar',
            'Adequação da cozinha escolar'
          ],
          currentStatus: 'not_evaluated',
          missingEvidence: ['Cardápio mensal', 'Notas fiscais de compra da agricultura familiar'],
          actionItems: [
            'Implementar cardápio saudável',
            'Estabelecer parcerias com agricultores locais'
          ]
        }
      ];

      return programs.map(p => ({
        ...p,
        lastUpdated: new Date().toISOString()
      })) as RuralEligibilityCriteria[];
    } catch (error) {
      console.error('Erro ao verificar elegibilidade para programas:', error);
      return [];
    }
  }

  /** Helper methods */
  private isPotentiallyRuralSchool(school: any): boolean {
    // Simple heuristic - in reality this would use more sophisticated analysis
    const address = school.address?.toLowerCase() || '';
    const ruralIndicators = ['rural', 'zona rural', 'distrito', 'povoado', 'vila', 'sítio', 'fazenda'];
    return ruralIndicators.some(indicator => address.includes(indicator));
  }

  private calculateDistanceToUrbanCenter(school: any): number | undefined {
    // In reality, this would use GIS calculations
    // For demo, return a random distance between 5-50km
    return Math.floor(Math.random() * 45) + 5;
  }

  private calculatePotentialEligibility(school: any): 'low' | 'medium' | 'high' {
    const distance = this.calculateDistanceToUrbanCenter(school) || 25;
    const studentCount = school.max_students || 0;
    
    // Schools further from urban centers with moderate student populations
    // have higher potential for rural programs
    if (distance > 30 && studentCount > 50) return 'high';
    if (distance > 15 && studentCount > 20) return 'medium';
    return 'low';
  }

  private getRuralIndications(school: any): string[] {
    const indications = [];
    const distance = this.calculateDistanceToUrbanCenter(school);
    
    if (distance && distance > 20) indications.push("Localização remota (>20km)");
    if (school.max_students && school.max_students < 100) indications.push("Escola de pequeno porte");
    
    return indications;
  }

  private calculateEstimatedImpact(school: any): number {
    return (school.max_students || 50) * 1200;
  }

  private calculateConfidence(school: any): number {
    return 0.85;
  }

  private getRecommendedAction(school: any): string {
    return "Proceder com vistoria in loco";
  }

  private getDemoRuralSignals(): RuralSchoolSignal[] {
    return [
      {
        id: "demo-1",
        schoolName: "Escola Rural Demo",
        schoolId: "sc-demo",
        enrolledStudents: 100,
        location: {
          latitude: 0,
          longitude: 0,
          distanceToNearestUrbanCenter: 20,
          zoneType: "rural"
        },
        potentialEligibility: "medium",
        indications: ["Demo"],
        estimatedImpactValue: 120000,
        confidence: 0.9,
        recommendedAction: "Vistoria",
        source: "Demo",
        lastUpdated: new Date().toISOString(),
        isDemo: true
      }
    ];
  }
}