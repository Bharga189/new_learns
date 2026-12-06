import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { RemoteRootComponent } from './remote-root.component';

@NgModule({
  declarations: [RemoteRootComponent],
  imports: [
    BrowserModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'policies' },
      {
        path: 'policies',
        loadChildren: () =>
          import('./features/policies/policies.module').then((m) => m.PoliciesModule)
      }
    ])
  ],
  bootstrap: [RemoteRootComponent]
})
export class RemoteAppModule {}
