# Senda

La app del curso «Desarrollador de apps móviles»: rutas de montaña que se abren sin cobertura.

| Carpeta | Qué es | Cómo se prueba |
|---|---|---|
| `nucleo/` | Las reglas, en Kotlin | `./gradlew test` |
| `android/` | La app en Compose | `./gradlew testDebugUnitTest` · `./gradlew installDebug` |
| `hilt/` | El mismo reparto con Hilt | Se lee en el módulo 02 |
| `swift/` | El núcleo en Swift | `swift test` |
| `ios/` | Las pantallas en SwiftUI | Crea un proyecto en Xcode y añade la carpeta. Sin compilar por nosotros |
| `rn/` | La app en Expo | `npm ci && npx jest` · `npx expo start` |
| `flutter/` | La app en Flutter | `flutter test` · `flutter run` |
| `api/` | El servidor, sin librerías | `node --test` · `node servidor.mjs` |

- Android contra el servidor: arranca `api/` y ejecuta `./gradlew installDebug -PconServidor` en el emulador.
- El test que entra de verdad: `SENDA_API=http://localhost:8080/ ./gradlew testDebugUnitTest`.
- Publicar: `android/fastlane/Fastfile`, `.github/workflows/android.yml` y `PRIVACIDAD.md`.
- No hay ninguna clave en esta carpeta. La tuya se crea en el módulo 07 y se queda fuera.
