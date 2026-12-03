
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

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
      <p>{{ description }}</p>

      <p *ngIf="!points.length">
        Aucune donnée disponible.
      </p>

      <svg
        *ngIf="kind === 'line' && points.length"
        viewBox="0 0 600 220"
        role="img"
        [attr.aria-label]="title">

        <line
          *ngFor="let v of ticks"
          x1="65"
          x2="580"
          [attr.y1]="y(v)"
          [attr.y2]="y(v)"
          stroke="#dce5ec" />

        <text
          *ngFor="let v of ticks"
          x="60"
          [attr.y]="y(v) + 4"
          text-anchor="end"
          font-size="10"
          fill="#687b90">
          {{ compact(v) }}
        </text>

        <line
          x1="65"
          x2="580"
          [attr.y1]="y(0)"
          [attr.y2]="y(0)"
          stroke="#8a9caf" />

        <polyline
          [attr.points]="linePoints"
          fill="none"
          stroke="#168181"
          stroke-width="3"
          stroke-linejoin="round" />

        <g *ngFor="let p of points; let i = index">

          <circle
            [attr.cx]="x(i)"
            [attr.cy]="y(p.value)"
            [attr.r]="selected === p.label ? 7 : 4"
            [attr.fill]="color(p)"
            [class.clickable]="selectable"
            (click)="pick(p)">
            <title>
              {{ p.label }} : {{ money(p.value) }}
            </title>
          </circle>

          <text
            [attr.x]="x(i)"
            y="205"
            text-anchor="middle"
            font-size="10"
            fill="#687b90">
            {{ p.label.slice(0, 3) }}
          </text>

        </g>

      </svg>

      <div
        *ngFor="let p of points"
        class="chart-row"
        [class.chosen]="selected === p.label">

        <button
          *ngIf="selectable"
          type="button"
          class="chart-label"
          (click)="pick(p)"
          [attr.aria-pressed]="selected ? selected === p.label : null">
          {{ p.label }}
        </button>

        <span *ngIf="!selectable">
          {{ p.label }}
        </span>

        <div
          *ngIf="kind === 'bar'"
          class="track"
          [attr.title]="money(p.value)">

          <div
            class="zero"
            [style.left.%]="zero">
          </div>

          <div
            class="bar"
            [style.left.%]="left(p.value)"
            [style.width.%]="width(p.value)"
            [style.background]="color(p)"
            [class.clickable]="selectable"
            (click)="pick(p)">
          </div>

        </div>

        <b [class.negative]="p.value < 0">
          {{ money(p.value) }}
        </b>

      </div>

    </article>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
      margin: 12px 0;
    }

    .chart-card {
      background: white;
      border: 1px solid #dce5ec;
      border-radius: 9px;
      padding: 17px;
      min-width: 0;
    }

    h2 {
      margin: 0 0 6px;
      font-size: 16px;
    }

    p {
      font-size: 12px;
      color: #687b90;
      margin: 0 0 15px;
    }

    svg {
      display: block;
      width: 100%;
      height: auto;
      min-height: 140px;
      margin-bottom: 12px;
    }

    .chart-row {
      display: flex;
      gap: 10px;
      align-items: center;
      padding: 7px 4px;
      border-bottom: 1px solid #edf2f6;
      font-size: 12px;
    }

    .chart-row > span,
    .chart-label {
      flex: 1 1 130px;
      min-width: 0;
      text-align: left;
    }

    .chart-label {
      border: 0;
      background: none;
      color: #117d82;
      padding: 3px;
      cursor: pointer;
      font-weight: 600;
    }

    .chart-row > b {
      white-space: nowrap;
      margin-left: auto;
      font-variant-numeric: tabular-nums;
    }

    .track {
      flex: 2 1 110px;
      height: 20px;
      background: #edf2f6;
      border-radius: 4px;
      position: relative;
      min-width: 40px;
    }

    .zero {
      position: absolute;
      height: 100%;
      width: 1px;
      background: #8395ac;
    }

    .bar {
      position: absolute;
      top: 3px;
      height: 14px;
      border-radius: 3px;
    }

    .clickable {
      cursor: pointer;
    }

    .negative {
      color: #b54146;
    }

    .chosen {
      background: #e0efee;
      border-radius: 4px;
    }

    .chart-label:focus-visible {
      outline: 2px solid #168181;
      outline-offset: 2px;
    }
  `]
})
export class ChartComponent {

  @Input() title = '';
  @Input() description = '';
  @Input() kind: 'bar' | 'line' = 'bar';
  @Input() points: ChartPoint[] = [];
  @Input() selectable = false;
  @Input() selected = '';

  @Output() pointSelected = new EventEmitter<string>();

  get min(): number {
    return Math.min(
      0,
      ...this.points.map(p => p.value)
    );
  }

  get max(): number {
    return Math.max(
      0,
      ...this.points.map(p => p.value)
    );
  }

  get span(): number {
    return this.max - this.min || 1;
  }

  get zero(): number {
    return -this.min / this.span * 100;
  }

  left(value: number): number {
    return (Math.min(0, value) - this.min)
      / this.span * 100;
  }

  width(value: number): number {
    return Math.abs(value)
      / this.span * 100;
  }

  get ticks(): number[] {
    return Array.from(
      { length: 5 },
      (_, i) => this.min + this.span * i / 4
    );
  }

  x(index: number): number {
    return 65 + 515 * index /
      Math.max(1, this.points.length - 1);
  }

  y(value: number): number {
    return 185 - 165 *
      (value - this.min) / this.span;
  }

  get linePoints(): string {
    return this.points.map(
      (p, i) => `${this.x(i)},${this.y(p.value)}`
    ).join(' ');
  }

  color(p: ChartPoint): string {
    return p.value < 0
      ? '#b54146'
      : p.color || '#168181';
  }

  pick(p: ChartPoint): void {
    if (this.selectable) {
      this.pointSelected.emit(p.label);
    }
  }

  money(value: number): string {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(value);
  }

  compact(value: number): string {
    return new Intl.NumberFormat('fr-CA', {
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(value) + ' $';
  }
}
