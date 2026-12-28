terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.7"
    }
  }
}

provider "docker" {}

import {
  to = docker_container.legado
  id = "<ID DEL CONTENEDOR>"
}

resource "docker_container" "legado" {
  name  = "taquilla-legado"
  image = "redis:8"
  env   = []
}
