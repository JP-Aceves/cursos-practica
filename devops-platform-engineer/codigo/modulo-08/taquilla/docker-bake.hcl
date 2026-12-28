# Un solo fichero para los tres builds de Taquilla: comprobar, local y publicar.
variable "REGISTRO" {
  default = "taquilla-registro:5000"   # el nombre que ve el builder (la red de Docker)
}
variable "VERSION" {
  default = "6.1.0"
}
variable "FALLO_5XX" {
  default = "0"
}

group "default" {
  targets = ["publicar"]
}

# Solo comprueba los tipos: no produce imagen.
target "comprobar" {
  target = "comprobar"
  output = ["type=cacheonly"]
}

# Una imagen para esta máquina, en el almacén local.
target "local" {
  target = "runner"
  tags   = ["taquilla:${VERSION}"]
  output = ["type=docker"]
}

# La imagen que se publica: dos arquitecturas, SBOM y procedencia.
target "publicar" {
  target    = "runner"
  platforms = ["linux/amd64", "linux/arm64"]
  args      = { FALLO_5XX = FALLO_5XX }
  tags      = ["${REGISTRO}/taquilla:${VERSION}"]
  attest = [
    "type=sbom",
    "type=provenance,mode=max",
  ]
  output = ["type=registry"]
}
