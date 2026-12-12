const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ResumenFinancieroPayload {
  negocio: string;
  totalVendido: number;
  totalGastado: number;
  gananciaLibre: number;
  efectivo: number;
  debito: number;
  deudaCredito: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      throw new Error('Falta configurar GEMINI_API_KEY en Supabase Secrets');
    }

    const {
      negocio,
      totalVendido,
      totalGastado,
      gananciaLibre,
      efectivo,
      debito,
      deudaCredito,
    }: ResumenFinancieroPayload = await req.json();

    const prompt = `Eres un asesor financiero práctico y directo para un emprendedor en México. Analiza estos números actuales del negocio "${negocio}":
- Vendido en el mes: $${totalVendido} MXN
- Gastado en el mes: $${totalGastado} MXN
- Ganancia libre: $${gananciaLibre} MXN
- Efectivo disponible global: $${efectivo} MXN
- Débito disponible global: $${debito} MXN
- Deuda en tarjetas de crédito: $${deudaCredito} MXN

Responde en español, en máximo 2 oraciones cortas y directas, dando una alerta o recomendación accionable basada en esos números (sin saludos ni relleno).`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Error al consultar Gemini');
    }

    const consejo: string =
      data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      'No se pudo generar un consejo en este momento.';

    return new Response(JSON.stringify({ consejo }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : 'Error interno';
    return new Response(JSON.stringify({ error: mensaje }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});