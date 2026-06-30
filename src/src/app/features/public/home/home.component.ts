import { Component, computed, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RateService } from '../../../core/services/rate.service';
import { CalculatorComponent } from '../../../shared/components/calculator/calculator.component';
import { BetterRateUploadComponent } from '../../../shared/components/better-rate-upload/better-rate-upload.component';
import { MOCK_BANKS } from '../../../core/mock-data/banks.mock';
import { Bank } from '../../../core/models/bank.model';
import { ReferralBannerComponent } from '../../../shared/components/referral-banner/referral-banner';
import { AboutUs } from '../../../shared/components/about-us/about-us';
import { HowItWorks } from '../../../shared/components/how-it-works/how-it-works';
import { WhyUs } from '../../../shared/components/why-us/why-us';
import { TrustNumbers } from '../../../shared/components/trust-numbers/trust-numbers';

interface Testimonial {
  name: string;
  stars: number;
  text: string;
  gender: 'male' | 'female';
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, CalculatorComponent, BetterRateUploadComponent, ReferralBannerComponent, AboutUs, HowItWorks, WhyUs, TrustNumbers],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly rateService = inject(RateService);

  readonly banks: Bank[] = MOCK_BANKS.filter(b => b.activo);
  readonly bolivianBanks = this.banks.filter(b => b.pais === 'Bolivia');
  readonly peruvianBanks = this.banks.filter(b => b.pais === 'Peru');

  readonly effectiveRate = computed(() => {
    this.rateService.rate();
    return this.rateService.getEffectiveRate();
  });

  readonly lastUpdated = computed(() => {
    const rate = this.effectiveRate();
    return rate?.fechaActualizacion ?? null;
  });

  readonly rateSource = computed(() => {
    const rate = this.effectiveRate();
    return rate?.fuente ?? null;
  });

  readonly isRateStale = computed(() => {
    const rate = this.effectiveRate();
    if (!rate) return true;
    const updated = new Date(rate.fechaActualizacion).getTime();
    const now = Date.now();
    return now - updated > 10 * 60 * 1000;
  });

  // Toggles and Options from altok-peru
  isPersonas = signal(true);
  isMobileMenuOpen = signal(false);
  isPromociones = signal(false);
  isAyuda = signal(false);
  isContacto = signal(false);
  tipoCambio = signal<'BOB_TO_PEN' | 'PEN_TO_BOB'>('BOB_TO_PEN');
  activeRadarSlideIndex = signal(0);
  activePromotionIndex = signal(0);

  private intervals: any[] = [];

  ngOnInit(): void {
    this.rateService.startPolling();
    if (typeof window !== 'undefined') {
      this.intervals.push(setInterval(() => {
        this.nextRadarSlide();
        this.nextPromotionSlide();
      }, 5000));
    }
  }

  ngOnDestroy(): void {
    this.rateService.stopPolling();
    this.intervals.forEach(i => clearInterval(i));
  }

  nextRadarSlide() {
    this.activeRadarSlideIndex.set((this.activeRadarSlideIndex() + 1) % 3);
  }

  nextPromotionSlide() {
    this.activePromotionIndex.set((this.activePromotionIndex() + 1) % 2);
  }

  // File upload simulation (used for general file inputs if any)
  uploadedFileName = signal<string | null>(null);
  
  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.uploadedFileName.set(input.files[0].name);
    }
  }

  // Testimonials Carousel
  activeTestimonialIndex = signal(0);
  testimonials: Testimonial[] = [
    { name: 'Nicole Rodriguez', stars: 5, text: 'Es buenísimo. Probé la plataforma de Cambia Altok hace un mes y realmente superó mi expectativa. Tienen una tasa excelente y el proceso es súper seguro.', gender: 'female' },
    { name: 'Milagros Lujan', stars: 5, text: 'Me encanta el servicio de Cambia Altok. Una vez cometí un error al depositar y me alertaron de inmediato. En menos de una hora solucionaron todo de forma transparente.', gender: 'female' },
    { name: 'Jean Paul', stars: 5, text: 'Excelente servicio para empresas. Las tasas en Cambia Altok son competitivas y las transferencias demoran menos de 15 minutos en horario de oficina. Súper recomendado.', gender: 'male' },
    { name: 'Renato Flores', stars: 5, text: 'La facilidad para cambiar soles y bolivianos es increíble. Todo es online, rápido y con la mejor tasa del mercado. El soporte al cliente es de primer nivel.', gender: 'male' },
    { name: 'Sofia Montes', stars: 5, text: 'Cambio mis fondos de forma frecuente aquí. Lo que más me gusta es la seguridad y la rapidez. La transferencia llega en minutos y la cotización es inmejorable.', gender: 'female' }
  ];

  visibleTestimonials = computed(() => {
    const idx = this.activeTestimonialIndex();
    return [
      { ...this.testimonials[idx], index: idx, isActive: true },
      { ...this.testimonials[(idx + 1) % 5], index: (idx + 1) % 5, isActive: false },
      { ...this.testimonials[(idx + 2) % 5], index: (idx + 2) % 5, isActive: false }
    ];
  });

  nextTestimonial() {
    const nextIdx = (this.activeTestimonialIndex() + 1) % 5;
    this.activeTestimonialIndex.set(nextIdx);
  }

  prevTestimonial() {
    const prevIdx = (this.activeTestimonialIndex() - 1 + 5) % 5;
    this.activeTestimonialIndex.set(prevIdx);
  }

  // Trend Chart Month Selection
  selectedMonth = signal<'junio' | 'mayo' | 'abril' | 'marzo'>('junio');
  
  selectMonth(month: 'junio' | 'mayo' | 'abril' | 'marzo') {
    this.selectedMonth.set(month);
  }

  // Trend Chart points
  chartData = computed(() => {
    const m = this.selectedMonth();
    if (m === 'junio') return { compra: 'M 10,80 Q 75,40 150,90 T 290,110 T 430,70 T 570,80 T 710,50 T 850,75', venta: 'M 10,60 Q 75,20 150,70 T 290,90 T 430,50 T 570,60 T 710,30 T 850,55' };
    if (m === 'mayo') return { compra: 'M 10,90 Q 75,60 150,70 T 290,100 T 430,80 T 570,90 T 710,40 T 850,65', venta: 'M 10,70 Q 75,40 150,50 T 290,80 T 430,60 T 570,70 T 710,20 T 850,45' };
    if (m === 'abril') return { compra: 'M 10,110 Q 75,90 150,110 T 290,80 T 430,90 T 570,70 T 710,80 T 850,50', venta: 'M 10,90 Q 75,70 150,90 T 290,60 T 430,70 T 570,50 T 710,60 T 850,30' };
    return { compra: 'M 10,70 Q 75,30 150,60 T 290,80 T 430,40 T 570,50 T 710,20 T 850,40', venta: 'M 10,50 Q 75,10 150,40 T 290,60 T 430,20 T 570,30 T 710,10 T 850,20' };
  });

  // EMPRESAS STATES
  activePromoCouponIndex = signal(1);
  faqOpen = signal<boolean[]>([true, false, false, false, false]);

  toggleFaq(index: number) {
    const current = [...this.faqOpen()];
    current[index] = !current[index];
    this.faqOpen.set(current);
  }

  faqAyudaOpen = signal<{ [key: string]: boolean }>({});

  toggleAyudaFaq(id: string) {
    const current = { ...this.faqAyudaOpen() };
    current[id] = !current[id];
    this.faqAyudaOpen.set(current);
  }

  activeCompanyTestimonialIndex = signal(0);
  companyTestimonials = [
    { company: 'AGC', logoText: 'AGC', text: 'Son súper confiables y rápidos para hacer los cambios con los bancos que necesito.', author: 'Hugo Gomero' },
    { company: 'FACTOR TECH', logoText: 'FACTOR TECH', text: 'Su servicio es muy bueno y rápido. Ofrece a los usuarios una experiencia confiable y conveniente.', author: 'Felipe Díaz' },
    { company: 'ZINSAC', logoText: 'ZINSAC', text: 'La plataforma es sencilla de usar y entender. Es una marca que transmite confianza.', author: 'Alfonso' }
  ];

  nextCompanyTestimonial() {
    const nextIdx = (this.activeCompanyTestimonialIndex() + 1) % this.companyTestimonials.length;
    this.activeCompanyTestimonialIndex.set(nextIdx);
  }

  prevCompanyTestimonial() {
    const prevIdx = (this.activeCompanyTestimonialIndex() - 1 + this.companyTestimonials.length) % this.companyTestimonials.length;
    this.activeCompanyTestimonialIndex.set(prevIdx);
  }

  selectCompanyTestimonial(index: number) {
    this.activeCompanyTestimonialIndex.set(index);
  }
}
