import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

// --- INTERFACES PARA TIPOS DE DATOS ---

export interface Venta {
  id?: number;
  negocio_id: number;
  catalogo_id: number | null;
  concepto: string;
  fecha: string;
  cantidad: number;
  precio_unitario: number;
  metodo_pago: 'efectivo' | 'debito' | 'transferencia';
}

export interface GastoNegocio {
  id?: number;
  negocio_id: number;
  catalogo_id: number | null;
  fecha: string;
  concepto: string;
  tipo_gasto: string;
  cantidad: number;
  precio_unitario: number;
  monto_total: number;
  metodo_pago: 'efectivo' | 'debito' | 'transferencia' | 'credito';
  tarjeta_id: number | null;
  meses: number;
  pago_mensual: number;
}

export interface GastoCasa {
  id?: number;
  fecha: string;
  concepto: string;
  categoria: string;
  monto_total: number;
  metodo_pago: 'efectivo' | 'debito' | 'transferencia' | 'credito';
  tarjeta_id: number | null;
  meses: number;
  pago_mensual: number;
}

export interface IngresoHogar {
  id?: number;
  fecha: string;
  fuente: string;
  monto: number;
  metodo_pago: 'efectivo' | 'debito' | 'transferencia';
  nota: string | null;
}

export interface Traspaso {
  id?: number;
  fecha: string;
  origen: 'efectivo' | 'debito';
  destino: 'efectivo' | 'debito' | 'credito';
  monto: number;
  nota: string | null;
}

@Injectable({ providedIn: 'root' })
export class MovimientosService {
  private supabase = inject(SupabaseService).supabase;

  // --- MÉTODOS DE INSERCIÓN ---

  async guardarVentas(ventas: Venta[]) {
    return await this.supabase.from('ventas').insert(ventas);
  }

  async guardarGastosNegocio(gastos: GastoNegocio[]) {
    return await this.supabase.from('gastos_negocio').insert(gastos);
  }

  async guardarGastosCasa(gastos: GastoCasa[]) {
    return await this.supabase.from('gastos_casa').insert(gastos);
  }

  async guardarIngresoHogar(ingreso: IngresoHogar) {
    return await this.supabase.from('ingresos_hogar').insert([ingreso]);
  }

  async guardarTraspaso(traspaso: Traspaso) {
    return await this.supabase.from('traspasos').insert([traspaso]);
  }

  // --- MÉTODOS DE CONSULTA (LISTAR) ---

  async obtenerVentasPorNegocio(negocioId: number) {
    const { data, error } = await this.supabase
      .from('ventas')
      .select('*')
      .eq('negocio_id', negocioId)
      .order('fecha', { ascending: false });
    return { data: data as Venta[] | null, error };
  }

  async obtenerGastosNegocio(negocioId: number) {
    const { data, error } = await this.supabase
      .from('gastos_negocio')
      .select('*')
      .eq('negocio_id', negocioId)
      .order('fecha', { ascending: false });
    return { data: data as GastoNegocio[] | null, error };
  }

  async obtenerGastosCasa() {
    const { data, error } = await this.supabase
      .from('gastos_casa')
      .select('*')
      .order('fecha', { ascending: false });
    return { data: data as GastoCasa[] | null, error };
  }

  async obtenerIngresosHogar() {
    const { data, error } = await this.supabase
      .from('ingresos_hogar')
      .select('*')
      .order('fecha', { ascending: false });
    return { data: data as IngresoHogar[] | null, error };
  }

  // --- MÉTODOS DE ELIMINACIÓN ---

  async eliminarRegistro(tabla: string, id: number) {
    return await this.supabase.from(tabla).delete().eq('id', id);
  }

  /**
   * Elimina todos los movimientos (ventas y gastos operativos) de un día específico
   * para un negocio determinado.
   */
  async eliminarDiaNegocio(negocioId: number, fecha: string) {
    // 1. Borrar ventas del día
    const resVentas = await this.supabase
      .from('ventas')
      .delete()
      .eq('negocio_id', negocioId)
      .eq('fecha', fecha);

    // 2. Borrar gastos operativos del día
    const resGastos = await this.supabase
      .from('gastos_negocio')
      .delete()
      .eq('negocio_id', negocioId)
      .eq('fecha', fecha);

    return { resVentas, resGastos };
  }
}