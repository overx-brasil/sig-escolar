import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { PDFDocument, rgb, StandardFonts } from "https://cdn.skypack.dev/pdf-lib"

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  try {
    const { projectId } = await req.json()
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Fetch project data
    const { data: project, error } = await supabase
      .from('ods_projects')
      .select('*')
      .eq('id', projectId)
      .single()

    if (error) throw error

    // Generate PDF
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([600, 800])
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    
    page.drawText(`DOSSIÊ TÉCNICO: ${project.title}`, {
      x: 50,
      y: 750,
      size: 20,
      font,
      color: rgb(0, 0.2, 0.5),
    })

    page.drawText(`ODS Realcionado: ${project.ods_goal}`, {
      x: 50,
      y: 720,
      size: 12,
    })

    page.drawText(project.description || '', {
      x: 50,
      y: 680,
      size: 10,
      maxWidth: 500,
    })

    const pdfBytes = await pdfDoc.save()

    return new Response(pdfBytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="projeto_${projectId}.pdf"`,
        "Access-Control-Allow-Origin": "*",
      },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
    })
  }
})
