# Huerta

Una cooperativa reparte una cesta de verdura a la semana a 12.000 hogares. Este es el proyecto que usa el curso «Arquitecto de software», de la primera clase a la última.

## Qué hace falta

- Java 21. Con otro JDK instalado, Gradle avisa.
- Docker con Compose, para la base, el correo entre programas y la puerta.
- 8 GB de memoria y 3 GB libres en el disco.

Gradle no se instala: viene con `./gradlew`. En Windows, `gradlew.bat`. El script `replica/levantar.sh` necesita un terminal de tipo Unix; en Windows, WSL o Git Bash.

## Encender

```bash
docker compose up -d base correo      # PostgreSQL en 5432 y RabbitMQ en 5672
docker compose up -d puerta           # NGINX en 9000, solo para la clase 2 del módulo 3
sh replica/levantar.sh                # dos PostgreSQL, en 5433 y 5434, para la clase 3 del módulo 3
./gradlew test
```

Las pruebas borran y crean sus propias tablas en la base `huerta`. No apuntes el proyecto a una base que te importe.

### La puerta en Mac y en Windows

La puerta usa la red de tu ordenador (`network_mode: host`) para llegar a las tres copias del programa, en los puertos 9001 a 9003. En Linux funciona sin más. En Docker Desktop hay que activarlo en los ajustes, dentro de la parte de red («Enable host networking»). Si no quieres activarlo, cambia `127.0.0.1` por `host.docker.internal` en `nginx/nginx.conf`, quita `network_mode` de `compose.yml` y pon `ports: ["9000:9000"]`.

## Módulo a módulo

| Módulo | Pruebas | Medidas |
|---|---|---|
| 1. Patrones | `./gradlew test --tests '*pedidos*' --tests '*AvisosTest' --tests '*EnvioTest'` | |
| 2. Dominio y fronteras | `--tests '*FronterasTest' --tests '*RepartoTest'` | `AgregadoGrande` |
| 3. Diseño de sistemas | `--tests '*LlamadasTest'` | `Numeros`, `Camino`, `Balanceo`, `Copia`, `Tormenta` |
| 4. Servicios | `--tests '*FachadaTest' --tests '*ContratoTest'` | |
| 5. Eventos | `--tests '*MensajesTest' --tests '*SagaTest' --tests '*LibroTest'` | `EscrituraDoble` |
| 6. En la nube | `--tests '*TurnosTest' --tests '*CanarioTest'` | `Vecino`, `CambiarColumna`, `Apagar` |
| 7. Seguridad | `--tests '*AmenazasTest' --tests '*PermisosTest' --tests '*LlaveroTest' --tests '*GuardianTest'` | |
| 8. Documentar | `--tests '*DocumentosTest'` | |

Una medida se ejecuta así:

```bash
./gradlew -q probar -Pclase=es.huerta.medidas.Vecino
```

Los números cambian de un ordenador a otro. Lo que no cambia es quién gana.

## Dónde está cada cosa

- `src/main/java/es/huerta/pedidos`, `almacen`, `reparto`, `cobros`: los cuatro contextos.
- `mensajes`, `saga`, `saldo`: los eventos.
- `casas`, `salidas`: varios clientes y versiones nuevas.
- `permisos`, `cifrado`, `lector` y `seguridad/`: quién puede hacer qué.
- `docs/adr` y `docs/arquitectura`: las decisiones y los dibujos.
- `contratos/`: lo que un servicio promete a otro.

## Apagar

```bash
docker compose down
docker rm -f huerta-principal huerta-copia && docker network rm huerta-red
```

Las claves de `compose.yml` son de juguete. No las uses fuera de tu ordenador.
