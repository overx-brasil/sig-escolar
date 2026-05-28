import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

Deno.serve(async (req) => {
  const traceId = crypto.randomUUID()
  
  try {
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // 1. Scan for items expiring in 7 days
    const today = new Date().toISOString().split('T')[0]
    const next7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    const { data: expiringItems, error: fetchError } = await supabaseAdmin
      .from('meal_inventory')
      .select('id, item_name, expiration_date, school_id, lote')
      .gte('expiration_date', today)
      .lte('expiration_date', next7Days)

    if (fetchError) throw fetchError

    if (!expiringItems || expiringItems.length === 0) {
      return new Response(JSON.stringify({ message: 'No items near expiration.', traceId }), {
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // 2. Generate Alerts
    const alerts = expiringItems.map(item => {
      const diff = Math.ceil((new Date(item.expiration_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      return {
        inventory_id: item.id,
        school_id: item.school_id,
        produto: item.item_name,
        lote: item.lote,
        data_validade: item.expiration_date,
        tipo: diff <= 3 ? 'vencimento_3d' : 'vencimento_7d',
        status: 'pendente'
      }
    })

    const { error: alertError } = await supabaseAdmin
      .from('meal_inventory_alerts')
      .upsert(alerts, { onConflict: 'inventory_id, tipo' }) // Assuming unique constraint or logic to avoid duplicate spam

    if (alertError) throw alertError

    return new Response(JSON.stringify({ 
      success: true, 
      alerts_generated: alerts.length,
      traceId 
    }), { headers: { 'Content-Type': 'application/json' } })

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message, traceId }), { 
      status: 500, 
      headers: { 'Content-Type': 'application/json' } 
    })
  }
})
