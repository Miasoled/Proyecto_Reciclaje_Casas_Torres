# Estación de reciclaje interactiva 3D

Simulación web de una estación de siete tachos con tapas animadas. Permite depositar residuos de ejemplo con tarjetas o clasificarlos con una cámara en vivo usando un modelo MobileNetV2 entrenado en Google Colab.

## Requisitos

- Node.js y npm.
- Python 3.11 recomendado para ejecutar TensorFlow en Windows.
- Los archivos del modelo: `models/mobilenet.keras` y `models/class_names.json`.

## Instalación

Instala las dependencias web desde la carpeta del proyecto:

```powershell
npm install
```

Instala las dependencias de Python para la API del clasificador:

```powershell
python -m pip install -r server/requirements.txt
```

## Ejecutar la aplicación

La aplicación web y la API del modelo se inician en terminales separadas. Mantén ambas abiertas.

Terminal 1, inicia el servicio que carga MobileNetV2:

```powershell
npm run dev:model
```

Terminal 2, inicia la interfaz:

```powershell
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). La primera carga de la API puede tardar mientras TensorFlow carga el modelo.

## Usar la cámara

1. Pulsa **Iniciar cámara** y permite el acceso cuando el navegador lo solicite.
2. Muestra un residuo centrado y bien iluminado frente a la cámara.
3. La app analiza cuadros periódicamente. Cuando obtiene la misma clase en tres cuadros consecutivos con al menos 55 % de confianza, abre el tacho asignado.
4. Pulsa **Detener cámara** para apagarla.

La cámara funciona en `localhost` o en una página servida mediante HTTPS. Si no se puede iniciar, revisa los permisos de cámara del navegador y que otra aplicación no la esté usando. También puedes pulsar **Elegir foto** o usar las tarjetas para simular un depósito sin clasificación automática.

## Clases del modelo y tachos

| Clase del modelo | Tacho de la simulación |
| --- | --- |
| `cardboard` | Papel y Cartón |
| `paper` | Papel y Cartón |
| `glass` | Vidrio |
| `metal` | Metal |
| `plastic` | Plástico |
| `trash` | Ordinarios |

La estación conserva siete tachos: Plástico, Ordinarios, Orgánicos, Papel y Cartón, Vidrio, Metal y Peligrosos. Orgánicos y Peligrosos se pueden seleccionar con las tarjetas, pero el modelo no predice esas clases porque no formaron parte de su entrenamiento. Si la confianza de una predicción es menor al 55 %, no se abre ningún tacho.

El modelo obtuvo cerca de 85 % de exactitud en su conjunto de prueba. `trash` fue su clase más débil (F1 de 0,65); una predicción del modelo no garantiza que el residuo esté correctamente clasificado. Para reconocer frutas y residuos orgánicos, hay que entrenar una versión del modelo que incluya esa clase y ejemplos representativos.

## Comandos útiles

```powershell
npm run lint
npm run build
```

`npm run lint` revisa los tipos TypeScript. `npm run build` genera la versión web de producción; la API local de Python debe desplegarse por separado para mantener la clasificación por cámara.
