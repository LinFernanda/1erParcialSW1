import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { WorkflowDesignerComponent } from './components/workflow-designer/workflow-designer.component';
import { FuncionarioComponent } from './components/funcionario/funcionario.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'admin', component: WorkflowDesignerComponent },
  { path: 'funcionario', component: FuncionarioComponent },
  { path: '**', redirectTo: 'login' }
];
