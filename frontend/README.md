# Frontend — Gestión Documental

Esqueleto Angular de la Fase 0 (tarea 4.4). La documentación de decisiones y verificación está en el [bitácora](../docs/BITACORA.md#44-frontend-base) y en [`docs/phases/FASE-0-infraestructura.md`](../docs/phases/FASE-0-infraestructura.md).

```powershell
npm install
npm start                 # http://localhost:4200 (proxy /api → http://localhost:8080)
npm run build
npm test -- --watch=false
```

`proxy.conf.json` está registrado en `angular.json` para el dev server: todas las llamadas a `/api` se reenvían al backend en `:8080`. El backend debe estar arrancado antes de iniciar sesión desde el navegador.

Estructura: `src/app/core` (modelos, servicios, interceptores, guards y layout) y `src/app/features` (rutas lazy con placeholders hasta las fases 1-4).
