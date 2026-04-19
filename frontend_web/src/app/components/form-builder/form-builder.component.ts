import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkflowNode } from '../workflow-designer/workflow-designer.component';

export interface FormField {
  id: string;
  label: string;
  type: string; // text, number, date, file, select
  required: boolean;
  options?: string[]; // Para selects
}

@Component({
  selector: 'app-form-builder',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './form-builder.component.html'
})
export class FormBuilderComponent implements OnChanges {
  @Input() node!: WorkflowNode;
  @Output() schemaUpdated = new EventEmitter<FormField[]>();

  fields: FormField[] = [];

  ngOnChanges() {
    if (this.node && this.node.formSchema) {
      this.fields = [...this.node.formSchema];
    } else {
      this.fields = [];
    }
  }

  addField(type: string) {
    const newField: FormField = {
      id: 'field_' + Math.random().toString(36).substr(2, 9),
      label: 'Nuevo Campo Obtenido',
      type: type,
      required: false
    };
    if (type === 'select') {
      newField.options = ['Opción A', 'Opción B'];
    }
    this.fields.push(newField);
    this.emitChange();
  }

  removeField(index: number) {
    this.fields.splice(index, 1);
    this.emitChange();
  }

  emitChange() {
    this.schemaUpdated.emit(this.fields);
  }
}
