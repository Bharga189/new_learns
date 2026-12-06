import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { AuthInterceptor } from 'shared';
import { RemoteRootComponent } from './remote-root.component';

@NgModule({
  declarations: [RemoteRootComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    RouterModule.forRoot([
      { path: '', pathMatch: 'full', redirectTo: 'policies' },
      {
        path: 'policies',
        loadChildren: () =>
          import('./features/policies/policies.module').then((m) => m.PoliciesModule)
      }
    ])
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [RemoteRootComponent]
})
export class RemoteAppModule {}
