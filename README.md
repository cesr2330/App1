# Conversor Psi ↔ Bar (estático) — con copiar y modo oscuro automático

Pequeña aplicación web para convertir entre **psi** y **bar** en tiempo real mientras se escribe. No requiere backend ni login — todo en el navegador y sin persistencia.

## Nuevas funcionalidades añadidas
- **Botón para copiar** el valor (si existe) al portapapeles en cada campo. Copia la precisión completa si está disponible.
- **Modo oscuro automático**: la interfaz cambia según la preferencia del sistema (`prefers-color-scheme`).
- Confirmación visual (toast) y anuncio accesible al copiar.

## Archivos
- `index.html`
- `styles.css`
- `script.js`
- `README.md`

## Cómo usar localmente
1. Pega los archivos en una carpeta.
2. Abre `index.html` en tu navegador (https no es necesario para pruebas locales, pero sí para `navigator.clipboard` en despliegue HTTPS).
3. Escribe en **Psi** o **Bar** para convertir automáticamente.
4. Presiona el icono 📋 para copiar el valor (se copiará la precisión completa si existe).

## Despliegue
Funciona perfecto como sitio estático: GitHub Pages, Netlify, Vercel.

## Pruebas rápidas
- `100` psi → `6.895` bar.
- `10` bar → `145.038` psi.
- `1,5` (coma) se interpreta correctamente.
- Copiar valor y ver el toast “Copiado al portapapeles”.
