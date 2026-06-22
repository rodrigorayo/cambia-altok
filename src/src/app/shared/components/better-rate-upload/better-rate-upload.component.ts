import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Output, ViewChild, signal } from '@angular/core';

export interface BetterRateFileEvent {
  file: File;
}

@Component({
  selector: 'app-better-rate-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './better-rate-upload.component.html',
  styleUrl: './better-rate-upload.component.scss',
})
export class BetterRateUploadComponent {
  private readonly maxSizeBytes = 5 * 1024 * 1024;
  private readonly allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  @Output() fileSelected = new EventEmitter<BetterRateFileEvent>();

  readonly isDragOver = signal(false);
  readonly selectedFileName = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  openFilePicker(): void {
    this.fileInput?.nativeElement.click();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processFile(files[0]);
    }
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.processFile(input.files[0]);
    }
  }

  private processFile(file: File): void {
    this.errorMessage.set(null);

    if (!this.allowedTypes.includes(file.type)) {
      this.selectedFileName.set(null);
      this.errorMessage.set('Formato no válido. Solo JPG, PNG o PDF.');
      return;
    }

    if (file.size > this.maxSizeBytes) {
      this.selectedFileName.set(null);
      this.errorMessage.set('El archivo supera el máximo de 5MB.');
      return;
    }

    this.selectedFileName.set(file.name);
    this.fileSelected.emit({ file });
  }
}
