terraform {
  required_providers { aws = { source = "hashicorp/aws" } }
}

variable "nombre" { type = string }

resource "aws_dynamodb_table" "reservas" {
  name                        = "${var.nombre}-reservas"
  billing_mode                = "PAY_PER_REQUEST"
  hash_key                    = "pk"
  range_key                   = "sk"
  deletion_protection_enabled = var.nombre == "muelle-prod"
  attribute {
    name = "pk"
    type = "S"
  }
  attribute {
    name = "sk"
    type = "S"
  }
  point_in_time_recovery { enabled = true }
  server_side_encryption { enabled = true }
}

resource "aws_s3_bucket" "billetes" { bucket = "${var.nombre}-billetes" }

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

resource "aws_sqs_queue" "fallidos" {
  name                      = "${var.nombre}-fallidos"
  message_retention_seconds = 1209600 # 14 días, el máximo
}

resource "aws_sqs_queue" "pedidos" {
  name                       = "${var.nombre}-pedidos"
  visibility_timeout_seconds = 60
  redrive_policy             = jsonencode({ deadLetterTargetArn = aws_sqs_queue.fallidos.arn, maxReceiveCount = 3 })
}

output "tabla" { value = aws_dynamodb_table.reservas.arn }
output "cubo" { value = aws_s3_bucket.billetes.arn }
output "cola" { value = aws_sqs_queue.pedidos.arn }
output "cola_url" { value = aws_sqs_queue.pedidos.url }
