import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface ItemCatalogo {
  id: number;
  negocio_id: number;
  nombre: string;
  tipo: 'venta' | 'gasto';
  precio_unitario: number;
  presentacion?: string;
  activo: boolean;
}

@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private supabase = inject(SupabaseService).supabase;

  async cargarPorNegocio(negocioId: number) {
    const { data } = await this.supabase
      .from('catalogos')
      .select('*')
      .eq('negocio_id', negocioId)
      .eq('activo', true);
    return data as ItemCatalogo[] || [];
  }

  async guardarItem(item: Partial<ItemCatalogo>) {
    return await this.supabase.from('catalogos').insert([item]);
  }

  async actualizarItem(id: number, cambios: Partial<ItemCatalogo>) {
    return await this.supabase.from('catalogos').update(cambios).eq('id', id);
  }

  async eliminarItem(id: number) {
    // Borrado lógico para no perder historial
    return await this.supabase.from('catalogos').update({ activo: false }).eq('id', id);
  }
}
  