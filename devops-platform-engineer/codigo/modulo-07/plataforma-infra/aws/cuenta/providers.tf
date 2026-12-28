provider "aws" {
  region = "eu-west-1"

  # Las etiquetas llegan a todo lo que cree el proveedor, desde el primer recurso.
  default_tags {
    tags = {
      Project     = "plataforma"
      Environment = "cuenta"
      ManagedBy   = "terraform"
      Owner       = var.responsable
    }
  }
}
