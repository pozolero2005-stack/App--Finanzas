import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface Negocio {
  id: number;
  nombre: string;
  descripcion: string;
  es_principal: boolean;
}

@Injectable({ providedIn: 'root' })
export class NegociosService {
  private supabase = inject(SupabaseService).supabase;
  private readonly STORAGE_KEY = 'negocio_activo_id';

  listaNegocios = signal<Negocio[]>([]);
  negocioActivoId = signal<number | null>(this.obtenerIdGuardado());

  // Computado para obtener el nombre del negocio seleccionado
  negocioActual = computed(() => 
    this.listaNegocios().find(n => n.id === this.negocioActivoId())
  );

  constructor() {
    // Guardar automáticamente en localStorage cada vez que cambie el negocio activo
    effect(() => {
      const id = this.negocioActivoId();
      if (id !== null) {
        localStorage.setItem(this.STORAGE_KEY, String(id));
      } else {
        localStorage.removeItem(this.STORAGE_KEY);
      }
    });
  }

  private obtenerIdGuardado(): number | null {
    const guardado = localStorage.getItem(this.STORAGE_KEY);
    if (!guardado) return null;
    const parsed = Number(guardado);
    return Number.isNaN(parsed) ? null : parsed;
  }

  async cargarNegocios() {
    const { data } = await this.supabase
      .from('negocios')
      .select('*')
      .eq('activo', true);

    if (data) {
      this.listaNegocios.set(data);

      // Respetar el negocio guardado si sigue existiendo y activo
      const idActual = this.negocioActivoId();
      const existeActual = idActual !== null && data.some(n => n.id === idActual);

      if (!existeActual) {
        const principal = data.find(n => n.es_principal) || data[0];
        this.negocioActivoId.set(principal ? principal.id : null);
      }
    }
  }

  async crearNegocio(nombre: string) {
    const { data, error } = await this.supabase
      .from('negocios')
      .insert([{ nombre, activo: true }])
      .select()
      .single();

    if (data) {
      this.listaNegocios.update(lista => [...lista, data]);
      this.negocioActivoId.set(data.id);
    }
    return { data, error };
  }
}