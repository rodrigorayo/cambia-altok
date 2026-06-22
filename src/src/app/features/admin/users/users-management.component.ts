import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { Select } from 'primeng/select';
import { ButtonModule } from 'primeng/button';

import { UserService } from '../../../core/services/user.service';
import { NotificationService } from '../../../core/services/notification.service';
import { User, UserRole } from '../../../core/models/user.model';

interface RoleOption {
  label: string;
  value: 'cliente' | 'intermediario';
}

@Component({
  selector: 'app-users-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    Tag,
    Select,
    ButtonModule,
  ],
  template: `
    <div class="p-4">
      <h2 class="text-2xl font-bold text-primary mb-4">Gestión de Usuarios</h2>

      <p-table
        [value]="users()"
        [paginator]="true"
        [rows]="10"
        [rowsPerPageOptions]="[5, 10, 20]"
        [loading]="isLoading()"
        [tableStyle]="{ 'min-width': '70rem' }"
        [globalFilterFields]="['nombres', 'apellidos', 'email', 'numeroDocumento']"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="nombres">Nombres <p-sortIcon field="nombres" /></th>
            <th pSortableColumn="apellidos">Apellidos <p-sortIcon field="apellidos" /></th>
            <th pSortableColumn="email">Email <p-sortIcon field="email" /></th>
            <th>Teléfono</th>
            <th>Documento</th>
            <th pSortableColumn="rol">Rol <p-sortIcon field="rol" /></th>
            <th>Cambiar Rol</th>
          </tr>
        </ng-template>
        <ng-template #body let-user>
          <tr>
            <td>{{ user.nombres }}</td>
            <td>{{ user.apellidos }}</td>
            <td>{{ user.email }}</td>
            <td>{{ user.telefono }}</td>
            <td>{{ user.tipoDocumento }} {{ user.numeroDocumento }}</td>
            <td>
              <p-tag
                [value]="getRolLabel(user.rol)"
                [severity]="getRolSeverity(user.rol)"
              />
            </td>
            <td>
              @if (user.rol !== 'administrador') {
                <p-select
                  [options]="roleOptions"
                  [ngModel]="user.rol"
                  (ngModelChange)="onRoleChange(user, $event)"
                  optionLabel="label"
                  optionValue="value"
                  placeholder="Seleccionar rol"
                  [style]="{ 'min-width': '10rem' }"
                  [disabled]="changingRoleUserId() === user.id"
                />
              } @else {
                <span class="text-gray-400 text-sm italic">No editable</span>
              }
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="7" class="text-center p-4 text-gray-500">
              No hay usuarios registrados.
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
})
export class UsersManagementComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly notificationService = inject(NotificationService);

  readonly users = signal<User[]>([]);
  readonly isLoading = signal(false);
  readonly changingRoleUserId = signal<string | null>(null);

  readonly roleOptions: RoleOption[] = [
    { label: 'Cliente', value: 'cliente' },
    { label: 'Intermediario', value: 'intermediario' },
  ];

  ngOnInit(): void {
    this.loadUsers();
  }

  private loadUsers(): void {
    this.isLoading.set(true);
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        this.isLoading.set(false);
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudieron cargar los usuarios.');
        this.isLoading.set(false);
      },
    });
  }

  onRoleChange(user: User, newRole: 'cliente' | 'intermediario'): void {
    if (newRole === user.rol) {
      return;
    }

    this.changingRoleUserId.set(user.id);
    this.userService.changeUserRole(user.id, newRole).subscribe({
      next: (updatedUser) => {
        // Update the user in the list
        this.users.update((users) =>
          users.map((u) => (u.id === updatedUser.id ? updatedUser : u))
        );
        this.notificationService.success(
          'Rol actualizado',
          `El rol de ${updatedUser.nombres} ${updatedUser.apellidos} fue cambiado a ${this.getRolLabel(updatedUser.rol)}.`
        );
        this.changingRoleUserId.set(null);
      },
      error: () => {
        this.notificationService.error('Error', 'No se pudo cambiar el rol del usuario.');
        this.changingRoleUserId.set(null);
      },
    });
  }

  getRolLabel(rol: UserRole): string {
    const labels: Record<UserRole, string> = {
      cliente: 'Cliente',
      intermediario: 'Intermediario',
      administrador: 'Administrador',
    };
    return labels[rol] ?? rol;
  }

  getRolSeverity(rol: UserRole): 'info' | 'success' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    const severities: Record<UserRole, 'info' | 'success' | 'warn' | 'danger' | 'secondary' | 'contrast'> = {
      cliente: 'info',
      intermediario: 'success',
      administrador: 'contrast',
    };
    return severities[rol] ?? 'secondary';
  }
}
