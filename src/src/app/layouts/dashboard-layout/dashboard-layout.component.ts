import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';
import { RateService } from '../../core/services/rate.service';

interface SidebarItem {
  label: string;
  routerLink: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterModule, ButtonModule],
  templateUrl: './dashboard-layout.component.html',
  styleUrl: './dashboard-layout.component.scss',
})
export class DashboardLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly rateService = inject(RateService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.getCurrentUser();
  readonly userRole = this.authService.userRole;
  readonly rate = this.rateService.rate;

  sidebarCollapsed = false;
  mobileSidebarOpen = false;

  readonly userName = computed(() => {
    const user = this.currentUser();
    return user ? `${user.nombres} ${user.apellidos}` : '';
  });

  readonly sidebarItems = computed<SidebarItem[]>(() => {
    const role = this.userRole();
    if (!role) return [];

    switch (role) {
      case 'cliente':
        return [
          { label: 'Dashboard', routerLink: '/cliente', icon: 'pi pi-th-large' },
          { label: 'Cuentas', routerLink: '/cliente/cuentas', icon: 'pi pi-wallet' },
          { label: 'Transferencia', routerLink: '/cliente/transferencia', icon: 'pi pi-send' },
        ];
      case 'intermediario':
        return [
          { label: 'Dashboard', routerLink: '/intermediario', icon: 'pi pi-th-large' },
        ];
      case 'administrador':
        return [
          { label: 'Dashboard', routerLink: '/admin', icon: 'pi pi-th-large' },
          { label: 'Tasas', routerLink: '/admin/tasas', icon: 'pi pi-chart-line' },
          { label: 'Bancos', routerLink: '/admin/bancos', icon: 'pi pi-building' },
          { label: 'Usuarios', routerLink: '/admin/usuarios', icon: 'pi pi-users' },
        ];
      default:
        return [];
    }
  });

  readonly rateDisplay = computed(() => {
    const rate = this.rate();
    if (!rate) return null;
    return {
      value: rate.bobToPen,
      lastUpdate: new Date(rate.fechaActualizacion).toLocaleString(),
      source: rate.fuente,
    };
  });

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen = !this.mobileSidebarOpen;
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen = false;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
