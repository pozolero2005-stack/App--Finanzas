import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface Tarjeta {
  id: number;
  nombre: string;
  tipo: 'credito' | 'debito';
  ultimos_digitos: string;
  limite_credito: number;
  saldo_inicial: number;
  dia_corte: number | null;
  dia_limite_pago: number | null;
  color: string;
  activa: boolean;
  saldo_utilizado?: number; // Calculado dinámicamente
}

@Injectable({ providedIn: 'root' })
export class TarjetasService {
  private supabase = inject(SupabaseService).supabase;
  listaTarjetas = signal<Tarjeta[]>([]);

  async cargarTarjetas() {
    const { data: tarjetas, error } = await this.supabase
      .from('tarjetas')
      .select('*')
      .eq('activa', true);

    if (error || !tarjetas) return;

    // Calculamos el saldo utilizado sumando gastos de casa y negocio, y restando pagos
    const tarjetasConSaldo = await Promise.all(tarjetas.map(async (t) => {
      if (t.tipo !== 'credito') return { ...t, saldo_utilizado: 0 };
      
      // 1. Gastos de Casa cargados a esta tarjeta
      const { data: gCasa } = await this.supabase
        .from('gastos_casa')
        .select('monto_total')
        .eq('tarjeta_id', t.id);

      // 2. Gastos de Negocio cargados a esta tarjeta
      const { data: gNegocio } = await this.supabase
        .from('gastos_negocio')
        .select('monto_total')
        .eq('tarjeta_id', t.id);

      // 3. Pagos realizados a esta tarjeta
      const { data: pagos } = await this.supabase
        .from('pagos_tarjeta')
        .select('monto')
        .eq('tarjeta_id', t.id);

      const totalGastado = (gCasa?.reduce((acc, g) => acc + (g.monto_total || 0), 0) || 0) + 
                           (gNegocio?.reduce((acc, g) => acc + (g.monto_total || 0), 0) || 0);
      
      const totalPagado = pagos?.reduce((acc, p) => acc + (p.monto || 0), 0) || 0;

      return { ...t, saldo_utilizado: totalGastado - totalPagado };
    }));

    this.listaTarjetas.set(tarjetasConSaldo as Tarjeta[]);
  }

  async agregarTarjeta(nueva: Partial<Tarjeta>) {
    const { data, error } = await this.supabase
      .from('tarjetas')
      .insert([nueva])
      .select()
      .single();

    if (!error) await this.cargarTarjetas();
    return { data, error };
  }

  async registrarPago(tarjetaId: number, monto: number, periodo: string, metodo: string = 'transferencia') {
    const { error } = await this.supabase
      .from('pagos_tarjeta')
      .insert([{ 
        tarjeta_id: tarjetaId, 
        monto: monto, 
        periodo: periodo,
        metodo_origen: metodo,
        fecha: new Date().toISOString()
      }]);

    if (!error) await this.cargarTarjetas();
    return { error };
  }
}