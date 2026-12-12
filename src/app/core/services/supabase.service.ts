import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export interface EstadisticasFinancieras {
  negocio: string;
  totalVendido: number;
  totalGastado: number;
  gananciaLibre: number;
  efectivo: number;
  debito: number;
  deudaCredito: number;
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  public supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
  }

  /**
   * Invoca la Edge Function de Supabase para obtener consejos financieros.
   */
  async invocarAsesorIA(stats: EstadisticasFinancieras): Promise<string> {
    const { data, error } = await this.supabase.functions.invoke('asesor-ia', {
      body: stats
    });

    if (error) {
      console.error('Error IA:', error);
      throw new Error('No se pudo obtener el consejo de la IA.');
    }

    // Se espera que la función devuelva { consejo: "texto..." }
    return data.consejo || 'La IA no devolvió un consejo claro.';
  }
}