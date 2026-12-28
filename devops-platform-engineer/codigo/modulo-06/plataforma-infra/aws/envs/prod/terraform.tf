terraform {
  required_version = "~> 1.16.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # El bucket del estado se crea antes, aparte (clase 02). Un bucket por entorno.
  backend "s3" {
    bucket       = "plataforma-tfstate-prod"
    key          = "plataforma/prod/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    use_lockfile = true
  }
}
