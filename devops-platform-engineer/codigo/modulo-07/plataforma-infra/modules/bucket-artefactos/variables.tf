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

variable "dias_a_infrecuente" {
  type        = number
  description = "Días hasta pasar los objetos a S3 Standard-IA. Mira la página de precios antes de bajarlo de 30."
  default     = 30
  validation {
    condition     = var.dias_a_infrecuente >= 1
    error_message = "dias_a_infrecuente debe ser al menos 1."
  }
}

variable "dias_versiones_viejas" {
  type        = number
  description = "Días que se conservan las versiones sustituidas de un objeto."
  default     = 30
}
