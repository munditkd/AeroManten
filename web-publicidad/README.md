# Sitio de publicidad — aeromanten.com.ar

Sitio **estático** (sin sistema, sin base de datos, sin login/registro) para el
dominio **aeromanten.com.ar**. Es independiente de la app AeroManten (que vive
en el resto del repo): acá solo hay HTML + CSS + imágenes.

Es "lo opuesto" a la instancia dynamyk.com.ar (que es solo el software): este
dominio es solo la parte publicitaria.

## Archivos

- `index.html`, `servicios.html`, `nosotros.html`, `contacto.html` — las 4 páginas.
- `input.css` — fuente de Tailwind v4 (incluye la paleta celeste / gris / marrón).
- `styles.css` — **CSS ya compilado** (es lo que realmente se sirve).
- `logo-aeromanten.jpeg`, `logo-icon.png` — imágenes.

Las 3 páginas internas (servicios/nosotros/contacto) usan una franja azul con el
logo arriba; la home tiene el hero completo. El header es solo de marketing
(Inicio / Servicios / Nosotros / Contacto + botón WhatsApp), sin login ni registro.

## Editar y recompilar el CSS

Si cambiás clases de Tailwind en los `.html` o la paleta en `input.css`, hay que
regenerar `styles.css` (necesita Node):

```bash
npm install
npm run build
# equivale a: npx @tailwindcss/cli -i input.css -o styles.css --minify
```

Para previsualizar, abrí `index.html` en el navegador (los links entre páginas
usan `.html`, funcionan abriendo el archivo local).

## Publicar (droplet 159.223.97.68)

El sitio se sirve desde `/var/www/aeromanten` en el droplet `159.223.97.68`
(el mismo de Dolibarr y dynamyk). nginx ya está configurado (vhost
`aeromanten.com.ar` + `www`, con SSL de certbot) — no hay que reiniciar nada,
solo reemplazar los archivos servibles:

```bash
scp index.html servicios.html nosotros.html contacto.html styles.css \
    logo-aeromanten.jpeg logo-icon.png \
    root@159.223.97.68:/var/www/aeromanten/
```

No hace falta subir `input.css`, `package.json` ni `node_modules` (son solo para
compilar). El DNS de `aeromanten.com.ar` apunta a ese droplet.
