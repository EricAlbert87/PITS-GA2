
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChartComponent, ChartPoint } from './chart.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ChartComponent
  ],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {

  page = 'dashboard';
  year = 2026;
  years = [2024, 2025, 2026, 2027];
  busy = false;
  error = '';
  notice = '';

  state: any = {
    accounts: [],
    transactions: [],
    options: [],
    settings: [],
    audit: []
  };

  report: any = {
    totals: {},
    lines: [],
    warnings: [],
    positions: [],
    version: ''
  };

  selected = '';
  selectedLine: any = null;
  file: File | null = null;
  preview: any = null;

  filter = '';
  accountFilter = '';
  typeFilter = '';
  start = '';
  end = '';

  comparison = 0;
  compareCategory = 'Gains en capital';

  saleQuantity = 1;
  salePrice = 60;
  saleFee = 0;

  tx: any = this.newTx();

  account: any = {
    id: '',
    institution: '',
    name: '',
    type: 'NON_ENREGISTRE'
  };

  option: any = {
    id: '',
    symbol: '',
    type: 'PUT_VENDU',
    contracts: 1,
    multiplier: 100,
    strike: 50,
    reference: 55,
    referenceDate: '2026-11-27',
    expiry: '2026-12-18',
    currency: 'CAD',
    rate: 1
  };

  cash = 0;
  assets = 0;
  settingsOpen = false;

  chartCategory = '';
  chartMonth = '';

  chartMonths = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre'
  ];

  chartColors: Record<string, string> = {
    'Gains en capital': '#168181',
    'Pertes en capital': '#b54146',
    'Dividendes': '#479ca4',
    'Intérêts': '#647d95',
    'Revenus étrangers': '#d4a34c',
    'Primes expirées': '#7368a6'
  };

  nav = [
    {
      id: 'dashboard',
      icon: '▦',
      label: 'Tableau de bord'
    },
    {
      id: 'import',
      icon: '⇧',
      label: 'Importation'
    },
    {
      id: 'report',
      icon: '▤',
      label: 'Rapport fiscal'
    },
    {
      id: 'positions',
      icon: '◈',
      label: 'Positions'
    },
    {
      id: 'transactions',
      icon: '⇄',
      label: 'Transactions'
    },
    {
      id: 'settings',
      icon: '⚙',
      label: 'Paramètres'
    }
  ];

  types = [
    'ACHAT',
    'VENTE',
    'DIVIDENDE',
    'INTERET',
    'REVENU_ETRANGER',
    'PRIME_EXPIREE',
    'ETAT_INITIAL'
  ];

  newTx() {
    return {
      id: '',
      account: 'QT',
      date: '2026-11-30',
      symbol: '',
      type: 'ACHAT',
      quantity: 1,
      price: 0,
      fee: 0,
      currency: 'CAD',
      rate: 1,
      rateDate: '2026-11-30',
      rateSource: 'Saisie manuelle',
      source: 'Saisie manuelle',
      note: ''
    };
  }

  async api(
    path: string,
    method = 'GET',
    data?: any
  ) {
    const body = data instanceof FormData
      ? data
      : data === undefined
        ? undefined
        : JSON.stringify(data);

    const r = await fetch('/api' + path, {
      method,
      headers:
        data instanceof FormData || data === undefined
          ? {}
          : { 'Content-Type': 'application/json' },
      body
    });

    if (!r.ok) {
      const x = await r.json().catch(() => ({}));

      throw Error(
        x.message || `Erreur HTTP ${r.status}`
      );
    }

    return r.status === 204 ||
      r.headers.get('content-length') === '0'
        ? null
        : r.text().then(t => t ? JSON.parse(t) : null);
  }

  async run(fn: () => Promise<void>) {
    this.busy = true;
    this.error = '';
    this.notice = '';

    try {
      await fn();
    } catch (e) {
      this.error = e instanceof Error
        ? e.message
        : String(e);
    } finally {
      this.busy = false;
    }
  }

  ngOnInit() {
    this.refresh();
  }

  async reload() {
    this.state = await this.api('/state');

    this.report = await this.api(
      '/report/' + this.year
    );

    const s = this.state.settings[0];

    this.cash = Number(s?.cash || 0);
    this.assets = Number(s?.assets || 0);

    if (
      !this.report.positions.some(
        (p: any) => this.key(p) === this.selected
      )
    ) {
      this.selected = this.report.positions.length
        ? this.key(this.report.positions[0])
        : '';
    }

    this.clearChartFilters();
  }

  refresh() {
    return this.run(() => this.reload());
  }

  go(page: string) {
    this.page = page;
    this.error = '';
    this.notice = '';
  }

  key(p: any) {
    return p.symbol + '|' + p.scope;
  }

  openPosition(p: any) {
    this.selected = this.key(p);
    this.go('positions');
  }

  get position() {
    return this.report.positions.find(
      (p: any) => this.key(p) === this.selected
    );
  }

  get relevantTx() {
    const p = this.position;

    return p
      ? this.state.transactions.filter(
          (t: any) =>
            t.symbol === p.symbol &&
            t.date.slice(0, 4) <= String(this.year) &&
            (
              p.scope === 'NON_ENREGISTRE'
                ? this.state.accounts.some(
                    (a: any) =>
                      a.id === t.account &&
                      a.type === 'NON_ENREGISTRE'
                  )
                : t.account === p.scope
            )
        )
      : [];
  }

  get filtered() {
    return this.state.transactions.filter(
      (t: any) =>
        [
          t.id,
          t.symbol,
          t.account,
          this.state.accounts.find(
            (a: any) => a.id === t.account
          )?.institution
        ]
          .join(' ')
          .toLowerCase()
          .includes(this.filter.toLowerCase()) &&

        (!this.accountFilter ||
          t.account === this.accountFilter) &&

        (!this.typeFilter ||
          t.type === this.typeFilter) &&

        (!this.start || t.date >= this.start) &&

        (!this.end || t.date <= this.end)
    );
  }

  get totals(): { key: string; value: any }[] {
    return Object.entries(this.report.totals)
      .map(([key, value]) => ({
        key,
        value
      }));
  }

  get activeOptions() {
    return this.state.options.filter(
      (o: any) => o.expiry >= '2026-11-30'
    );
  }

  liquidity(o: any) {
    return o.type === 'PUT_VENDU'
      ? o.contracts *
        o.multiplier *
        o.strike *
        o.rate
      : 0;
  }

  get required(): number {
    return this.activeOptions.reduce(
      (s: number, o: any) =>
        s + this.liquidity(o),
      0
    );
  }

  status(o: any) {
    return o.reference === o.strike
      ? 'ATM'
      : (
          o.type.startsWith('PUT')
            ? o.reference < o.strike
            : o.reference > o.strike
        )
        ? 'ITM'
        : 'OTM';
  }

  money(n: any) {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(Number(n || 0));
  }

  get simulation() {
    const p = this.position;

    return p &&
      p.scope === 'NON_ENREGISTRE' &&
      this.saleQuantity > 0 &&
      this.saleQuantity <= p.quantity &&
      this.salePrice >= 0 &&
      this.saleFee >= 0 &&
      this.saleFee <=
        this.saleQuantity * this.salePrice

      ? this.saleQuantity *
        (this.salePrice - p.cost / p.quantity) -
        this.saleFee

      : null;
  }

  chooseFile(e: Event) {
    this.file =
      (e.target as HTMLInputElement).files?.[0] ||
      null;

    this.preview = null;
  }

  inspect() {
    if (!this.file) {
      return;
    }

    this.run(async () => {
      const f = new FormData();

      f.append('file', this.file!);

      this.preview = await this.api(
        '/import/preview',
        'POST',
        f
      );
    });
  }

  exclude(i: number) {
    this.preview.valid.splice(i, 1);
  }

  commit() {
    this.run(async () => {
      const r = await this.api(
        '/import/commit',
        'POST',
        this.preview.valid
      );

      this.preview = null;

      await this.reload();

      this.notice =
        `${r.imported} transaction(s) importée(s), ` +
        `${r.skipped} doublon(s) ignoré(s).`;
    });
  }

  edit(t: any) {
    this.tx = {
      ...t,
      note: ''
    };

    this.go('transactions');
  }

  saveTx() {
    this.run(async () => {
      await this.api(
        '/transactions',
        'POST',
        this.tx
      );

      this.tx = this.newTx();

      await this.reload();

      this.notice = 'Transaction enregistrée.';
    });
  }

  deleteTx(t: any) {
    const note = prompt(
      'Justification de la suppression :'
    );

    if (!note?.trim()) {
      return;
    }

    this.run(async () => {
      await this.api(
        '/transactions/' +
        encodeURIComponent(t.id) +
        '?note=' +
        encodeURIComponent(note),
        'DELETE'
      );

      await this.reload();

      this.notice = 'Transaction supprimée.';
    });
  }

  saveAccount() {
    this.run(async () => {
      await this.api(
        '/accounts',
        'POST',
        this.account
      );

      await this.reload();

      this.notice = 'Compte enregistré.';

      this.account = {
        id: '',
        institution: '',
        name: '',
        type: 'NON_ENREGISTRE'
      };
    });
  }

  saveOption() {
    this.run(async () => {
      await this.api(
        '/options',
        'POST',
        this.option
      );

      await this.reload();

      this.notice = 'Option enregistrée.';
    });
  }

  saveSettings() {
    this.run(async () => {
      await this.api(
        '/settings',
        'POST',
        {
          id: 'local',
          cash: this.cash,
          assets: this.assets
        }
      );

      await this.reload();

      this.notice = 'Liquidités enregistrées.';
    });
  }

  get delta() {
    return Number(
      this.report.totals[this.compareCategory] || 0
    ) - this.comparison;
  }

  download(format: string) {
    window.location.href = format === 'json'
      ? '/api/dossier/' + this.year
      : '/api/export/' + this.year + '/' + format;
  }

  track(t: any) {
    return this.state.transactions.find(
      (x: any) => x.id === t
    );
  }

  get annualChart(): ChartPoint[] {
    return this.totals.map(total => ({
      label: total.key,

      value: Number(total.value),

      color: Number(total.value) < 0
        ? '#b54146'
        : this.chartColors[total.key] || '#168181'
    }));
  }

  get liquidityChart(): ChartPoint[] {
    const balance =
      this.cash + this.assets - this.required;

    return [
      {
        label: 'Liquidités disponibles',
        value: this.cash,
        color: '#168181'
      },
      {
        label: 'Actifs désignés',
        value: this.assets,
        color: '#479ca4'
      },
      {
        label: 'Besoins des puts',
        value: this.required,
        color: '#d4a34c'
      },
      {
        label: 'Couverture nette',
        value: balance,
        color: balance < 0
          ? '#b54146'
          : '#344b62'
      }
    ];
  }

  get monthlyChart(): ChartPoint[] {
    const amounts = Array<number>(12).fill(0);

    for (const line of this.report.lines) {
      if (
        this.chartCategory &&
        line.category !== this.chartCategory
      ) {
        continue;
      }

      const month =
        Number(line.date.slice(5, 7)) - 1;

      if (month >= 0 && month < 12) {
        amounts[month] +=
          Math.round(Number(line.amount) * 100);
      }
    }

    return this.chartMonths.map(
      (month, index) => ({
        label: month,
        value: amounts[index] / 100
      })
    );
  }

  get positionChart(): ChartPoint[] {
    const position = this.position;

    if (!position) {
      return [];
    }

    return [
      {
        label:
          position.scope === 'NON_ENREGISTRE'
            ? 'PBR fiscal / unité'
            : 'Coût de suivi / unité',

        value: Number(position.average),

        color: '#344b62'
      },
      {
        label: 'Coût économique / unité',

        value: Number(position.economicAverage),

        color: '#168181'
      }
    ];
  }

  get positionCostDifference(): number {
    if (!this.position) {
      return 0;
    }

    return Number(this.position.average) -
      Number(this.position.economicAverage);
  }

  openChartCategory(category: string): void {
    this.go('report');
    this.setChartCategory(category);
  }

  setChartCategory(category: string): void {
    this.chartCategory = category;
    this.chartMonth = '';
    this.selectedLine = null;

    if (category) {
      this.compareCategory = category;
    }
  }

  toggleChartMonth(month: string): void {
    this.chartMonth =
      this.chartMonth === month
        ? ''
        : month;

    this.selectedLine = null;
  }

  clearChartFilters(): void {
    this.chartCategory = '';
    this.chartMonth = '';
    this.selectedLine = null;
  }

  get filteredReportLines(): any[] {
    return this.report.lines.filter(
      (line: any) => {
        const monthIndex =
          Number(line.date.slice(5, 7)) - 1;

        const month =
          this.chartMonths[monthIndex];

        const validCategory =
          !this.chartCategory ||
          line.category === this.chartCategory;

        const validMonth =
          !this.chartMonth ||
          month === this.chartMonth;

        return validCategory && validMonth;
      }
    );
  }
}
