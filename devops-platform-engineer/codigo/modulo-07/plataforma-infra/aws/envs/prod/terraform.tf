terraform {
  required_version = "~> 1.16.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # El bucket lleva el sufijo de TU cuenta y no se escribe aquí: se pasa al iniciar,
  #   terraform init -backend-config="bucket=plataforma-tfstate-prod-<sufijo>"
  backend "s3" {
    key          = "plataforma/prod/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    use_lockfile = true
  }
}
