# Aberturas

Aplicacion web para presupuestacion automatica de aberturas de aluminio basada en:

- plantillas configurables
- materiales
- reglas de calculo persistidas en base de datos

## Stack

- Backend: Node.js + Express + SQLite
- Frontend: React + Vite

## Como ejecutar

### Desarrollo completo

```bash
npm install
npm run dev
```

Esto levanta:

- backend en `http://localhost:3001`
- frontend en `http://localhost:5173`

### Solo backend

```bash
cd backend
npm install
npm run dev
```

### Solo frontend

```bash
cd frontend
npm install
npm run dev
```

## Datos semilla

La primera vez que inicia el backend se crea `backend/data/aberturas.sqlite` con:

- materiales base
- plantilla `Ventana corrediza`
- plantilla `Paño fijo`
- reglas de ejemplo

## API principal

- `GET /api/materiales`
- `GET /api/plantillas`
- `GET /api/plantillas/:id`
- `POST /api/calcular`
- `POST /api/admin/materiales`
- `POST /api/admin/plantillas`
- `POST /api/admin/plantillas/:id/materiales`

## Criterios del calculo

- medidas de entrada en `mm`
- perfiles: `mm -> m -> kg`
- vidrio: `mm2 -> m2`
- accesorios: `unidad`
- formulas soportadas: `+ - * /` y parentesis con variables `ancho` y `alto`
