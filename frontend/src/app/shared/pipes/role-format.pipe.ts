import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'roleFormat',
  standalone: true,
})
export class RoleFormatPipe implements PipeTransform {
  transform(role: string | undefined | null): string {
    if (!role) return 'Usuario';
    const normalized = role.trim().toLowerCase();
    if (normalized === 'administrador') return 'Administrador';
    if (normalized === 'usuario') return 'Usuario';
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }
}
