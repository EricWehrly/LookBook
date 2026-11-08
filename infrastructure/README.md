# LookBook infrastructure (Terraform)

Terraform 1.12+, AWS provider `~> 6.28`. State is currently **local**
(`terraform.tfstate`, gitignored).

## Moving state to the shared S3 bucket

All of Eric's Terraform repos are meant to share one private state bucket,
bootstrapped from the wehrly.com repo (`state-bucket/` on its `tf-state-bucket`
branch; full procedure in that directory's `README.md`).

`backend.tf.example` holds this repo's backend block (key
`lookbook/terraform.tfstate`). It is inactive on purpose: activating it before
the bucket exists breaks `terraform init`.

Once the bucket exists:

```sh
cd infrastructure
cp terraform.tfstate terraform.tfstate.pre-migration   # local safety copy, stays gitignored
mv backend.tf.example backend.tf
terraform init -migrate-state                          # answer "yes" to copy the state
terraform plan                                         # must match the pre-migration plan
```

Then delete the local `terraform.tfstate*` files. The state contains secrets;
never commit it and keep the bucket private.

## Known overlap with the wehrly.com repo

`route53.tf` declares `aws_route53_zone.main` (`wehrly.com`) and a wildcard ACM
certificate. The wehrly.com repo's state tracks the same hosted zone
(`Z338L3MCT403SF`). Do not `terraform destroy` or remove either resource from
one state without reading the findings in the wehrly.com repo's
`state-bucket/README.md`.
