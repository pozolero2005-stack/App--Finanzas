import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NegociosService } from '../../core/services/negocios.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { TarjetasService } from '../../core/services/tarjetas.service';
import { SupabaseService, EstadisticasFinancieras } from '../../core/services/supabase.service';
import { MovimientosService } from '../../core/services/movimientos.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  // Inyección de servicios
  public ns = inject(NegociosService);
  public ds = inject(DashboardService);
  private ts = inject(TarjetasService);
  private supabaseSrv = inject(SupabaseService);
  private movSrv = inject(MovimientosService);
  private authSrv = inject(AuthService);

  // Estado de la UI
  vistaActual = signal<'diario' | 'anual'>('diario');
  menuNegociosAbierto = signal(false);
  formNuevoNegocioAbierto = signal(false);
  nombreNuevoNegocio = signal('');
  
  // Estado del Asesor IA
  consejoIA = signal<string>("Presiona el botón para analizar tus números actuales.");
  analizandoIA = signal<boolean>(false);
  
  // Selección de día para borrado
  diaSeleccionado = signal<{ fecha: string; num: number; v: number; g: number } | null>(null);

  // Manejo de fechas para navegación
  fechaNavegacion = signal(new Date());
  mesActual = computed(() => this.fechaNavegacion().getMonth() + 1);
  anioActual = computed(() => this.fechaNavegacion().getFullYear());

  // Propiedades para el Calendario Real
  diasSemana = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  // Calcula cuántos huecos vacíos hay antes del día 1 (Lunes = 0, Domingo = 6)
  diasVaciosInicio = computed(() => {
    const primerDiaMes = new Date(this.anioActual(), this.mesActual() - 1, 1).getDay();
    const espacios = (primerDiaMes + 6) % 7;
    return Array.from({ length: espacios }, (_, i) => i);
  });

  deudaTotalCredito = computed(() => 
    this.ts.listaTarjetas()
      .filter(t => t.tipo === 'credito')
      .reduce((acc, t) => acc + (t.saldo_utilizado || 0), 0)
  );

  mesAnioTexto = computed(() => {
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${meses[this.mesActual() - 1]} ${this.anioActual()}`;
  });

  diasCalendario = computed(() => {
    const anio = this.anioActual();
    const mes = this.mesActual();
    const diasEnMes = new Date(anio, mes, 0).getDate();
    const hoy = new Date();
    const datosDB = this.ds.calendarioDiario();

    return Array.from({ length: diasEnMes }, (_, i) => {
      const diaNum = i + 1;
      const fechaStr = `${anio}-${mes.toString().padStart(2, '0')}-${diaNum.toString().padStart(2, '0')}`;
      const registro = datosDB.find(d => d.fecha === fechaStr);
      
      return {
        num: diaNum,
        fechaStr: fechaStr,
        v: registro?.total_vendido || 0,
        g: registro?.total_gastado || 0,
        hoy: hoy.getDate() === diaNum && hoy.getMonth() + 1 === mes && hoy.getFullYear() === anio
      };
    });
  });

  constructor() {
    effect(() => {
      const id = this.ns.negocioActivoId();
      if (id) {
        this.diaSeleccionado.set(null);
        this.ds.obtenerCalendarioMensual(id, this.mesActual(), this.anioActual());
        this.ds.obtenerResumenAnual(id, this.anioActual());
      }
    });
  }

  async ngOnInit() {
    await Promise.all([
      this.ns.cargarNegocios(),
      this.ts.cargarTarjetas(),
      this.ds.obtenerSaldosGlobales()
    ]);
  }

  // --- ACCIÓN DE SALIDA ---
  async salir() {
    await this.authSrv.signOut();
  }

  // --- ACCIONES DE CALENDARIO ---
  seleccionarDia(dia: { fechaStr: string; num: number; v: number; g: number }) {
    if (this.diaSeleccionado()?.fecha === dia.fechaStr) {
      this.diaSeleccionado.set(null);
    } else {
      this.diaSeleccionado.set({
        fecha: dia.fechaStr,
        num: dia.num,
        v: dia.v,
        g: dia.g
      });
    }
  }

  async eliminarDiaSeleccionado() {
    const dia = this.diaSeleccionado();
    const idNegocio = this.ns.negocioActivoId();
    if (!dia || !idNegocio) return;

    const confirmar = confirm(`¿Estás seguro de ELIMINAR permanentemente todas las ventas y gastos del día ${dia.num} de ${this.mesAnioTexto()}?`);
    
    if (confirmar) {
      try {
        await this.movSrv.eliminarDiaNegocio(idNegocio, dia.fecha);
        await Promise.all([
          this.ds.cargarMetricasNegocio(idNegocio, this.anioActual(), this.mesActual()),
          this.ts.cargarTarjetas()
        ]);
        this.diaSeleccionado.set(null);
      } catch (error) {
        console.error('Error al eliminar día:', error);
      }
    }
  }

  async analizarConIA() {
    const negocio = this.ns.negocioActual();
    if (!negocio) return;
    this.analizandoIA.set(true);
    this.consejoIA.set("Analizando tus finanzas con IA...");
    try {
      const stats = this.ds.calendarioDiario();
      const totalVendido = stats.reduce((acc, s) => acc + s.total_vendido, 0);
      const totalGastado = stats.reduce((acc, s) => acc + s.total_gastado, 0);
      const payload: EstadisticasFinancieras = {
        negocio: negocio.nombre,
        totalVendido: totalVendido,
        totalGastado: totalGastado,
        gananciaLibre: totalVendido - totalGastado,
        efectivo: this.ds.saldos().efectivo_disponible,
        debito: this.ds.saldos().debito_disponible,
        deudaCredito: this.deudaTotalCredito()
      };
      const respuesta = await this.supabaseSrv.invocarAsesorIA(payload);
      this.consejoIA.set(respuesta);
    } catch (error) {
      this.consejoIA.set("Ocurrió un error al conectar con el servidor de IA.");
    } finally {
      this.analizandoIA.set(false);
    }
  }

  cambiarMes(delta: number) {
    this.diaSeleccionado.set(null);
    const nuevaFecha = new Date(this.fechaNavegacion());
    nuevaFecha.setMonth(nuevaFecha.getMonth() + delta);
    this.fechaNavegacion.set(nuevaFecha);
  }

  async agregarNegocio() {
    if (!this.nombreNuevoNegocio().trim()) return;
    const { error } = await this.ns.crearNegocio(this.nombreNuevoNegocio());
    if (!error) {
      this.nombreNuevoNegocio.set('');
      this.formNuevoNegocioAbierto.set(false);
    }
  }
}