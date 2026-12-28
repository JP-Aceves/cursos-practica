terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.75" }
  }
}

provider "aws" {}

resource "aws_organizations_organization" "muelle" {
  feature_set          = "ALL"
  enabled_policy_types = ["SERVICE_CONTROL_POLICY"]
}

resource "aws_organizations_organizational_unit" "grupo" {
  for_each  = toset(["seguridad", "produccion", "pruebas"])
  name      = each.key
  parent_id = aws_organizations_organization.muelle.roots[0].id
}

resource "aws_organizations_policy" "barreras" {
  name = "barreras"
  content = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Sid = "NadieApagaLaAuditoria", Effect = "Deny", Resource = "*",
      Action = ["cloudtrail:StopLogging", "cloudtrail:DeleteTrail"] },
      { Sid       = "SoloEspana", Effect = "Deny", Resource = "*",
        NotAction = ["iam:*", "organizations:*", "sts:*", "budgets:*", "cloudfront:*", "route53:*", "support:*"],
      Condition = { StringNotEquals = { "aws:RequestedRegion" = ["eu-south-2"] } } },
    ]
  })
}

resource "aws_organizations_policy_attachment" "barreras" {
  for_each  = aws_organizations_organizational_unit.grupo
  policy_id = aws_organizations_policy.barreras.id
  target_id = each.value.id
}
