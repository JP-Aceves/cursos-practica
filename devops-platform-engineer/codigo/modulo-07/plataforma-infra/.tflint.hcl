# Reglas del lenguaje: las recomendadas (versiones fijadas, variables documentadas, nada sin usar).
plugin "terraform" {
  enabled = true
  preset  = "recommended"
}

# Reglas de AWS: tipos de instancia que no existen, ARN mal formados, etc.
plugin "aws" {
  enabled = true
  version = "0.50.0"
  source  = "github.com/terraform-linters/tflint-ruleset-aws"
}
