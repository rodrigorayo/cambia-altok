import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

// Layouts
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { DashboardLayoutComponent } from './layouts/dashboard-layout/dashboard-layout.component';

// Public pages
import { HomeComponent } from './features/public/home/home.component';
import { AboutComponent } from './features/public/about/about.component';
import { PrivacyComponent } from './features/public/privacy/privacy.component';
import { ContactComponent } from './features/public/contact/contact.component';

// Auth pages
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';

// Client pages
import { ClientDashboardComponent } from './features/client/dashboard/client-dashboard.component';
import { AccountsComponent } from './features/client/accounts/accounts.component';
import { TransferComponent } from './features/client/transfer/transfer.component';

// Intermediary pages
import { IntermediaryDashboardComponent } from './features/intermediary/dashboard/intermediary-dashboard.component';
import { VerifyComponent } from './features/intermediary/verify/verify.component';

// Admin pages
import { AdminDashboardComponent } from './features/admin/dashboard/admin-dashboard.component';
import { RatesManagementComponent } from './features/admin/rates/rates-management.component';
import { BanksManagementComponent } from './features/admin/banks/banks-management.component';
import { UsersManagementComponent } from './features/admin/users/users-management.component';

export const routes: Routes = [
  // Rutas públicas
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'quienes-somos', component: AboutComponent },
      { path: 'politicas', component: PrivacyComponent },
      { path: 'contacto', component: ContactComponent },
    ],
  },

  // Autenticación
  {
    path: 'login',
    component: AuthLayoutComponent,
    children: [{ path: '', component: LoginComponent }],
  },
  {
    path: 'registro',
    component: AuthLayoutComponent,
    children: [{ path: '', component: RegisterComponent }],
  },

  // Dashboard Cliente
  {
    path: 'cliente',
    component: DashboardLayoutComponent,
    canActivate: [authGuard, roleGuard(['cliente'])],
    children: [
      { path: '', component: ClientDashboardComponent },
      { path: 'cuentas', component: AccountsComponent },
      { path: 'transferencia', component: TransferComponent },
      { path: 'transferencia/:id', component: TransferComponent },
    ],
  },

  // Dashboard Intermediario
  {
    path: 'intermediario',
    component: DashboardLayoutComponent,
    canActivate: [authGuard, roleGuard(['intermediario'])],
    children: [
      { path: '', component: IntermediaryDashboardComponent },
      { path: 'verificar/:id', component: VerifyComponent },
    ],
  },

  // Panel Administrador
  {
    path: 'admin',
    component: DashboardLayoutComponent,
    canActivate: [authGuard, roleGuard(['administrador'])],
    children: [
      { path: '', component: AdminDashboardComponent },
      { path: 'tasas', component: RatesManagementComponent },
      { path: 'bancos', component: BanksManagementComponent },
      { path: 'usuarios', component: UsersManagementComponent },
    ],
  },

  // Wildcard redirect a inicio
  { path: '**', redirectTo: '' },
];
