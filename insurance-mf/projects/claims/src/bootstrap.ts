import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { RemoteAppModule } from './app/remote-app.module';

platformBrowserDynamic()
  .bootstrapModule(RemoteAppModule)
  .catch((err) => console.error(err));
