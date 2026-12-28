variable "entorno" {
  type        = string
  description = "Entorno cuyo estado guarda el bucket: dev, prod o cuenta (lo de toda la cuenta: presupuestos, proveedor OIDC). Un bucket por entorno, mejor en otra cuenta."
  validation {
    condition     = contains(["dev", "prod", "cuenta"], var.entorno)
    error_message = "entorno solo admite dev, prod o cuenta."
  }
}

variable "sufijo" {
  type        = string
  description = "Sufijo propio de tu cuenta: los nombres de bucket son únicos en todo S3."
  default     = ""
}
