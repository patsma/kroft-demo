#!/bin/sh
# Build the models: Blender writes assets-src/out/*.glb, glTF-Transform compresses them into public/models.
set -eu
cd "$(dirname "$0")/.."
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
mkdir -p public/models
for name in crane container; do
  "$BLENDER" -b -P "assets-src/build_$name.py" > "assets-src/out-$name.log" 2>&1 || { tail -20 "assets-src/out-$name.log"; exit 1; }
  # Names and the node tree must survive: the page drives nodes by name.
  npx gltf-transform optimize "assets-src/out/$name.glb" "public/models/$name.glb" \
    --compress meshopt --join false --flatten false --simplify false --instance false --palette false > /dev/null
  rm -f "assets-src/out-$name.log"
done
node scripts/inspect-glb.mjs public/models/crane.glb public/models/container.glb
ls -l public/models
