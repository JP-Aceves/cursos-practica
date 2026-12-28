provider "aws" {
  region = "eu-west-1"

  default_tags {
    tags = {
      Project     = "plataforma"
      Environment = "dev"
      ManagedBy   = "terraform"
      Owner       = var.responsable
    }
  }
}
