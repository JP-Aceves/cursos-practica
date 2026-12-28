terraform {
  required_version = "~> 1.16.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # El bucket no se escribe aquí: lleva el sufijo de TU cuenta y se pasa al iniciar,
  #   terraform init -backend-config="bucket=plataforma-tfstate-cuenta-<sufijo>"
  backend "s3" {
    key          = "plataforma/cuenta/terraform.tfstate"
    region       = "eu-west-1"
    encrypt      = true
    use_lockfile = true
  }
}
