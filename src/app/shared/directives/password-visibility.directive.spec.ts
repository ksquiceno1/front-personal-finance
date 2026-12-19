import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PasswordVisibilityDirective } from './password-visibility.directive';

@Component({
  template: `
    <div class="enabled-field">
      <input
        id="enabled-password"
        type="password"
        [appPasswordVisibility]="true"
      >
    </div>
    <div class="disabled-field">
      <input
        id="disabled-password"
        type="password"
        [appPasswordVisibility]="false"
      >
    </div>
  `,
  imports: [PasswordVisibilityDirective],
})
class PasswordVisibilityHost {}

describe('PasswordVisibilityDirective', () => {
  let fixture: ComponentFixture<PasswordVisibilityHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PasswordVisibilityHost],
    }).compileComponents();

    fixture = TestBed.createComponent(PasswordVisibilityHost);
    fixture.detectChanges();
  });

  it('adds a toggle only to enabled password inputs', () => {
    const enabledInput = fixture.nativeElement.querySelector(
      '#enabled-password',
    ) as HTMLInputElement;
    const disabledInput = fixture.nativeElement.querySelector(
      '#disabled-password',
    ) as HTMLInputElement;
    const enabledToggle = fixture.nativeElement.querySelector(
      '.enabled-field .password-toggle',
    ) as HTMLButtonElement;
    const disabledToggle = fixture.nativeElement.querySelector(
      '.disabled-field .password-toggle',
    );

    expect(enabledToggle).not.toBeNull();
    expect(disabledToggle).toBeNull();

    enabledToggle.click();
    expect(enabledInput.type).toBe('text');
    expect(enabledToggle.getAttribute('aria-pressed')).toBe('true');

    enabledToggle.click();
    expect(enabledInput.type).toBe('password');
    expect(enabledToggle.getAttribute('aria-pressed')).toBe('false');
    expect(disabledInput.type).toBe('password');
  });
});
