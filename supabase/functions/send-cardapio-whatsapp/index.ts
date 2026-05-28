import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

// Zod Validation
const RequestSchema = z.object({
  school_id: z.string().uuid(),
  semana_inicio: z.string().date(),
  semana_fim: z.string().date(),
})

// Environment Variables
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

Deno.serve(async (req) => {
  const traceId = crypto.randomUUID()
  
  try {
    // 1. Validate Input
    const { school_id, semana_inicio, semana_fim } = RequestSchema.parse(await req.json())

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // 2. Fetch Approved Menu
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('meal_items')
      .select('*')
      .eq('school_id', school_id)
      .eq('whatsapp_approved', true)
      .gte('date', semana_inicio)
      .lte('date', semana_fim)
      .order('date', { ascending: true })
      .order('meal_type', { ascending: true })

    if (menuError) throw new Error(`Erro ao buscar cardápio: ${menuError.message}`)
    if (!menuItems || menuItems.length === 0) throw new Error('Cardápio não encontrado ou não aprovado.')

    // 3. Format Message
     let message = `🍽️ *Cardápio Semanal*\n📅 ${semana_inicio.split('-').reverse().join('/')} a ${semana_fim.split('-').reverse().join('/')}\n\n`
    
    // Group by date
    const grouped = menuItems.reduce((acc: any, item: any) => {
      if (!acc[item.date]) acc[item.date] = {}
      acc[item.date][item.meal_type] = item.description // Assuming 'description' field exists
      return acc
    }, {})

    for (const [date, meals] of Object.entries(grouped)) {
      const dateFmt = date.split('-').reverse().join('/')
      message += `📌 *${['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][new Date(date).getDay()]}, ${dateFmt}:\n`
      if (meals['Café']) message += `☕ Café: ${meals['Café']}\n`
      if (meals['Almoço']) message += `🍽️ Almoço: ${meals['Almoço']}\n`
      if (meals['Lanche']) message += `🍎 Lanche: ${meals['Lanche']}\n`
      message += `\n`
    }
    message += `_🌾 30% Agricultura Familiar (PNAE)_`

    // 4. Fetch Parents
    // Note: Assuming table structure 'parent_student_links' and 'users_profile' with 'whatsapp_opt_in'
    // Adjust table names if different in actual schema
    const { data: parents, error: parentError } = await supabaseAdmin
      .from('parent_student_links')
      .select(`
        users_profile (phone),
        students (school_id)
      `)
      .eq('students.school_id', school_id)
      .eq('users_profile.whatsapp_opt_in', true)

    if (parentError) throw new Error(`Erro ao buscar responsáveis: ${parentError.message}`)

    // 5. Send WhatsApp (Queue Insert)
    let sentCount = 0
    let errorCount = 0

    if (parents && parents.length > 0) {
      const queuePayload = parents.map(p => ({
        to: p.users_profile?.phone,
        message: message,
        school_id: school_id,
        type: 'cardapio_semanal'
      }))

      const { error: queueError } = await supabaseAdmin
        .from('send_whatsapp_queue') // Assuming this table exists based on prompt context
        .insert(queuePayload)

      if (queueError) {
        errorCount = queuePayload.length
        console.error('Erro ao enfileirar mensagens:', queueError)
      } else {
        sentCount = queuePayload.length
      }
    }

    // 6. Log Send
    await supabaseAdmin
      .from('whatsapp_cardapio_sends')
      .insert({
        school_id,
        semana_inicio,
        semana_fim,
        cardapio_json: grouped,
        mensagem_texto: message,
        total_destinatarios: parents?.length || 0,
        total_entregues: sentCount,
        total_erros: errorCount,
        status: errorCount > 0 ? 'parcial' : 'concluido'
      })

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, errors: errorCount, traceId }),
      { headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId } }
    )

  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message, traceId }),
      { status: 400, headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId } }
    )
  }
})
