import { Directive, ElementRef, HostListener, Input, Renderer2 } from '@angular/core';

@Directive({ selector: '[appHighlight]', standalone: false })
export class HighlightDirective {
  @Input('appHighlight') color = 'var(--brand-50)';

  constructor(private el: ElementRef<HTMLElement>, private renderer: Renderer2) {}

  @HostListener('mouseenter')
  onEnter(): void {
    this.renderer.setStyle(this.el.nativeElement, 'background-color', this.color);
  }

  @HostListener('mouseleave')
  onLeave(): void {
    this.renderer.removeStyle(this.el.nativeElement, 'background-color');
  }
}
