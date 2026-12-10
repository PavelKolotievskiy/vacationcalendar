#!/usr/bin/env bash
# Run the pinned jactionlint on this repository's workflows.
# One entry point for local checks and CI, so both use the same verified version.
set -euo pipefail

VERSION="2.7.1"
# Pinned checksums from https://github.com/jdx/jactionlint/releases/tag/v2.7.1
SHA256_LINUX_AMD64="4aea8bb6a67b0a08820d6990a9abcede410ceff0b357d51ae6c854840a53fdbb"

CACHE_DIR="${PROJECT_ROOT:-$(git rev-parse --show-toplevel)}/.tool-cache/jactionlint-${VERSION}"
BINARY="${CACHE_DIR}/jactionlint"
ARCH="$(uname -sm)"

case "${ARCH}" in
  "Linux x86_64") ;;
  *) echo "jactionlint ${VERSION} is pinned for Linux x86_64 only; got '${ARCH}'" >&2; exit 3 ;;
esac

if [ ! -x "${BINARY}" ]; then
  BASE="https://github.com/jdx/jactionlint/releases/download/v${VERSION}"
  mkdir -p "${CACHE_DIR}"
  ARCHIVE="jactionlint_${VERSION}_linux_amd64.tar.gz"
  curl -sfL -o "${CACHE_DIR}/${ARCHIVE}" "${BASE}/${ARCHIVE}"
  curl -sfL -o "${CACHE_DIR}/checksums.txt" "${BASE}/jactionlint_${VERSION}_checksums.txt"
  # The release checksums file is signed by the release author; the pinned hash
  # above is a second, independent check of the same archive.
  grep " ${ARCHIVE}\$" "${CACHE_DIR}/checksums.txt" | (cd "${CACHE_DIR}" && sha256sum -c -) >/dev/null
  { echo "${SHA256_LINUX_AMD64}  ${ARCHIVE}"; } | (cd "${CACHE_DIR}" && sha256sum -c -) >/dev/null
  # Take only the binary: the release archive also ships docs and scripts, and
  # unpacking them into the repository would feed them to eslint and the tests.
  tar -xzf "${CACHE_DIR}/${ARCHIVE}" -C "${CACHE_DIR}" jactionlint
  chmod +x "${BINARY}"
fi

exec "${BINARY}" "$@"
