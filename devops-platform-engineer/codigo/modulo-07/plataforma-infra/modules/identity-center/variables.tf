variable "nombre" {
  type        = string
  description = "Nombre del permission set."
  default     = "AdminLab"
}

variable "usuario_id" {
  type        = string
  description = "Identificador del usuario en Identity Center (UserId, no el nombre)."
}

variable "cuenta_id" {
  type        = string
  description = "Cuenta de AWS de doce dígitos donde la persona recibe el permiso."
  validation {
    condition     = can(regex("^[0-9]{12}$", var.cuenta_id))
    error_message = "La cuenta son doce dígitos."
  }
}

variable "duracion_sesion" {
  type        = string
  description = "Duración de la sesión en formato ISO 8601 (PT1H, PT8H…)."
  default     = "PT4H"
}
