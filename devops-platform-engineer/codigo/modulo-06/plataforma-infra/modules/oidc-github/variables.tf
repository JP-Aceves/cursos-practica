variable "nombre" {
  type        = string
  description = "Prefijo de los roles, por ejemplo plataforma-dev-pipeline: da plataforma-dev-pipeline-plan."
}

variable "roles" {
  type = map(object({
    subs      = list(string)
    politicas = optional(list(string), [])
    escribe   = optional(bool, false)
  }))
  description = "Un rol por clave. subs: valores exactos de sub, copiados de un token real (el formato cambió en 2026). escribe: si puede sobrescribir el estado."
  validation {
    condition     = length(var.roles) > 0 && alltrue([for r in values(var.roles) : length(r.subs) > 0])
    error_message = "Hace falta al menos un rol, y cada rol necesita al menos un sub."
  }
  validation {
    condition     = alltrue(flatten([for r in values(var.roles) : [for s in r.subs : !strcontains(s, "*")]]))
    error_message = "Un sub no puede llevar comodines: cada valor es un sub concreto."
  }
  validation {
    condition     = alltrue(flatten([for r in values(var.roles) : [for s in r.subs : can(regex("^repo:[^:]+:environment:[^:]+$", s))]]))
    error_message = "Cada sub nombra un entorno de GitHub (repo:...:environment:nombre): así solo lo asume un job de ese entorno."
  }
}

variable "estado" {
  type = object({
    bucket = string
    clave  = string
  })
  description = "Bucket y clave del estado del entorno, los del bloque backend s3."
}
