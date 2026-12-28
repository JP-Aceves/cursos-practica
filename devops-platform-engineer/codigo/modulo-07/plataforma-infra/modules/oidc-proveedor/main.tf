# El proveedor OIDC de GitHub es único por cuenta: se crea aquí, una vez, y los roles lo leen.
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}
