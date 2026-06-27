import { Component, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-referral-banner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './referral-banner.html'
})
export class ReferralBannerComponent implements OnInit, OnDestroy {
  activePromotionIndex = signal(0);
  private interval: any;

  ngOnInit() {
    if (typeof window !== 'undefined') {
      this.interval = setInterval(() => {
        this.activePromotionIndex.update(i => (i + 1) % 2);
      }, 5000);
    }
  }

  ngOnDestroy() {
    clearInterval(this.interval);
  }
}
