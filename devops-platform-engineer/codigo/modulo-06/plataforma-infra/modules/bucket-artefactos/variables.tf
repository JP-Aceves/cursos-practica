variable "entorno" {
  type        = string
  description = "Entorno del bucket: dev o prod."
  validation {
    condition     = contains(["dev", "prod"], var.entorno)
    error_message = "entorno solo admite dev o prod."
  }
}

variable "sufijo" {
  type        = string
  description = "Sufijo propio de tu cuenta: los nombres de bucket son únicos en todo S3."
  default     = ""
}

variable "versionado" {
  type        = bool
  description = "Activa el versionado del bucket."
  default     = true
}
