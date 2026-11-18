import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnInit,
  Renderer2,
} from '@angular/core';

@Directive({
  selector: '[appStickyNoteTilt]',
  standalone: true,
})
export class StickyNoteTiltDirective implements OnInit {
  @Input() tiltAngle?: number;

  private computedAngle: number = 0;

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
  ) {}

  ngOnInit(): void {
    if (this.tiltAngle !== undefined) {
      this.computedAngle = this.tiltAngle;
    } else {
      // Ángulo orgánico sutil entre -1.2 y 1.2 grados
      const angles = [-1.2, -0.8, -0.4, 0.4, 0.8, 1.2];
      const randomIndex = Math.floor(Math.random() * angles.length);
      this.computedAngle = angles[randomIndex];
    }

    this.renderer.setStyle(
      this.el.nativeElement,
      'transition',
      'transform 0.25s cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow 0.25s ease',
    );
    this.renderer.setStyle(
      this.el.nativeElement,
      'transform',
      `rotate(${this.computedAngle}deg)`,
    );
  }

  @HostListener('mouseenter')
  onMouseEnter(): void {
    this.renderer.setStyle(
      this.el.nativeElement,
      'transform',
      'rotate(0deg) translateY(-4px) scale(1.015)',
    );
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.renderer.setStyle(
      this.el.nativeElement,
      'transform',
      `rotate(${this.computedAngle}deg)`,
    );
  }
}
