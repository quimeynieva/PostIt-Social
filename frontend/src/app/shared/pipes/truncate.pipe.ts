import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncate',
  standalone: true,
})
export class TruncatePipe implements PipeTransform {
  transform(
    value: string | undefined | null,
    limit: number = 60,
    ellipsis: string = '...',
  ): string {
    if (!value) return '';
    if (value.length <= limit) return value;
    return value.slice(0, limit).trim() + ellipsis;
  }
}
