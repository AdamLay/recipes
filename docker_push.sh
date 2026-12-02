#!/bin/sh
# Build the app and migrate images and tag them for the LAN registry.
# Usage: ./build.sh <tag>   e.g. ./build.sh v1
set -e
tag="${1:?usage: $0 <tag>}"
registry="${REGISTRY:-10.0.0.103:5000}"
docker push "$registry/recipes:$tag"
docker push "$registry/recipes-migrate:$tag"
