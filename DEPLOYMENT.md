# Wonderlab deployment

Wonderlab is exported as a static site and deployed to Cloudflare Pages. The
production hostname is `wonderlab.nsrinivasan.com`, with DNS remaining in AWS
Route 53.

## Release flow

Every push to the `main` branch runs the model tests, creates the static build,
and publishes `dist/client` to the `wonderlab-science` Cloudflare Pages project.
The workflow can also be started manually from the GitHub Actions page.

The repository needs these GitHub Actions secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`, scoped to edit Cloudflare Pages for the account

GitHub supplies `GITHUB_TOKEN` automatically.

## Custom hostname

Register `wonderlab.nsrinivasan.com` under the Pages project's Custom domains
screen before creating its DNS record. Then create this record in the
`nsrinivasan.com` Route 53 hosted zone:

| Setting | Value |
| --- | --- |
| Record name | `wonderlab` |
| Record type | `CNAME` |
| Value | `wonderlab-science.pages.dev` |
| TTL | `300` |

Do not leave an A, AAAA, or another CNAME record with the same name. Cloudflare
will provision the HTTPS certificate after the hostname and DNS record validate.

## Browser notebook behavior

Science notebooks remain in each browser's local storage and are separated by
origin. Students should start at the production hostname rather than the
temporary `pages.dev` URL. Export/import remains the transfer and backup method
between an iPad and a computer.
