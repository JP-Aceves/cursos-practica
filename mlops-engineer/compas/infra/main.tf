terraform {
  required_version = "~> 1.16"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.75" }
  }
  # El estado, en un cubo creado aparte. Quita las almohadillas al ir en serio.
  # backend "s3" {
  #   bucket       = "compas-estado"
  #   key          = "ml/terraform.tfstate"
  #   region       = "eu-south-2"
  #   use_lockfile = true
  # }
}

provider "aws" {
  region            = "eu-south-2"
  s3_use_path_style = var.simulada
  default_tags {
    tags = { proyecto = "compas", dueno = "equipo-ml" }
  }
}

variable "simulada" {
  type        = bool
  default     = false
  description = "Ponla a true para practicar con moto, sin cuenta de AWS."
}

variable "sufijo" {
  type        = string
  description = "Los nombres de los cubos son únicos en todo el mundo."
}

variable "repo" {
  type        = string
  description = "El sub de GitHub sin la rama: repo:cadena@123456/compas@456789"
}

# --- Datos y modelos ---

resource "aws_s3_bucket" "datos" {
  bucket = "compas-datos-${var.sufijo}"
}

resource "aws_s3_bucket_public_access_block" "datos" {
  bucket                  = aws_s3_bucket.datos.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "datos" {
  bucket = aws_s3_bucket.datos.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_ecr_repository" "nube" {
  name                 = "compas-nube"
  image_tag_mutability = "IMMUTABLE"
}

resource "aws_ecr_lifecycle_policy" "nube" {
  repository = aws_ecr_repository.nube.name
  policy = jsonencode({ rules = [{
    rulePriority = 1
    description  = "Las 20 últimas"
    selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 20 }
    action       = { type = "expire" }
  }] })
}

output "cubo" { value = aws_s3_bucket.datos.id }
output "registro" { value = aws_ecr_repository.nube.repository_url }
output "rol_trabajo" { value = aws_iam_role.trabajo.arn }
output "rol_ci" { value = aws_iam_role.ci.arn }
