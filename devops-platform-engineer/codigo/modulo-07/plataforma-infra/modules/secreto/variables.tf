variable "nombre" {
  type        = string
  description = "Nombre del secreto, con ruta: taquilla/dev/database-url."
}

variable "descripcion" {
  type        = string
  description = "Para qué sirve y quién lo rellena."
}

variable "dias_de_recuperacion" {
  type        = number
  description = "Días hasta el borrado definitivo (0 lo borra al momento, de 7 a 30 permite recuperarlo)."
  default     = 7
  validation {
    condition     = var.dias_de_recuperacion == 0 || (var.dias_de_recuperacion >= 7 && var.dias_de_recuperacion <= 30)
    error_message = "dias_de_recuperacion es 0 o un valor entre 7 y 30."
  }
}
