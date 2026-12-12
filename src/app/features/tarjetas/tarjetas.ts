import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TarjetasService, Tarjeta } from '../../core/services/tarjetas.service';

@Component({
  selector: 'app-tarjetas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tarjetas.html',
  styleUrl: './tarjetas.css',
})
export class Tarjetas implements OnInit {
  public ts = inject(TarjetasService);

  tarjetaActivaId = signal<number | null>(null);
  tarjetaSeleccionada = computed<Tarjeta>(() => {
    const lista = this.ts.listaTarjetas();
    const encontrada = lista.find(t => t.id === this.tarjetaActivaId());
    return encontrada ?? lista[0] ?? this.fallback;
  });

  private fallback: Tarjeta = {
    id: 0,
    nombre: 'Sin Tarjetas',
    tipo: 'debito',
    ultimos_digitos: '0000',
    limite_credito: 0,
    saldo_inicial: 0,
    dia_corte: null,
    dia_limite_pago: null,
    color: '#1a1a1a',
    activa: false
  };

  mostrarForm = signal(false);

  // Calendario automático según el mes y año actual
  private readonly hoy = new Date();
  readonly diasSemana = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  readonly diaHoy = this.hoy.getDate();

  readonly mesAnioActual = computed(() => {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return `${meses[this.hoy.getMonth()]} ${this.hoy.getFullYear()}`;
  });

  readonly diasVaciosInicio = computed(() => {
    const primerDiaSemana = new Date(this.hoy.getFullYear(), this.hoy.getMonth(), 1).getDay();
    const offsetLunes = (primerDiaSemana + 6) % 7;
    return Array.from({ length: offsetLunes }, (_, i) => i);
  });

  readonly diasCalendario = computed(() => {
    const totalDias = new Date(this.hoy.getFullYear(), this.hoy.getMonth() + 1, 0).getDate();
    return Array.from({ length: totalDias }, (_, i) => i + 1);
  });

  // SEÑALES DEL FORMULARIO
  fNombre = signal('');
  fTipo = signal<'credito' | 'debito'>('credito');
  fUltimosDigitos = signal('');
  fLimite = signal(0);
  fCorte = signal(1);
  fPago = signal(1);
  fSaldoInicial = signal(0);

  ngOnInit() {
    this.ts.cargarTarjetas();
  }

  seleccionarTarjeta(id: number) {
    this.tarjetaActivaId.set(id);
  }

  async agregarTarjeta() {
    if (!this.fNombre().trim()) return;

    const payload: Partial<Tarjeta> = {
      nombre: this.fNombre(),
      tipo: this.fTipo(),
      ultimos_digitos: this.fUltimosDigitos(),
      color: this.fTipo() === 'credito' ? '#76C72C' : '#FACC15',
      limite_credito: this.fTipo() === 'credito' ? this.fLimite() : 0,
      saldo_inicial: this.fTipo() === 'debito' ? this.fSaldoInicial() : 0,
      dia_corte: this.fTipo() === 'credito' ? this.fCorte() : null,
      dia_limite_pago: this.fTipo() === 'credito' ? this.fPago() : null,
      activa: true
    };

    const { error } = await this.ts.agregarTarjeta(payload);
    if (!error) {
      this.mostrarForm.set(false);
      this.limpiarForm();
    }
  }

  private limpiarForm() {
    this.fNombre.set('');
    this.fUltimosDigitos.set('');
    this.fLimite.set(0);
    this.fSaldoInicial.set(0);
  }
}