import { Component, signal, computed, inject, effect, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';
import { NegociosService } from '../../core/services/negocios.service';
import { TarjetasService } from '../../core/services/tarjetas.service';

// Interfaz para el modelo unificado de la UI
export interface GastoUI {
  id: number;
  fecha: string;
  concepto: string;
  categoria: string;
  monto_total: number;
  metodo_pago: string;
  tarjeta_nombre: string;
  origen: 'negocio' | 'casa';
  meses: number;
  pago_mensual: number;
}

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './catalogos.html',
  styleUrl: './catalogos.css',
})
export class Catalogos implements OnInit {
  // Inyección de servicios
  private supabase = inject(SupabaseService).supabase;
  public ns = inject(NegociosService);
  private ts = inject(TarjetasService);

  // Signals de estado
  gastos = signal<GastoUI[]>([]);
  cargando = signal(false);
  busqueda = signal('');
  filtroOrigen = signal<'todos' | 'negocio' | 'casa'>('todos');

  constructor() {
    // Recarga automática si cambia el negocio activo
    effect(() => {
      const idNegocio = this.ns.negocioActivoId();
      if (idNegocio) {
        this.cargarHistorial();
      }
    });
  }

  async ngOnInit() {
    // Asegurar que las tarjetas estén cargadas para el cruce de nombres
    if (this.ts.listaTarjetas().length === 0) {
      await this.ts.cargarTarjetas();
    }
    this.cargarHistorial();
  }

  async cargarHistorial() {
    const idNegocio = this.ns.negocioActivoId();
    if (!idNegocio) return;

    this.cargando.set(true);

    try {
      // 1. Consultar Gastos de Negocio
      const { data: gNegocio, error: errN } = await this.supabase
        .from('gastos_negocio')
        .select('*')
        .eq('negocio_id', idNegocio)
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false });

      if (errN) throw errN;

      // 2. Consultar Gastos de Casa
      const { data: gCasa, error: errC } = await this.supabase
        .from('gastos_casa')
        .select('*')
        .order('fecha', { ascending: false })
        .order('created_at', { ascending: false });

      if (errC) throw errC;

      // 3. Mapear y unificar
      const listaTarjetas = this.ts.listaTarjetas();

      const negocioMapeados: GastoUI[] = (gNegocio || []).map(g => ({
        id: g.id,
        fecha: g.fecha,
        concepto: g.concepto,
        categoria: g.tipo_gasto || 'Operativo',
        monto_total: Number(g.monto_total),
        metodo_pago: g.metodo_pago,
        tarjeta_nombre: listaTarjetas.find(t => t.id === g.tarjeta_id)?.nombre || '',
        origen: 'negocio',
        meses: g.meses || 1,
        pago_mensual: Number(g.pago_mensual || g.monto_total)
      }));

      const casaMapeados: GastoUI[] = (gCasa || []).map(g => ({
        id: g.id,
        fecha: g.fecha,
        concepto: g.concepto,
        categoria: g.categoria || 'Hogar',
        monto_total: Number(g.monto_total),
        metodo_pago: g.metodo_pago,
        tarjeta_nombre: listaTarjetas.find(t => t.id === g.tarjeta_id)?.nombre || '',
        origen: 'casa',
        meses: g.meses || 1,
        pago_mensual: Number(g.pago_mensual || g.monto_total)
      }));

      // 4. Combinar y ordenar por fecha descendente
      const unificados = [...negocioMapeados, ...casaMapeados].sort((a, b) => 
        new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      );

      this.gastos.set(unificados);

    } catch (error) {
      console.error('Error cargando historial:', error);
    } finally {
      this.cargando.set(false);
    }
  }

  // --- FILTRADO Y CÁLCULOS ---

  gastosFiltrados = computed(() => {
    const texto = this.busqueda().toLowerCase().trim();
    const origen = this.filtroOrigen();

    return this.gastos().filter(g => {
      const cumpleTexto = g.concepto.toLowerCase().includes(texto) || 
                          g.categoria.toLowerCase().includes(texto);
      const cumpleOrigen = origen === 'todos' || g.origen === origen;
      return cumpleTexto && cumpleOrigen;
    });
  });

  totalFiltrado = computed(() => {
    return this.gastosFiltrados().reduce((acc, g) => acc + g.monto_total, 0);
  });

  // --- ACCIONES ---

  async eliminarGasto(item: GastoUI) {
    const confirmacion = confirm(`¿Estás seguro de eliminar el gasto: "${item.concepto}"?`);
    if (!confirmacion) return;

    const tabla = item.origen === 'negocio' ? 'gastos_negocio' : 'gastos_casa';

    try {
      const { error } = await this.supabase
        .from(tabla)
        .delete()
        .eq('id', item.id);

      if (error) throw error;

      // Recargar lista local y saldos de tarjetas
      await this.cargarHistorial();
      await this.ts.cargarTarjetas();

    } catch (error) {
      console.error('Error al eliminar:', error);
      alert('No se pudo eliminar el registro.');
    }
  }
}