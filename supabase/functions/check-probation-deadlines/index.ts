import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

Deno.serve(async (req) => {
  const traceId = crypto.randomUUID()
  
  try {
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const now = new Date()
    const in15Days = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // 1. Fetch probation records with upcoming evaluation deadlines
    const { data: schedules, error: fetchError } = await supabaseAdmin
      .from('probation_schedule')
      .select(`
        id, 
        teacher_id, 
        avaliacao_1_prazo, 
        avaliacao_2_prazo, 
        avaliacao_3_prazo,
        teachers (full_name)
      `)
      .or(`avaliacao_1_prazo.lte.${in15Days},avaliacao_2_prazo.lte.${in15Days},avaliacao_3_prazo.lte.${in15Days}`)
      .eq('status_geral', 'em_estagio')

    if (fetchError) throw fetchError

    if (!schedules || schedules.length === 0) {
      return new Response(JSON.stringify({ message: 'No upcoming deadlines.', traceId }), {
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // 2. Generate Notifications
    const notifications = []
    for (const schedule of schedules) {
      const teacherName = (schedule.teachers as any)?.full_name || 'Servidor'
      
      // Determine which phase is expiring (simplified logic)
      if (schedule.avaliacao_1_prazo && new Date(schedule.avaliacao_1_prazo) <= new Date(in15Days)) {
         notifications.push({
           title: 'Prazo de Estágio Probatório (1ª Fase)',
           message: `A 1ª avaliação de ${teacherName} deve ser realizada até ${new Date(schedule.avaliacao_1_prazo).toLocaleDateString('pt-BR')}.`,
           type: 'warning',
           module: 'professores',
           metadata: { schedule_id: schedule.id, phase: 1 }
         })
      }
      // logic could be repeated for phase 2 and 3 if they haven't been evaluated yet
    }

    if (notifications.length > 0) {
       // Insert notifications for all 'secretaria_educacao' users
       const { data: secretaries } = await supabaseAdmin
         .from('profiles')
         .select('id')
         .eq('role', 'secretaria_educacao')

       if (secretaries) {
          const finalPayload = []
          for (const sec of secretaries) {
             for (const notif of notifications) {
                finalPayload.push({ ...notif, user_id: sec.id })
             }
          }
          await supabaseAdmin.from('notifications').insert(finalPayload)
       }
    }

    return new Response(JSON.stringify({ 
      success: true, 
      notifications_sent: notifications.length,
      traceId 
    }), { headers: { 'Content-Type': 'application/json' } })

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message, traceId }), { 
      status: 500, 
      headers: { 'Content-Type': 'application/json' } 
    })
  }
})
