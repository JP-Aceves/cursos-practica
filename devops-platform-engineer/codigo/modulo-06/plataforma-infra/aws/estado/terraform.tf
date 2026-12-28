# Esta raíz crea el bucket donde vivirá el estado de las demás. Usa estado local, a propósito:
# no puede guardar su propio estado en un bucket que todavía no existe.
terraform {
  required_version = "~> 1.16.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "eu-west-1"

  default_tags {
    tags = {
      Project     = "plataforma"
      Environment = var.entorno
      ManagedBy   = "terraform"
    }
  }
}
