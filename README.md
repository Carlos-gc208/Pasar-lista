# Pasar lista (prototipo)

Web para pasar lista desde el móvil. Sin servidor: los datos se guardan en el navegador (localStorage).
Todas las personas son inventadas. **No escribas datos reales de ningún niño.**

Para probarla en el ordenador, abre `index.html` con doble clic.

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página |
| `css/estilos.css` | El diseño |
| `js/datos-prueba.js` | La escuela, las cuentas y los niños inventados |
| `js/permisos.js` | Qué puede hacer cada rol |
| `js/datos.js` | El único archivo que lee y escribe en localStorage |
| `js/pantallas.js` | Lo que se dibuja en cada pantalla |
| `js/app.js` | Navegación y botones |

Todas las cuentas de prueba usan la contraseña `demo`. No protege nada: lo que se escribe solo se compara en el navegador.

## Publicarla en GitHub Pages

1. En GitHub, crea un repositorio público, por ejemplo `pasar-lista`.
2. Entra en **uploading an existing file** y arrastra todo lo que hay dentro de esta carpeta. `index.html` tiene que quedar en la raíz. Pulsa **Commit changes**.
3. Ve a **Settings > Pages**. En **Source** elige **Deploy from a branch**, en **Branch** elige `main` y `/ (root)`, y pulsa **Save**.
4. Espera un par de minutos y recarga esa página: aparecerá la dirección, del tipo `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.

## Pasar a un servidor

Cambia el interior de las funciones de `js/datos.js` por llamadas `fetch()`. Los nombres y lo que devuelven se
mantienen, así que las pantallas no cambian. El servidor debe repetir las comprobaciones de `js/permisos.js`:
lo que se comprueba en el navegador se puede saltar.
