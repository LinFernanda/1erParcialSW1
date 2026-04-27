import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  options?: string[];
}

@Component({
  selector: 'app-dynamic-form-renderer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dynamic-form-renderer.component.html',
  styleUrl: './dynamic-form-renderer.component.css'
})
export class DynamicFormRendererComponent {
  @Input() fields: FormField[] = [];
  @Input() readonly = false;
  @Output() formSubmitted = new EventEmitter<any>();

  formData: { [key: string]: any } = {};
  errors: { [key: string]: string } = {};

  onSubmit() {
    this.errors = {};
    let valid = true;

    for (const field of this.fields) {
      if (field.required && !this.formData[field.id]) {
        this.errors[field.id] = `${field.label} es requerido`;
        valid = false;
      }
    }

    if (valid) {
      this.formSubmitted.emit(this.formData);
    }
  }

  getFieldValue(fieldId: string): any {
    return this.formData[fieldId] || '';
  }

  setFieldValue(fieldId: string, value: any) {
    this.formData[fieldId] = value;
    if (this.errors[fieldId]) {
      delete this.errors[fieldId];
    }
  }
}
