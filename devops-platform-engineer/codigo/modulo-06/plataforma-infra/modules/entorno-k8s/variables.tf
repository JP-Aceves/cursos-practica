variable "prefijo" {
  type        = string
  description = "Prefijo del namespace: taquilla da taquilla-dev y taquilla-prod."
  default     = "taquilla"
}

variable "entorno" {
  type        = string
  description = "Entorno: dev o prod."
  validation {
    condition     = contains(["dev", "prod"], var.entorno)
    error_message = "entorno solo admite dev o prod."
  }
}

variable "max_pods" {
  type        = number
  description = "Tope de Pods del namespace, con una cuota."
  default     = 20
}

variable "revision_clave" {
  type        = number
  description = "Súbelo para que Terraform vuelva a escribir la contraseña de PostgreSQL en el Secret."
  default     = 1
}
