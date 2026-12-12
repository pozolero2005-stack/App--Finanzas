import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

// --- INTERFACES DE LAS VISTAS ---

export interface SaldoDisponible {
  efectivo_disponible: number;
  debito_disponible: number;
}

export interface CalendarioDiario {
  negocio_id: number;
  fecha: string;
  total_vendido: number;
  total_gastado: number;
  margen_libre: number;
}

export interface ResumenAnual {
  negocio_id: number;
  anio: number;
  mes: number;
  total_vendido: number;
  total_gastado: number;
  margen_libre: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private supabase = inject(SupabaseService).supabase;

  // --- SIGNALS DE ESTADO ---
  saldos = signal<SaldoDisponible>({ efectivo_disponible: 0, debito_disponible: 0 });
  calendarioDiario = signal<CalendarioDiario[]>([]);
  resumenAnual = signal<ResumenAnual[]>([]);
  cargando = signal<boolean>(false);

  /**
   * 1. Carga los saldos líquidos actuales (Efectivo y Débito).
   * Usa maybeSingle para evitar error 406 si la vista está vacía.
   */
  async obtenerSaldosGlobales() {
    this.cargando.set(true);
    const { data, error } = await this.supabase
      .from('vista_saldos_disponibles')
      .select('efectivo_disponible, debito_disponible')
      .maybeSingle();

    if (error) {
      console.error('Error al cargar saldos:', error.message);
    }

    // Si no hay datos (null), reseteamos a 0
    this.saldos.set(data || { efectivo_disponible: 0, debito_disponible: 0 });
    this.cargando.set(false);
  }

  /**
   * 2. Carga el detalle día por día de un negocio en un mes específico.
   * @param negocioId ID del negocio activo
   * @param mes Número de mes (1-12)
   * @param anio Año (YYYY)
   */
  async obtenerCalendarioMensual(negocioId: number, mes: number, anio: number) {
    this.cargando.set(true);

    // Creamos el rango de fechas (Inicio y fin de mes)
    const fechaInicio = `${anio}-${mes.toString().padStart(2, '0')}-01`;
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const fechaFin = `${anio}-${mes.toString().padStart(2, '0')}-${ultimoDia}`;

    const { data, error } = await this.supabase
      .from('vista_calendario_diario')
      .select('*')
      .eq('negocio_id', negocioId)
      .gte('fecha', fechaInicio)
      .lte('fecha', fechaFin)
      .order('fecha', { ascending: true });

    if (!error && data) {
      this.calendarioDiario.set(data as CalendarioDiario[]);
    }
    this.cargando.set(false);
  }

  /**
   * 3. Carga el resumen de todos los meses de un año para un negocio.
   * @param negocioId ID del negocio activo
   * @param anio Año (YYYY)
   */
  async obtenerResumenAnual(negocioId: number, anio: number) {
    this.cargando.set(true);
    const { data, error } = await this.supabase
      .from('vista_resumen_anual')
      .select('*')
      .eq('negocio_id', negocioId)
      .eq('anio', anio)
      .order('mes', { ascending: true });

    if (!error && data) {
      this.resumenAnual.set(data as ResumenAnual[]);
    }
    this.cargando.set(false);
  }

  /**
   * Método de conveniencia para cargar todo lo relacionado a un negocio de un solo golpe.
   */
  async cargarMetricasNegocio(negocioId: number, anio: number, mes: number) {
    await Promise.all([
      this.obtenerSaldosGlobales(),
      this.obtenerCalendarioMensual(negocioId, mes, anio),
      this.obtenerResumenAnual(negocioId, anio)
    ]);
  }
}