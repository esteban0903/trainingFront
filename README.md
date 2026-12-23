![Abro la app y ya sé qué hacer hoy](docs/portada.png)

# Mi app de entrenamiento

Mi reloj guardaba todo lo que entrenaba, pero pensar seguía siendo trabajo mío: qué toca hoy, cuánto peso poner, si conviene descansar. Esta app lo decide con mis datos y me explica por qué.

**[Ver la app con mis datos reales](https://training-front-drab.vercel.app)** (solo lectura) · [El cerebro de la app: backend](https://github.com/esteban0903/trainingBack)

## Qué puedo hacer con ella

| | |
|---|---|
| **Hoy** | Ver la sesión, los pesos y el motivo de cada uno |
| **¿Cómo te sientes?** | Avisar que estoy adolorido o enfermo, y el plan se ajusta |
| **Cambiar la sesión** | Traer otra del resto de la semana si hoy no me sirve la que toca |
| **Calendario** | Ver gym y kilómetros juntos, lo hecho y lo planeado |
| **Progreso** | Seguir el peso de cada ejercicio desde el primer día |
| **Correr** | Ver ritmo, carga semanal y mejores marcas |

## Gym

![Peso y repeticiones para cada serie](docs/gym.png)

## Calendario

![Gym y trotes en un mismo mes](docs/calendario.png)

## Quién puede cambiar qué

Cualquiera con el link puede mirar. Solo mis dispositivos vinculados pueden cambiar algo, y quien lo controla es el backend, no la pantalla.

## Por dentro

Next.js 15, React 19, TypeScript, Tailwind CSS y Recharts. Se instala en el celular como una app (PWA) y está desplegada en Vercel.

<details>
<summary><b>Correrla en tu computador</b></summary>

Necesitas Node 20 o superior y el [backend](https://github.com/esteban0903/trainingBack) corriendo.

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000/api
npm run dev
```

Abre http://localhost:3000.

**App de Android (opcional):** `build-apk.bat` genera `dist/training.apk`. Necesita JDK 21 y el SDK de Android.

</details>

---

Proyecto personal e independiente, sin relación con Garmin. No reemplaza a un entrenador ni a un médico.
