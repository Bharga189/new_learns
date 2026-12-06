import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { RemoteRootComponent } from './remote-root.component';

@NgModule({
  declarations: [RemoteRootComponent],
  imports: [
    BrowserModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'claims' },
      {
        path: 'claims',
        loadChildren: () =>
          import('./features/claims/claims.module').then((m) => m.ClaimsModule)
      }
    ])
  ],
  bootstrap: [RemoteRootComponent]
})
export class RemoteAppModule {}
