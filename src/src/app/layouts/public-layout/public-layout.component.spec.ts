import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PublicLayoutComponent } from './public-layout.component';
import { RouterTestingModule } from '@angular/router/testing';
import { Component } from '@angular/core';

// Mock NavbarComponent to avoid pulling in AuthService dependencies
@Component({
  selector: 'app-navbar',
  standalone: true,
  template: '<nav>Mock Navbar</nav>',
})
class MockNavbarComponent {}

describe('PublicLayoutComponent', () => {
  let component: PublicLayoutComponent;
  let fixture: ComponentFixture<PublicLayoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicLayoutComponent, RouterTestingModule],
    })
      .overrideComponent(PublicLayoutComponent, {
        remove: { imports: [] },
        add: { imports: [MockNavbarComponent, RouterTestingModule] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(PublicLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have the current year', () => {
    expect(component.currentYear).toBe(new Date().getFullYear());
  });

  it('should render the navbar', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
  });

  it('should render the footer', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('footer')).toBeTruthy();
  });

  it('should contain WhatsApp Bolivia link', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const link = compiled.querySelector('a[href="https://wa.me/59172237251"]');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('target')).toBe('_blank');
  });

  it('should contain WhatsApp Perú link', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const link = compiled.querySelector('a[href="https://wa.me/51755698566"]');
    expect(link).toBeTruthy();
    expect(link?.getAttribute('target')).toBe('_blank');
  });

  it('should contain email contact link', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const link = compiled.querySelector('a[href="mailto:contacto@cambiaaltok.com"]');
    expect(link).toBeTruthy();
  });

  it('should contain privacy policy link in footer', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const links = compiled.querySelectorAll('footer a');
    const policyLink = Array.from(links).find(
      (el) => el.textContent?.includes('Políticas de Privacidad')
    );
    expect(policyLink).toBeTruthy();
  });

  it('should contain copyright notice', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const copyright = compiled.querySelector('.footer-copyright');
    expect(copyright?.textContent).toContain('CambiaAltok');
    expect(copyright?.textContent).toContain(new Date().getFullYear().toString());
  });

  it('should have a router-outlet for public pages', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });
});
