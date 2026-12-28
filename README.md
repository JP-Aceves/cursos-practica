# Código de práctica de los cursos

El código de los cursos de autor de JP Aceves en Wayver, con una carpeta por curso. Los apuntes y las presentaciones están en cada ruta de Wayver; aquí solo está lo que se ejecuta.

| Curso | Qué hay |
|---|---|
| [AI Engineer](ai-engineer/practica/) | Ventanilla, un asistente para la secretaría de una universidad inventada, y la plantilla del proyecto final. |
| [Analista de Business Intelligence](analista-de-business-intelligence/cumbre/) | Cumbre, una cadena de tiendas de montaña. |
| [Arquitecto de software](arquitecto-de-software/huerta/) | Huerta, una cooperativa que reparte cestas de verdura. |
| [Backend Developer](backend-developer/codigo/) | La API Taquilla y los experimentos, módulo a módulo. |
| [Cloud Architect](cloud-architect/muelle/) | Muelle, una empresa que vende billetes de barco. |
| [Data Engineer](data-engineer/codigo/) | El proyecto `datos-trastienda`, módulo a módulo. El sistema del que salen los datos está en [trastienda](https://github.com/JP-Aceves/trastienda). |
| [Data Scientist](data-scientist/la-vega/) | La Vega, con los datos y los programas que los generan. |
| [Desarrollador de apps móviles](desarrollador-de-apps-moviles/senda/) | Senda, una app de rutas de montaña en Kotlin, Swift, Expo y Flutter. |
| [DevOps Platform Engineer](devops-platform-engineer/codigo/) | Los laboratorios y la plataforma, módulo a módulo. |
| [Entrevistas técnicas](entrevistas-tecnicas/practica/) | Los problemas con sus casos, los diseños y las herramientas de la candidatura. |
| [Especialista en IA responsable](especialista-en-ia-responsable/puente/) | Puente, una empresa de trabajo temporal. |
| [Frontend Developer](frontend-developer/codigo/) | Los ejercicios y proyectos, módulo a módulo. |
| [Full Stack Product Engineer](full-stack-product-engineer/codigo/) | El producto Buzón, módulo a módulo. |
| [Machine Learning Engineer](machine-learning-engineer/cierzo/) | Cierzo, una empresa de paquetería. |
| [MLOps Engineer](mlops-engineer/compas/) | Compás, una cadena de gimnasios. |
| [QA Automation Engineer](qa-automation-engineer/codigo/) | Los ejercicios de cada clase. La tienda que se prueba está en [colmado](https://github.com/JP-Aceves/colmado). |

El curso de Fundamentos de informática no tiene carpeta: todo su código va en los apuntes.

## Bajarlo

Entero:

```bash
git clone https://github.com/JP-Aceves/cursos-practica.git
```

Solo un curso, por ejemplo el de backend:

```bash
git clone --filter=blob:none --sparse https://github.com/JP-Aceves/cursos-practica.git
cd cursos-practica
git sparse-checkout set backend-developer
```

Cuando un apunte cita `codigo/modulo-03/…`, esa ruta empieza dentro de la carpeta de su curso.

## Antes de ejecutar nada

- Las empresas, las personas y los datos son inventados.
- Las claves que veas en los ficheros de ejemplo son de práctica y no abren nada. No las uses fuera.
- Algunos ejemplos fallan a propósito: la clase los usa para enseñar el error. No los copies en un proyecto real.
- Varios laboratorios fijan versiones concretas. Con el tiempo se quedan viejas.

## Lo que no está aquí

- **QA:** las pruebas resueltas de Colmado y sus informes. Encontrar los defectos es el ejercicio.
- **IA responsable:** las respuestas guardadas del modelo de lenguaje (`guardadas/`), por la licencia de ese modelo. El README de `puente/` dice cómo sacar las tuyas.
- **Frontend, módulo 09, clase 02:** la fuente Satoshi. `LEEME-fuente.md` dice de dónde se baja.

## Licencia

[MIT](LICENSE), salvo las piezas de otros, que conservan la suya: [LICENCIAS-DE-TERCEROS.md](LICENCIAS-DE-TERCEROS.md).
