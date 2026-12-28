terraform {
  required_version = "~> 1.16.0"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 4.7"
    }
  }
}

provider "docker" {}

variable "prefijo" {
  type        = string
  description = "Prefijo de los nombres."
  default     = "taquilla"
}
