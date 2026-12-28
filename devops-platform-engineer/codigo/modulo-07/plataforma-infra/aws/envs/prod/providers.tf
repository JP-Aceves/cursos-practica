provider "aws" {
  region = "eu-west-1"

  default_tags {
    tags = {
      Project     = "plataforma"
      Environment = "prod"
      ManagedBy   = "terraform"
      Owner       = var.responsable
    }
  }
}
