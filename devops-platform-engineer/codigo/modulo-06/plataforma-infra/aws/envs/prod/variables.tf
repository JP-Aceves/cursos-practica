variable "sufijo_cuenta" {
  type        = string
  description = "Sufijo propio de tu cuenta para los nombres únicos de S3."
  default     = ""
}

variable "imagen" {
  type        = string
  description = "Imagen de Taquilla por digest, la que dejó el pipeline del módulo 05."
  default     = "444455556666.dkr.ecr.eu-west-1.amazonaws.com/taquilla-prod/api@sha256:0000000000000000000000000000000000000000000000000000000000000000"
}

variable "subs_plan" {
  type        = list(string)
  description = "Valores de sub del token OIDC del job de plan (entorno prod-plan)."
  default     = ["repo:acme@123456/plataforma-infra@456789:environment:prod-plan"]
}

variable "subs_aplicar" {
  type        = list(string)
  description = "Valores de sub del token OIDC del job que aplica (entorno prod, protegido)."
  default     = ["repo:acme@123456/plataforma-infra@456789:environment:prod"]
}
