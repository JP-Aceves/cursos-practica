variable "nombre" {
  type        = string
  description = "Nombre del rol que asume el pipeline, por ejemplo plataforma-dev-plan."
}

variable "proveedor_arn" {
  type        = string
  description = "ARN del proveedor OIDC de GitHub de la cuenta (lo crea oidc-proveedor, una vez por cuenta)."
}

# Tres validaciones separadas: cada prueba de rechazo falla solo por la suya.
variable "subs" {
  type        = list(string)
  description = "Valores exactos de sub que pueden asumir el rol. Cópialos de un token real: el formato cambió en 2026."
  validation {
    condition     = length(var.subs) > 0
    error_message = "subs no puede estar vacío: el rol necesita al menos un sub."
  }
  validation {
    condition     = alltrue([for s in var.subs : !strcontains(s, "*")])
    error_message = "Un sub no puede llevar comodines: cada valor es un sub concreto."
  }
  validation {
    condition     = alltrue([for s in var.subs : can(regex("^repo:[^:]+:environment:[^:]+$", s))])
    error_message = "Cada sub nombra un entorno de GitHub (repo:...:environment:nombre): así solo lo asume un job de ese entorno."
  }
}

variable "politicas" {
  type        = list(string)
  description = "ARN de las políticas gestionadas que se adjuntan al rol. Mínimo privilegio."
  default     = []
}

variable "politica_json" {
  type        = string
  description = "Política propia en JSON, con permisos acotados a recursos concretos. Null: ninguna."
  default     = null
}

variable "estado" {
  type = object({
    bucket  = string
    clave   = string
    escribe = optional(bool, false)
  })
  description = "Bucket y clave del estado (los del bloque backend s3) y si el rol puede sobrescribirlo. Null: el rol no toca el estado."
  default     = null
}
