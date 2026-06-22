import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';

import { TransactionService } from '../../../core/services/transaction.service';
import { UserService } from '../../../core/services/user.service';
import { RateService } from '../../../core/services/rate.service';
import { BankAccountService } from '../../../core/services/bank-account.service';
import { ExchangeRate } from '../../../core/models/rate.model';

interface DashboardStat {
  label: string;
  value: string;
  icon: string;
  color: string;
}

interface QuickAction {
  label: string;
  description: string;
  icon: string;
  route: string;
  color: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, CardModule, ButtonModule],
  template: `
    <div class="p-4">
      <h2 class="text-2xl font-bold text-primary mb-6">Panel de Administración</h2>

      <!-- Statistics Summary -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        @for (stat of stats; track stat.label) {
          <p-card>
            <div class="flex items-center gap-4">
              <div
                class="flex items-center justify-center w-12 h-12 rounded-full"
                [ngClass]="stat.color"
              >
                <i [class]="stat.icon + ' text-xl text-white'"></i>
              </div>
              <div>
                <p class="text-sm text-gray-500">{{ stat.label }}</p>
                <p class="text-2xl font-bold text-gray-800">{{ stat.value }}</p>
              </div>
            </div>
          </p-card>
        }
      </div>

      <!-- Quick Actions -->
      <h3 class="text-lg font-semibold text-gray-700 mb-4">Accesos Rápidos</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        @for (action of quickActions; track action.route) {
          <p-card>
            <div class="flex flex-col items-center text-center gap-3 py-2">
              <div
                class="flex items-center justify-center w-14 h-14 rounded-full"
                [ngClass]="action.color"
              >
                <i [class]="action.icon + ' text-2xl text-white'"></i>
              </div>
              <h4 class="text-lg font-semibold text-gray-800">{{ action.label }}</h4>
              <p class="text-sm text-gray-500">{{ action.description }}</p>
              <p-button
                label="Gestionar"
                icon="pi pi-arrow-right"
                iconPos="right"
                [outlined]="true"
                (onClick)="navigateTo(action.route)"
              />
            </div>
          </p-card>
        }
      </div>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly transactionService = inject(TransactionService);
  private readonly userService = inject(UserService);
  private readonly rateService = inject(RateService);
  private readonly bankAccountService = inject(BankAccountService);
  private readonly router = inject(Router);

  stats: DashboardStat[] = [];

  quickActions: QuickAction[] = [
    {
      label: 'Tasas de Cambio',
      description: 'Configurar tasa manual BOB/PEN',
      icon: 'pi pi-chart-line',
      route: '/admin/tasas',
      color: 'bg-blue-500',
    },
    {
      label: 'Bancos',
      description: 'Gestionar bancos de Bolivia y Perú',
      icon: 'pi pi-building',
      route: '/admin/bancos',
      color: 'bg-green-500',
    },
    {
      label: 'Usuarios',
      description: 'Administrar usuarios y roles',
      icon: 'pi pi-users',
      route: '/admin/usuarios',
      color: 'bg-purple-500',
    },
  ];

  private totalUsers = 0;
  private totalTransactions = 0;
  private totalBanks = 0;

  ngOnInit(): void {
    this.loadStats();
  }

  /**
   * Load all statistics from the various services.
   */
  private loadStats(): void {
    // Load users count
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.totalUsers = users.length;
        this.updateStats();
      },
    });

    // Load transactions count (using pending as a proxy for all accessible transactions)
    this.transactionService.getPendingTransactions().subscribe({
      next: (transactions) => {
        this.totalTransactions = transactions.length;
        this.updateStats();
      },
    });

    // Load banks count (Bolivia + Peru)
    this.bankAccountService.getAvailableBanks('Bolivia').subscribe({
      next: (banks) => {
        this.totalBanks += banks.length;
        this.updateStats();
      },
    });
    this.bankAccountService.getAvailableBanks('Peru').subscribe({
      next: (banks) => {
        this.totalBanks += banks.length;
        this.updateStats();
      },
    });

    // Initial stats render with rate
    this.updateStats();
  }

  /**
   * Update the stats array with current values.
   */
  private updateStats(): void {
    const rate: ExchangeRate | null = this.rateService.rate();
    const rateDisplay = rate ? `${rate.bobToPen.toFixed(4)}` : '—';

    this.stats = [
      {
        label: 'Usuarios Registrados',
        value: this.totalUsers.toString(),
        icon: 'pi pi-users',
        color: 'bg-blue-500',
      },
      {
        label: 'Transacciones Pendientes',
        value: this.totalTransactions.toString(),
        icon: 'pi pi-sync',
        color: 'bg-orange-500',
      },
      {
        label: 'Tasa Activa (BOB→PEN)',
        value: rateDisplay,
        icon: 'pi pi-chart-line',
        color: 'bg-green-500',
      },
      {
        label: 'Bancos Disponibles',
        value: this.totalBanks.toString(),
        icon: 'pi pi-building',
        color: 'bg-purple-500',
      },
    ];
  }

  /**
   * Navigate to a quick action route.
   */
  navigateTo(route: string): void {
    this.router.navigate([route]);
  }
}
