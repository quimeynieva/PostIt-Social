import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (isOpen) {
      <div class="modal-backdrop" (click)="onBackdropClick($event)">
        <div class="modal-card" [class]="'color-' + color" (click)="$event.stopPropagation()">
          <div class="tape-top"></div>
          <div class="modal-header">
            <h3 class="modal-title">{{ title }}</h3>
            @if (showCloseButton) {
              <button type="button" class="btn-close" (click)="close()" aria-label="Cerrar modal">
                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            }
          </div>
          <div class="modal-body">
            <p>{{ message }}</p>
            <ng-content></ng-content>
          </div>
          <div class="modal-footer">
            @if (showCancelButton) {
              <button type="button" class="btn-secondary" (click)="cancel()">
                {{ cancelText }}
              </button>
            }
            <button type="button" class="btn-primary" (click)="confirm()">
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styleUrls: ['./modal.component.css'],
})
export class ModalComponent {
  @Input() isOpen = false;
  @Input() title = 'Aviso';
  @Input() message = '';
  @Input() confirmText = 'Aceptar';
  @Input() cancelText = 'Cancelar';
  @Input() showCancelButton = false;
  @Input() showCloseButton = true;
  @Input() color: 'yellow' | 'pink' | 'blue' | 'green' = 'yellow';

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  onBackdropClick(event: MouseEvent): void {
    this.close();
  }

  close(): void {
    this.closed.emit();
  }

  cancel(): void {
    this.cancelled.emit();
    this.close();
  }

  confirm(): void {
    this.confirmed.emit();
    this.close();
  }
}
