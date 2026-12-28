terraform {
  required_version = ">= 1.16"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.75" }
  }
}

provider "aws" {
  s3_use_path_style = true # solo hace falta con la nube de mentira
  default_tags { tags = { proyecto = "muelle", entorno = "pruebas", equipo = "plataforma" } }
}

variable "nombre" {
  type        = string
  description = "Nombre del cubo. Tiene que ser único en todo el mundo."
  default     = "muelle-billetes-pruebas"
}

resource "aws_s3_bucket" "billetes" { bucket = var.nombre }

resource "aws_s3_bucket_versioning" "billetes" {
  bucket = aws_s3_bucket.billetes.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_public_access_block" "billetes" {
  bucket                  = aws_s3_bucket.billetes.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "cubo" { value = aws_s3_bucket.billetes.arn }
