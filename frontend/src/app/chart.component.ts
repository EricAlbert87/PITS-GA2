
import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnChanges,
  OnDestroy,
  NgZone
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';

export interface ChartPoint {
  label: string;
  value: number;
  color?: string;
}

@Component({
  selector: 'app-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="chart-card">

      <h2>{{ title }}</h2>

      <p class="chart-description">
        {{ description }}
      </p>

      <div class="chart-container">
        <canvas
          #canvas
          role="img"
          [attr.aria-label]="title">
        </canvas>
      </div>

      <small *ngIf="selectable">
        Cliquez sur un élément du graphique pour
        consulter les données associées.
      </small>

      <details class="chart-details">

        <summary>Consulter les valeurs du graphique</summary>

        <div
          class="chart-value"
          *ngFor="let point of points">

          <button
            *ngIf="selectable"
            class="link"
            (click)="pointSelected.emit(point.label)">
            {{ point.label }}
          </button>

          <span *ngIf="!selectable">
            {{ point.label }}
          </span>

          <b [class.red]="point.value < 0">
            {{ formatMoney(point.value) }}
          </b>

        </div>

      </details>

    </article>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .chart-card {
      height: 100%;
      padding: 20px;
      background: #ffffff;
      border: 1px solid #dce5ec;
      border-radius: 9px;
    }

    .chart-card h2 {
      font-size: 16px;
      margin: 0 0 5px;
      color: #182b40;
    }

    .chart-description {
      color: #76879a;
      font-size: 12px;
      margin-bottom: 15px;
    }

    .chart-container {
      position: relative;
      width: 100%;
      height: 280px;
      margin-bottom: 12px;
    }

    .chart-details {
      border-top: 1px solid #e8edf1;
      padding-top: 12px;
      margin-top: 12px;
      color: #687b90;
      font-size: 12px;
    }

    .chart-details summary {
      cursor: pointer;
    }

    .chart-value {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 1px solid #edf2f6;
    }

    .chart-value button {
      color: #168181;
      cursor: pointer;
    }

    @media (max-width: 650px) {
      .chart-container {
        height: 240px;
      }

      .chart-card {
        padding: 12px;
      }
    }
  `]
})
export class ChartComponent
  implements AfterViewInit, OnChanges, OnDestroy {

  @Input() title = '';
  @Input() description = '';
  @Input() kind: 'bar' | 'line' = 'bar';
  @Input() points: ChartPoint[] = [];
  @Input() selectable = false;

  @Output() pointSelected = new EventEmitter<string>();

  @ViewChild('canvas')
  canvas?: ElementRef<HTMLCanvasElement>;

  private chart?: Chart<'bar' | 'line', number[], string>;
  private signature = '';

  constructor(private zone: NgZone) {}

  ngAfterViewInit(): void {
    this.drawChart();
  }

  ngOnChanges(): void {
    this.drawChart();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  formatMoney(value: number): string {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(value);
  }

  private drawChart(): void {
    if (!this.canvas) {
      return;
    }

    const signature = JSON.stringify({
      kind: this.kind,
      points: this.points,
      selectable: this.selectable
    });

    if (signature === this.signature) {
      return;
    }

    this.signature = signature;

    this.chart?.destroy();

    const colors = this.points.map(point =>
      point.color ||
      (point.value < 0 ? '#b54146' : '#168181')
    );

    this.chart = new Chart<'bar' | 'line', number[], string>(
      this.canvas.nativeElement,
      {
        type: this.kind,

        data: {
          labels: this.points.map(point => point.label),

          datasets: [{
            label: 'Montant en CAD',

            data: this.points.map(point => point.value),

            backgroundColor: this.kind === 'line'
              ? 'rgba(22, 129, 129, 0.12)'
              : colors,

            borderColor: this.kind === 'line'
              ? '#168181'
              : colors,

            borderWidth: this.kind === 'line' ? 3 : 1,

            ...(this.kind === 'line'
              ? {
                  fill: true,
                  tension: 0.25,
                  pointRadius: 4,
                  pointHoverRadius: 7,
                  pointBackgroundColor: '#168181'
                }
              : {
                  borderRadius: 6,
                  maxBarThickness: 65
                })
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,
          locale: 'fr-CA',

          animation: {
            duration: 350
          },

          interaction: {
            mode: 'nearest',
            intersect: false
          },

          plugins: {
            legend: {
              display: false
            },

            tooltip: {
              backgroundColor: '#111f34',
              titleColor: '#ffffff',
              bodyColor: '#ffffff',
              padding: 12,
              displayColors: false,

              callbacks: {
                label: context =>
                  this.formatMoney(context.parsed.y ?? 0)
              }
            }
          },

          scales: {
            x: {
              grid: {
                display: false
              },

              ticks: {
                color: '#687b90',
                maxRotation: 45,
                font: {
                  size: 11
                }
              }
            },

            y: {
              beginAtZero: true,

              grid: {
                color: '#e8edf1'
              },

              ticks: {
                color: '#687b90',

                callback: value =>
                  this.formatMoney(Number(value))
              }
            }
          },

          onHover: (_event, elements, chart) => {
            chart.canvas.style.cursor =
              this.selectable && elements.length
                ? 'pointer'
                : 'default';
          },

          onClick: (_event, elements) => {
            if (!this.selectable || !elements.length) {
              return;
            }

            const point = this.points[elements[0].index];

            if (point) {
              this.zone.run(() => {
                this.pointSelected.emit(point.label);
              });
            }
          }
        }
      }
    );
  }
}
