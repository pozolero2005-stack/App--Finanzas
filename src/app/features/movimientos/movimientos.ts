import { Component, signal, computed, inject, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NegociosService } from '../../core/services/negocios.service';
import { CatalogosService, ItemCatalogo } from '../../core/services/catalogos.service';
import { TarjetasService } from '../../core/services/tarjetas.service';
import { MovimientosService, Venta, GastoNegocio, GastoCasa } from '../../core/services/movimientos.service';

interface VentaUI extends Venta { uid: string; }
interface GastoNegocioUI extends GastoNegocio { uid: string; }

export interface TraspasoForm {
  origen: 'efectivo' | 'debito';
  destino: 'efectivo' | 'debito' | 'credito';
  tarjeta_id: number | null;
  monto: number;
  nota: string;
}

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './movimientos.html',
  styleUrl: './movimientos.css',
})
export class Movimientos implements OnInit {
  private negociosSrv = inject(NegociosService);
  private catalogosSrv = inject(CatalogosService);
  private tarjetasSrv = inject(TarjetasService);
  private movimientosSrv = inject(MovimientosService);

  readonly metodosPago: ReadonlyArray<'efectivo' | 'debito' | 'transferencia' | 'credito'> = [
    'efectivo',
    'debito',
    'transferencia',
    'credito'
  ];
  readonly metodosOrigen: ReadonlyArray<'efectivo' | 'debito'> = ['efectivo', 'debito'];
  readonly metodosDestino: ReadonlyArray<'efectivo' | 'debito' | 'credito'> = [
    'efectivo',
    'debito',
    'credito'
  ];

  pestanaActiva = signal<'negocio' | 'personal' | 'traspaso'>('negocio');
  cargando = signal(false);
  mensajeFeedback = signal<{ texto: string; tipo: 'success' | 'danger' | null }>({ texto: '', tipo: null });

  itemsCatalogo = signal<ItemCatalogo[]>([]);
  tarjetas = computed(() => this.tarjetasSrv.listaTarjetas());

  productos = signal<VentaUI[]>([]);
  gastosOp = signal<GastoNegocioUI[]>([]);
  gastoPerso = signal<GastoCasa>(this.crearGastoCasaVacio());

  traspasoForm = signal<TraspasoForm>({
    origen: 'efectivo',
    destino: 'debito',
    tarjeta_id: null,
    monto: 0,
    nota: ''
  });

  totalVendido = computed(() =>
    this.productos().reduce((acc, p) => acc + (Number(p.cantidad || 0) * Number(p.precio_unitario || 0)), 0)
  );
  totalGastosOp = computed(() =>
    this.gastosOp().reduce((acc, g) => acc + Number(g.monto_total || 0), 0)
  );
  gananciaLibre = computed(() => Number(this.totalVendido()) - Number(this.totalGastosOp()));

  constructor() {
    effect(async () => {
      const idNegocio = this.negociosSrv.negocioActivoId();
      if (idNegocio) {
        const data = await this.catalogosSrv.cargarPorNegocio(idNegocio);
        this.itemsCatalogo.set(data);
      }
    });
  }

  async ngOnInit() {
    await this.tarjetasSrv.cargarTarjetas();
    if (this.negociosSrv.listaNegocios().length === 0) {
      await this.negociosSrv.cargarNegocios();
    }
    this.productos.set([this.crearVentaVacia()]);
    this.gastosOp.set([this.crearGastoNegocioVacio()]);
  }

  // --- HELPERS ---
  private fechaHoy(): string {
    return new Date().toISOString().split('T')[0];
  }

  private crearVentaVacia(): VentaUI {
    return {
      uid: crypto.randomUUID(),
      negocio_id: this.negociosSrv.negocioActivoId() || 0,
      catalogo_id: null,
      concepto: '',
      fecha: this.fechaHoy(),
      cantidad: 1,
      precio_unitario: 0,
      metodo_pago: 'efectivo'
    };
  }

  private crearGastoNegocioVacio(): GastoNegocioUI {
    return {
      uid: crypto.randomUUID(),
      negocio_id: this.negociosSrv.negocioActivoId() || 0,
      catalogo_id: null,
      fecha: this.fechaHoy(),
      concepto: '',
      tipo_gasto: 'operativo',
      cantidad: 1,
      precio_unitario: 0,
      monto_total: 0,
      metodo_pago: 'efectivo',
      tarjeta_id: null,
      meses: 1,
      pago_mensual: 0
    };
  }

  private crearGastoCasaVacio(): GastoCasa {
    return {
      fecha: this.fechaHoy(),
      concepto: '',
      categoria: 'Súper / Despensa',
      monto_total: 0,
      metodo_pago: 'efectivo',
      tarjeta_id: null,
      meses: 1,
      pago_mensual: 0
    };
  }

  // --- ACTUALIZACIONES ---
  actualizarVenta(uid: string, cambios: Partial<VentaUI>) {
    this.productos.update(lista => lista.map(p => p.uid === uid ? { ...p, ...cambios } : p));
  }

  actualizarGastoNegocio(uid: string, cambios: Partial<GastoNegocioUI>) {
    this.gastosOp.update(lista => lista.map(g => {
      if (g.uid !== uid) return g;
      const nuevoG = { ...g, ...cambios };
      if (nuevoG.metodo_pago !== 'credito') {
        nuevoG.tarjeta_id = null;
        nuevoG.meses = 1;
      }
      nuevoG.pago_mensual = Number(nuevoG.monto_total || 0) / (Number(nuevoG.meses) || 1);
      return nuevoG;
    }));
  }

  actualizarGastoPersonal(cambios: Partial<GastoCasa>) {
    this.gastoPerso.update(g => {
      const nuevo = { ...g, ...cambios };
      if (nuevo.metodo_pago !== 'credito') {
        nuevo.tarjeta_id = null;
        nuevo.meses = 1;
      }
      nuevo.pago_mensual = Number(nuevo.monto_total || 0) / (Number(nuevo.meses) || 1);
      return nuevo;
    });
  }

  actualizarTraspaso(cambios: Partial<TraspasoForm>) {
    this.traspasoForm.update(f => {
      const nuevo = { ...f, ...cambios };
      if (nuevo.origen === nuevo.destino) {
        nuevo.destino = nuevo.origen === 'efectivo' ? 'debito' : 'efectivo';
      }
      if (nuevo.destino !== 'credito') {
        nuevo.tarjeta_id = null;
      }
      return nuevo;
    });
  }

  // --- FILAS ---
  agregarFilaVenta() {
    this.productos.update(p => [...p, this.crearVentaVacia()]);
  }

  agregarFilaGasto() {
    this.gastosOp.update(g => [...g, this.crearGastoNegocioVacio()]);
  }

  quitarFila(tipo: 'venta' | 'gasto', uid: string) {
    if (tipo === 'venta') {
      this.productos.update(p => p.filter(v => v.uid !== uid));
      if (this.productos().length === 0) this.agregarFilaVenta();
    } else {
      this.gastosOp.update(g => g.filter(v => v.uid !== uid));
      if (this.gastosOp().length === 0) this.agregarFilaGasto();
    }
  }

  // --- GUARDADO ---
  async guardarMovimiento() {
    const negocioId = this.negociosSrv.negocioActivoId();
    const pestana = this.pestanaActiva();

    if (!negocioId && pestana === 'negocio') {
      this.mostrarMensaje('Selecciona un negocio activo.', 'danger');
      return;
    }

    this.cargando.set(true);

    try {
      if (pestana === 'negocio') {
        const vValidas = this.productos()
          .filter(v => v.concepto.trim() !== '' && Number(v.precio_unitario) > 0)
          .map(v => {
            const { uid, ...d } = v;
            return { ...d, negocio_id: negocioId!, fecha: this.fechaHoy(), cantidad: Number(v.cantidad) || 1 };
          });

        const gValidos = this.gastosOp()
          .filter(g => g.concepto.trim() !== '' && Number(g.monto_total) > 0)
          .map(g => {
            const { uid, ...d } = g;
            return {
              ...d,
              negocio_id: negocioId!,
              fecha: this.fechaHoy(),
              monto_total: Number(g.monto_total),
              pago_mensual: g.metodo_pago === 'credito' ? Number(g.monto_total) / (Number(g.meses) || 1) : Number(g.monto_total)
            };
          });

        if (vValidas.length === 0 && gValidos.length === 0) {
          throw new Error('No hay datos válidos.');
        }
        if (vValidas.length > 0) await this.movimientosSrv.guardarVentas(vValidas);
        if (gValidos.length > 0) await this.movimientosSrv.guardarGastosNegocio(gValidos);

      } else if (pestana === 'personal') {
        const g = this.gastoPerso();
        if (g.concepto.trim() === '' || Number(g.monto_total) <= 0) {
          throw new Error('Datos inválidos.');
        }
        const gValido = {
          ...g,
          fecha: this.fechaHoy(),
          monto_total: Number(g.monto_total),
          pago_mensual: g.metodo_pago === 'credito' ? Number(g.monto_total) / (Number(g.meses) || 1) : Number(g.monto_total)
        };
        await this.movimientosSrv.guardarGastosCasa([gValido]);

      } else if (pestana === 'traspaso') {
        const { origen, destino, tarjeta_id, monto, nota } = this.traspasoForm();
        if (Number(monto) <= 0) {
          throw new Error('El monto debe ser mayor a 0.');
        }

        if (destino === 'credito') {
          if (!tarjeta_id) {
            throw new Error('Selecciona una tarjeta de crédito.');
          }
          const rawPeriodo = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(new Date());
          const periodo = rawPeriodo.charAt(0).toUpperCase() + rawPeriodo.slice(1).replace(' de ', ' ');
          await this.tarjetasSrv.registrarPago(Number(tarjeta_id), Number(monto), periodo, origen);
        } else {
          await this.movimientosSrv.guardarTraspaso({
            fecha: this.fechaHoy(),
            origen,
            destino,
            monto: Number(monto),
            nota: nota.trim() || null
          });
        }
      }

      this.limpiarFormularios();
      await this.tarjetasSrv.cargarTarjetas();
      this.mostrarMensaje('¡Guardado con éxito!', 'success');
    } catch (error: unknown) {
      const mensaje = error instanceof Error ? error.message : 'Error al guardar.';
      this.mostrarMensaje(mensaje, 'danger');
    } finally {
      this.cargando.set(false);
    }
  }

  private limpiarFormularios() {
    this.productos.set([this.crearVentaVacia()]);
    this.gastosOp.set([this.crearGastoNegocioVacio()]);
    this.gastoPerso.set(this.crearGastoCasaVacio());
    this.traspasoForm.set({ origen: 'efectivo', destino: 'debito', tarjeta_id: null, monto: 0, nota: '' });
  }

  private mostrarMensaje(texto: string, tipo: 'success' | 'danger') {
    this.mensajeFeedback.set({ texto, tipo });
    setTimeout(() => this.mensajeFeedback.set({ texto: '', tipo: null }), 4000);
  }
}