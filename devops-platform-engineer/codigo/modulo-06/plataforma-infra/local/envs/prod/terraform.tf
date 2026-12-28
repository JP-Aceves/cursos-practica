terraform {
  required_version = "~> 1.16.0"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.7"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.9"
    }
  }

  # Backend remoto local: PostgreSQL con un esquema por entorno.
  # La cadena de conexión no se escribe aquí: la lee la variable de entorno PG_CONN_STR.
  backend "pg" {
    schema_name = "prod"
  }
}
