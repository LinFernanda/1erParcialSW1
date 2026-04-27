import { Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { WorkflowDesignerComponent } from './components/workflow-designer/workflow-designer.component';
import { FuncionarioComponent } from './components/funcionario/funcionario.component';
import { ConfigPanelComponent } from './components/config-panel/config-panel.component';
import { AnalyticsDashboardComponent } from './components/analytics-dashboard/analytics-dashboard.component';
import { authGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { 
    path: 'admin/config', 
    component: ConfigPanelComponent,
    canActivate: [authGuard],
    data: { role: 'ADMINISTRADOR' }
  },
  { 
    path: 'admin/designer', 
    component: WorkflowDesignerComponent,
    canActivate: [authGuard],
    data: { role: 'ADMINISTRADOR' }
  },
  { 
    path: 'admin/analytics', 
    component: AnalyticsDashboardComponent,
    canActivate: [authGuard],
    data: { role: 'ADMINISTRADOR' }
  },
  { 
    path: 'funcionario', 
    component: FuncionarioComponent,
    canActivate: [authGuard],
    data: { role: 'OPERATIVO' }
  },
  { path: '**', redirectTo: 'login' }
];
