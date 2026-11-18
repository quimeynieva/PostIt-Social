import {
  Directive,
  ElementRef,
  Input,
  OnChanges,
  Renderer2,
  SimpleChanges,
} from '@angular/core';

@Directive({
  selector: '[appRoleBadgeStyle]',
  standalone: true,
})
export class RoleBadgeStyleDirective implements OnChanges {
  @Input('appRoleBadgeStyle') role: string = 'usuario';

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['role']) {
      this.applyStyles();
    }
  }

  private applyStyles(): void {
    const native = this.el.nativeElement;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const isLeader = this.role?.toLowerCase() === 'administrador';

    // Estilos base de pastilla (pill)
    this.renderer.setStyle(native, 'display', 'inline-flex');
    this.renderer.setStyle(native, 'align-items', 'center');
    this.renderer.setStyle(native, 'gap', '0.35rem');
    this.renderer.setStyle(native, 'padding', '0.2rem 0.65rem');
    this.renderer.setStyle(native, 'borderRadius', '999px');
    this.renderer.setStyle(native, 'fontSize', '0.75rem');
    this.renderer.setStyle(native, 'fontWeight', '700');
    this.renderer.setStyle(native, 'letterSpacing', '0.03em');
    this.renderer.setStyle(native, 'transition', 'all 0.2s ease');

    if (isLeader) {
      // Estilo administrador: pastel rosa/coral suave
      this.renderer.setStyle(
        native,
        'backgroundColor',
        isDark ? 'rgba(255, 117, 143, 0.2)' : 'var(--postit-pink, #ffdce5)',
      );
      this.renderer.setStyle(
        native,
        'color',
        isDark ? '#ff9fb0' : '#c2415d',
      );
      this.renderer.setStyle(
        native,
        'border',
        isDark
          ? '1px solid rgba(255, 117, 143, 0.35)'
          : '1px solid var(--postit-pink-border, #f6c4d0)',
      );
    } else {
      // Estilo usuario regular: pastel celeste/azul suave
      this.renderer.setStyle(
        native,
        'backgroundColor',
        isDark ? 'rgba(191, 225, 244, 0.15)' : 'var(--postit-blue, #daf0fc)',
      );
      this.renderer.setStyle(
        native,
        'color',
        isDark ? '#a0d3f2' : '#2b6cb0',
      );
      this.renderer.setStyle(
        native,
        'border',
        isDark
          ? '1px solid rgba(191, 225, 244, 0.3)'
          : '1px solid var(--postit-blue-border, #bfe1f4)',
      );
    }
  }
}
