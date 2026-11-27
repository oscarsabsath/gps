# Transporte España App (Renfe Vías · Buses Dársenas · MapLibre · Incidencias)

Monorepo en **TypeScript** con:
- **`packages/shared`**: Tipos compartidos de estaciones, salidas, vías/dársenas, incidencias y corredores de mapa.
- **`backend/`**: API en **Node.js + Fastify + TypeScript** con conectores para **Renfe GTFS-RT**, **Adif (vías)**, **Consorcios Regionales de toda España (dársenas de buses intermunicipales)** y **NAP (Ministerio de Transportes)**.
- **`mobile/`**: App móvil en **React Native + Expo + Expo Router** con mapa interactivo **MapLibre GL + OpenStreetMap** (compatible con Expo Go y Web).

## Cobertura incluida
- **Renfe / Adif (Vías de salida):** Madrid Atocha, Madrid Chamartín, Barcelona-Sants, Sevilla-Santa Justa, Málaga-María Zambrano, València Nord / Joaquín Sorolla, Bilbao-Abando, Zaragoza-Delicias, Santiago de Compostela, Valladolid-Campo Grande, Oviedo.
- **Autobuses Intermunicipales (Dársenas, plantas e islas):** Moncloa, Avenida de América, Príncipe Pío, Estación Sur (Madrid CRTM), Estació del Nord y Sants (Cataluña ATM), Plaza de Armas Sevilla y Málaga (Andalucía CTAN), Estación de Autobuses de València (ATMV), Bilbao Intermodal (País Vasco), Zaragoza Delicias (Aragón), Santiago Intermodal (Galicia), Valladolid (CyL) y Oviedo (Asturias).

## Cómo ejecutar

### 1. Instalar dependencias
```bash
npm install
npm run build:shared
```

### 2. Arrancar el Backend
Copia `.env.example` a `.env` (opcionalmente añade tu clave gratuita `NAP_API_KEY` de https://nap.transportes.gob.es):
```bash
npm run dev:backend
```
El servidor quedará disponible en `http://localhost:3001/api/health`.

### 3. Arrancar la App Móvil (Expo)
```bash
npm run dev:mobile
```
- Escanea el código QR con **Expo Go** en tu móvil Android/iOS (recuerda abrir la pestaña **Ajustes** en la app e introducir la IP local de tu PC, ej. `http://192.168.1.X:3001`).
- O pulsa `w` en la terminal de Expo para previsualizarla en navegador web.

## Tests y verificación
```bash
npm run build:shared
npm run build:backend
npm run test:backend
npm run typecheck:mobile
```
