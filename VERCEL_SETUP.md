# Guía de Conexión de Vercel a la Base de Datos & API de TopRD.do

Para que tu frontend en **Vercel** (`https://toprd-three.vercel.app`) se comunique perfectamente con tu backend y base de datos, sigue estos 2 pasos sencillos:

---

### Paso 1: Configurar la URL del Backend en Vercel
1. Ve a tu panel de Vercel: **[vercel.com/dashboard](https://vercel.com/dashboard)**
2. Entra a tu proyecto **`toprd-three`**.
3. Haz clic en **Settings** (Configuración) ➡️ **Environment Variables** (Variables de entorno).
4. Agrega una nueva variable:
   - **Key (Nombre):** `VITE_API_URL`
   - **Value (Valor):** `https://ais-dev-h34qnfjoneudky6pjnjx37-648926601385.us-east1.run.app` (o el URL de tu backend en Cloud Run)
5. Haz clic en **Save** (Guardar).
6. Haz un nuevo **Redeploy** en Vercel para que tome los cambios.

---

### Paso 2: Habilitar Inicio de Sesión de Google para Vercel
1. Entra a la consola de Firebase: **[console.firebase.google.com](https://console.firebase.google.com/project/genuine-xray-5dckx/authentication/settings)**
2. En la sección **Authentication ➡️ Settings ➡️ Authorized domains**:
3. Haz clic en **Add domain** y agrega:
   `toprd-three.vercel.app`
4. Guarda y listo.
