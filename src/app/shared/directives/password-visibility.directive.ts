import {
  Directive,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  Renderer2,
  SimpleChanges,
  inject,
} from '@angular/core';

@Directive({
  selector: '[appPasswordVisibility]',
})
export class PasswordVisibilityDirective implements OnChanges, OnDestroy {
  private readonly element = inject(ElementRef<HTMLInputElement>);
  private readonly renderer = inject(Renderer2);

  @Input() appPasswordVisibility = true;

  private button: HTMLButtonElement | null = null;
  private icon: HTMLElement | null = null;
  private removeClickListener: (() => void) | null = null;
  private isVisible = false;

  ngOnChanges(changes: SimpleChanges): void {
    if ('appPasswordVisibility' in changes) {
      if (this.appPasswordVisibility) {
        this.createToggle();
      } else {
        this.removeToggle();
      }
    }
  }

  ngOnDestroy(): void {
    this.removeToggle();
  }

  private createToggle(): void {
    if (this.button) {
      return;
    }

    const input = this.element.nativeElement;
    const parent = input.parentElement;
    if (!parent) {
      return;
    }

    const button = this.renderer.createElement('button') as HTMLButtonElement;
    const icon = this.renderer.createElement('i') as HTMLElement;
    this.renderer.setAttribute(button, 'type', 'button');
    this.renderer.setAttribute(button, 'class', 'password-toggle');
    this.renderer.setAttribute(button, 'aria-label', 'Mostrar contraseña');
    this.renderer.setAttribute(button, 'aria-pressed', 'false');
    this.renderer.setAttribute(icon, 'class', 'fa-solid fa-eye');
    this.renderer.setAttribute(icon, 'aria-hidden', 'true');
    this.renderer.appendChild(button, icon);
    this.renderer.appendChild(parent, button);

    this.button = button;
    this.icon = icon;
    this.removeClickListener = this.renderer.listen(button, 'click', (event: MouseEvent) => {
      event.preventDefault();
      this.toggleVisibility();
    });
  }

  private toggleVisibility(): void {
    if (!this.button || !this.icon) {
      return;
    }

    this.isVisible = !this.isVisible;
    this.renderer.setProperty(
      this.element.nativeElement,
      'type',
      this.isVisible ? 'text' : 'password',
    );
    this.renderer.setAttribute(
      this.icon,
      'class',
      this.isVisible ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye',
    );
    this.renderer.setAttribute(
      this.button,
      'aria-label',
      this.isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña',
    );
    this.renderer.setAttribute(
      this.button,
      'aria-pressed',
      String(this.isVisible),
    );
  }

  private removeToggle(): void {
    this.removeClickListener?.();
    this.removeClickListener = null;

    if (this.button?.parentElement) {
      this.renderer.removeChild(this.button.parentElement, this.button);
    }

    this.button = null;
    this.icon = null;
    this.isVisible = false;
    this.renderer.setProperty(this.element.nativeElement, 'type', 'password');
  }
}
