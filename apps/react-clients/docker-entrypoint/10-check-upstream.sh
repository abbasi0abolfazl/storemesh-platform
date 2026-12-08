#!/bin/sh
set -eu
case "${SITE_API_UPSTREAM:-}" in
  iran-site:3000|dubai-site:3000|rome-site:3000) ;;
  *) echo 'SITE_API_UPSTREAM must name iran-site:3000, dubai-site:3000 or rome-site:3000' >&2; exit 1 ;;
esac
