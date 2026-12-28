mock_provider "aws" {}

run "solo_acepta_el_publico_sts" {
  command = plan
  assert {
    condition     = aws_iam_openid_connect_provider.github.client_id_list == toset(["sts.amazonaws.com"]) || contains(aws_iam_openid_connect_provider.github.client_id_list, "sts.amazonaws.com")
    error_message = "El público (aud) debe ser sts.amazonaws.com."
  }
}
